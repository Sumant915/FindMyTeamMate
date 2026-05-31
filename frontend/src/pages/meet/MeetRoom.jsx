import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from '../../utils/axios';
import { useAuth } from '../../context/AuthContext';
import usePeer from '../../hooks/usePeer';
import useMeetSocket from '../../hooks/useMeetSocket';
import LoadingSpinner from '../../components/LoadingSpinner';
import toast from 'react-hot-toast';
import { 
  MicrophoneIcon, 
  VideoCameraIcon, 
  PhoneXMarkIcon,
  ComputerDesktopIcon,
  UsersIcon,
  NoSymbolIcon
} from '@heroicons/react/24/solid';
import { MicrophoneIcon as MicOffIcon, VideoCameraSlashIcon } from '@heroicons/react/24/outline';

const MeetRoom = () => {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [meetInfo, setMeetInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  // Media states
  const [localStream, setLocalStream] = useState(null);
  const [remoteStreams, setRemoteStreams] = useState({});
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  
  // Timer state
  const [timer, setTimer] = useState("00:00:00");
  const [showParticipants, setShowParticipants] = useState(true);

  const localVideoRef = useRef(null);
  const callsRef = useRef({}); // keep track of all ongoing calls
  const userIdRef = useRef(user?._id);

  // Sync userIdRef with user changes to prevent dependency updates from unmounting/remounting
  useEffect(() => {
    userIdRef.current = user?._id;
  }, [user]);

  const { peer, peerId, isReady } = usePeer();
  
  const handleMeetEnded = () => {
    toast('Meet ended by leader', { icon: '🛑' });
    stopAllMedia();
    setTimeout(() => {
      navigate(meetInfo ? `/teams/${meetInfo.team?._id || meetInfo.team}` : '/teams');
    }, 3000);
  };

  const { participants, emitJoin, emitLeave, emitToggleAudio, emitToggleVideo } = useMeetSocket(handleMeetEnded);

  useEffect(() => {
    const initMeet = async () => {
      try {
        const res = await axios.get(`/meet/room/${roomId}`);
        const info = res.data?.data || res.data;
        
        if (!info) {
          throw new Error("Invalid meeting room data received");
        }

        const tId = info.teamId?._id || info.teamId || info.team?._id || info.team;

        if (info.status === 'ended' || info.status === 'completed') {
          toast.error('This meet has ended');
          return navigate(tId ? `/teams/${tId}` : '/teams');
        }

        if (tId) {
          try {
            const teamRes = await axios.get(`/teams/${tId}`);
            info.team = teamRes.data?.team || teamRes.data?.data || teamRes.data;
          } catch (teamErr) {
            console.error("Failed to fetch team details for meet", teamErr);
          }
        }

        setMeetInfo(info);

        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        console.log(`[DIAGNOSTIC - 6. LOCAL STREAM TRACKS] Local stream obtained with ${stream.getTracks().length} tracks:`, stream.getTracks().map(t => `${t.kind}:${t.label}`));
        setLocalStream(stream);
      } catch (error) {
        toast.error('Camera/mic access denied or failed to load meet');
        navigate('/teams');
      } finally {
        setLoading(false);
      }
    };

    initMeet();
    
    return () => {
      stopAllMedia();
      emitLeave(roomId, userIdRef.current);
      if (peer) peer.destroy();
    };
  }, [roomId]);

  // Handle local stream attachment once the video DOM element mounts
  useEffect(() => {
    console.log("Local Stream", localStream);
    console.log("Video Tracks", localStream?.getVideoTracks());
    console.log("Video Element", localVideoRef.current);
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream, loading]);

  // Peer & Socket Join logic
  useEffect(() => {
    if (isReady && peerId && localStream && meetInfo) {
      console.log("peer open", peerId);
      emitJoin(roomId, peerId, user.name, user._id);
    }
  }, [isReady, peerId, localStream, meetInfo, roomId, emitJoin, user.name, user._id]);

  // Handle outgoing calls to new participants
  useEffect(() => {
    if (!peer || !localStream || !peerId) return;
    
    // Check for new participants that we haven't called yet
    participants.forEach(p => {
      if (p.userId !== user._id && p.peerId && !callsRef.current[p.peerId]) {
        // Tie-breaker: only call if our peerId is lexicographically smaller than their peerId
        if (peerId < p.peerId) {
          console.log(`[DIAGNOSTIC - 3. OUTGOING CALL STARTED] Calling remote peer: ${p.peerId} with localStream (${localStream.getTracks().length} tracks)`);
          const call = peer.call(p.peerId, localStream);
          callsRef.current[p.peerId] = call;
          
          if (call.peerConnection) {
            console.log(`[ICE CONNECTED] Registered listeners for outgoing peer: ${p.peerId}`);
            call.peerConnection.oniceconnectionstatechange = () => {
              console.log(`[DIAGNOSTIC - 9. ICE CONNECTION STATE] Outgoing call to peer ${p.peerId} ICE state: ${call.peerConnection.iceConnectionState}`);
            };
            call.peerConnection.onconnectionstatechange = () => {
              console.log(`[DIAGNOSTIC - 10. PEER CONNECTION STATE] Outgoing call to peer ${p.peerId} connection state: ${call.peerConnection.connectionState}`);
            };
          }

          call.on('stream', (userVideoStream) => {
            console.log(`[DIAGNOSTIC - 7. REMOTE STREAM RECEIVED] Remote stream received from peer: ${p.peerId}`, userVideoStream);
            setRemoteStreams(prev => ({ ...prev, [p.peerId]: userVideoStream }));
          });
          
          call.on('close', () => {
            console.log(`[PEER CLEANUP] Outgoing call closed. Cleaning up streams/calls for peer: ${p.peerId}`);
            setRemoteStreams(prev => {
              const copy = { ...prev };
              delete copy[p.peerId];
              return copy;
            });
            delete callsRef.current[p.peerId];
          });
        }
      }
    });
  }, [participants, peer, peerId, localStream, user._id]);

  // Handle incoming calls
  useEffect(() => {
    if (!peer || !localStream) return;
    
    const handleCall = (call) => {
      console.log(`[DIAGNOSTIC - 4. INCOMING CALL RECEIVED] Receiving incoming call from peer: ${call.peer}`);
      console.log(`[DIAGNOSTIC - 5. CALL ANSWERED] Answering incoming call from peer: ${call.peer} with local stream`);
      call.answer(localStream);
      
      if (call.peerConnection) {
        console.log(`[ICE CONNECTED] Registered listeners for incoming peer: ${call.peer}`);
        call.peerConnection.oniceconnectionstatechange = () => {
          console.log(`[DIAGNOSTIC - 9. ICE CONNECTION STATE] Incoming call from peer ${call.peer} ICE state: ${call.peerConnection.iceConnectionState}`);
        };
        call.peerConnection.onconnectionstatechange = () => {
          console.log(`[DIAGNOSTIC - 10. PEER CONNECTION STATE] Incoming call from peer ${call.peer} connection state: ${call.peerConnection.connectionState}`);
        };
      }

      call.on('stream', (userVideoStream) => {
        console.log(`[DIAGNOSTIC - 7. REMOTE STREAM RECEIVED] Remote stream received from peer: ${call.peer}`, userVideoStream);
        setRemoteStreams(prev => ({ ...prev, [call.peer]: userVideoStream }));
      });

      call.on('close', () => {
        console.log(`[PEER CLEANUP] Incoming call closed. Cleaning up streams/calls for peer: ${call.peer}`);
        setRemoteStreams(prev => {
          const copy = { ...prev };
          delete copy[call.peer];
          return copy;
        });
        delete callsRef.current[call.peer];
      });

      callsRef.current[call.peer] = call;
    };

    peer.on('call', handleCall);
    return () => {
      peer.off('call', handleCall);
    };
  }, [peer, localStream]);

  // Handle participant leave cleanup
  useEffect(() => {
    // If a remote stream exists but the user is no longer in participants, remove it
    setRemoteStreams(prev => {
      const copy = { ...prev };
      let changed = false;
      Object.keys(copy).forEach(peerId => {
        if (!participants.find(p => p.peerId === peerId)) {
          delete copy[peerId];
          changed = true;
        }
      });
      return changed ? copy : prev;
    });
  }, [participants]);

  // Timer logic
  useEffect(() => {
    if (!meetInfo?.startedAt) return;
    
    const interval = setInterval(() => {
      const diff = new Date() - new Date(meetInfo.startedAt);
      if (diff < 0) return;
      const hours = Math.floor(diff / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      setTimer(
        `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
      );
    }, 1000);
    return () => clearInterval(interval);
  }, [meetInfo]);

  const stopAllMedia = () => {
    if (localStream) {
      localStream.getTracks().forEach(track => track.stop());
    }
  };

  const handleEndMeet = async () => {
    if (!window.confirm("End this meet for everyone?")) return;
    try {
      await axios.patch(`/meet/end/${roomId}`);
      // Socket event will redirect everyone
    } catch (error) {
      toast.error('Failed to end meet');
    }
  };

  const toggleMic = () => {
    if (!localStream) return;
    const audioTrack = localStream.getAudioTracks()[0];
    if (audioTrack) {
      audioTrack.enabled = !audioTrack.enabled;
      setIsMuted(!audioTrack.enabled);
      emitToggleAudio(roomId, !audioTrack.enabled, user?._id);
    }
  };

  const toggleCamera = () => {
    if (!localStream) return;
    const videoTrack = localStream.getVideoTracks()[0];
    if (videoTrack) {
      videoTrack.enabled = !videoTrack.enabled;
      setIsVideoOff(!videoTrack.enabled);
      emitToggleVideo(roomId, !videoTrack.enabled, user?._id);
    }
  };

  const toggleScreenShare = async () => {
    try {
      if (isScreenSharing) {
        // Revert to camera
        const videoStream = await navigator.mediaDevices.getUserMedia({ video: true });
        const newVideoTrack = videoStream.getVideoTracks()[0];
        
        const oldVideoTrack = localStream.getVideoTracks()[0];
        localStream.removeTrack(oldVideoTrack);
        oldVideoTrack.stop();
        
        localStream.addTrack(newVideoTrack);
        if (localVideoRef.current) localVideoRef.current.srcObject = localStream;
        
        // Replace track in all peers
        Object.values(callsRef.current).forEach(call => {
          const sender = call.peerConnection.getSenders().find(s => s.track.kind === 'video');
          if (sender) sender.replaceTrack(newVideoTrack);
        });
        
        setIsScreenSharing(false);
      } else {
        // Start screen share
        const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        const screenTrack = screenStream.getVideoTracks()[0];
        
        screenTrack.onended = () => {
          toggleScreenShare(); // revert when stopped via browser UI
        };

        const oldVideoTrack = localStream.getVideoTracks()[0];
        localStream.removeTrack(oldVideoTrack);
        oldVideoTrack.stop();
        
        localStream.addTrack(screenTrack);
        if (localVideoRef.current) localVideoRef.current.srcObject = localStream;
        
        // Replace track in all peers
        Object.values(callsRef.current).forEach(call => {
          const sender = call.peerConnection.getSenders().find(s => s.track.kind === 'video');
          if (sender) sender.replaceTrack(screenTrack);
        });
        
        setIsScreenSharing(true);
      }
    } catch (error) {
      console.error('Screen sharing error:', error);
      toast.error('Screen sharing cancelled or failed');
    }
  };

  const handleLeave = () => {
    stopAllMedia();
    emitLeave(roomId, user?._id);
    if (peer) peer.destroy();
    navigate(`/teams/${meetInfo?.team?._id || meetInfo?.team}`);
  };

  if (loading) return <div className="flex justify-center items-center h-screen bg-main"><LoadingSpinner /></div>;
  if (!meetInfo) return null;

  const isLeader = meetInfo.team?.leader && user?._id &&
    String(meetInfo.team.leader._id || meetInfo.team.leader).trim().toLowerCase() === String(user._id).trim().toLowerCase();
  
  const activeParticipantsCount = participants.length > 0 ? participants.length : 1; // including self

  // Compile active participants list for display in the sidebar
  const displayParticipants = [
    {
      userId: user._id,
      name: user.name + " (You)",
      isLeader: isLeader,
      isMuted: isMuted,
      isVideoOff: isVideoOff
    },
    ...participants.filter(p => p.userId !== user._id).map(p => {
      const partIsLeader = meetInfo.team?.leader && p.userId &&
        String(meetInfo.team.leader._id || meetInfo.team.leader).trim().toLowerCase() === String(p.userId).trim().toLowerCase();
      return {
        userId: p.userId,
        name: p.name,
        isLeader: partIsLeader,
        isMuted: p.isMuted,
        isVideoOff: p.isVideoOff
      };
    })
  ];

  const totalTiles = 1 + Object.keys(remoteStreams).length;

  return (
    <div className="h-screen w-full bg-main flex flex-col font-sans relative overflow-hidden select-none">
      
      {/* Top Bar */}
      <div className="h-16 bg-card border-b border-border backdrop-blur-md flex items-center justify-between px-6 shrink-0 z-10 relative">
        <div className="flex items-center gap-4">
          <div className="font-display font-black text-sm text-primary tracking-tight flex items-center gap-1.5">
            <span className="text-lg">⚡</span> ProvenStack Meet
          </div>
          <div className="h-4 w-[1px] bg-border"></div>
          <div className="text-text-primary font-bold text-sm truncate max-w-[200px] sm:max-w-md">{meetInfo.title || 'Team Meeting'}</div>
        </div>
        
        <div className="flex items-center gap-4">
          {/* Live countdown timer badge */}
          <div className="flex items-center gap-2 text-danger text-xs font-bold font-mono bg-red-50 px-3 py-1.5 rounded-full border border-red-200 shadow-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-danger animate-pulse"></span>
            {timer}
          </div>

          {/* Interactive participants badge acting as toggle */}
          <button 
            onClick={() => setShowParticipants(!showParticipants)}
            className={`flex items-center gap-1.5 text-xs font-bold border px-3 py-1.5 rounded-full transition-all duration-300 ${
              showParticipants 
                ? 'bg-blue-50 border-primary text-primary' 
                : 'text-text-muted bg-white border-border hover:border-primary/20'
            }`}
            title="Toggle Participants Sidebar"
          >
            <UsersIcon className="w-4 h-4 text-primary" />
            <span className="text-text-primary font-extrabold">{activeParticipantsCount}</span>
          </button>

          {isLeader && (
            <button 
              onClick={handleEndMeet} 
              className="bg-red-50 hover:bg-danger text-danger hover:text-white px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all border border-red-200"
            >
              End Meet
            </button>
          )}
        </div>
      </div>

      {/* Main Video Grid with Participants Sidebar */}
      <div className="flex-1 p-4 sm:p-6 flex flex-col lg:flex-row gap-5 overflow-hidden relative z-10">
        
        {/* Dynamic Responsive Equal-Prominence Video Grid */}
        <div className="flex-1 overflow-y-auto min-h-0 flex items-center justify-center">
          <div className={`w-full h-full grid gap-4 max-h-[85vh] ${
            totalTiles === 1 
              ? 'grid-cols-1 grid-rows-1' 
              : totalTiles === 2 
                ? 'grid-cols-1 md:grid-cols-2 grid-rows-1' 
                : totalTiles <= 4 
                  ? 'grid-cols-2 grid-rows-2' 
                  : 'grid-cols-2 lg:grid-cols-3 grid-rows-2'
          }`}>
             {/* Tile 1: Local Video */}
             <div className="bg-white border border-border rounded-2xl overflow-hidden relative flex items-center justify-center group shadow-sm h-full w-full min-h-[180px]">
               {isVideoOff ? (
                 <div className="w-24 h-24 rounded-full bg-blue-50 border border-blue-100 text-primary flex items-center justify-center text-3xl font-black shadow-inner select-none animate-fade-in">
                   {user.name?.charAt(0).toUpperCase()}
                 </div>
               ) : (
                 <video
                   ref={localVideoRef}
                   autoPlay
                   muted
                   playsInline
                   className={`w-full h-full object-cover rounded-2xl ${!isScreenSharing ? 'scale-x-[-1]' : ''}`}
                 />
               )}
               <div className="absolute bottom-4 left-4 bg-white/90 border border-border px-3 py-1.5 rounded-xl text-text-primary text-xs font-bold flex items-center gap-2 shadow-sm">
                 <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                 <span>You (Local)</span>
                 {isMuted && <MicOffIcon className="w-3.5 h-3.5 text-danger shrink-0" />}
               </div>
             </div>

             {/* Tiles 2+: Remote Videos */}
             {Object.entries(remoteStreams).map(([pId, stream]) => {
                const p = participants.find(part => part.peerId === pId);
                return (
                  <div key={pId} className="bg-white border border-border rounded-2xl overflow-hidden relative shadow-sm flex items-center justify-center hover:border-primary/20 transition-all group h-full w-full min-h-[180px]">
                     {p?.isVideoOff ? (
                       <div className="w-20 h-20 rounded-full bg-gray-50 border border-border text-text-muted flex items-center justify-center text-xl font-bold animate-fade-in">
                         {p.name?.charAt(0).toUpperCase()}
                       </div>
                     ) : (
                       <RemoteVideo stream={stream} />
                     )}
                     <div className="absolute bottom-3 left-3 bg-white/90 border border-border px-2.5 py-1.5 rounded-xl text-text-primary text-xs font-bold flex items-center gap-1.5 max-w-[90%] shadow-sm">
                       <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
                       <span className="truncate">{p?.name || 'Participant'}</span>
                       {p?.isMuted && <MicOffIcon className="w-3.5 h-3.5 text-danger shrink-0" />}
                     </div>
                  </div>
                );
             })}
          </div>
        </div>

        {/* Participants Directory Sidebar Panel */}
        {showParticipants && (
          <div className="w-full lg:w-80 shrink-0 bg-card border border-border rounded-2xl flex flex-col shadow-sm overflow-hidden animate-fade-in">
            <div className="p-4 border-b border-border flex justify-between items-center bg-gray-50">
              <h3 className="text-xs font-extrabold text-text-primary uppercase tracking-wider flex items-center gap-2">
                <UsersIcon className="w-4 h-4 text-primary" />
                Participants ({displayParticipants.length})
              </h3>
              <button 
                onClick={() => setShowParticipants(false)}
                className="text-text-muted hover:text-text-primary text-xs font-bold"
              >
                ✕
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-white">
              {displayParticipants.map((part) => (
                <div key={part.userId} className="flex items-center justify-between p-2.5 bg-gray-50 border border-border rounded-xl hover:border-primary/10 transition-all">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-50 border border-blue-100 text-primary flex items-center justify-center text-xs font-bold font-mono">
                      {part.name?.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-text-primary max-w-[120px] truncate">{part.name}</p>
                      {part.isLeader ? (
                        <span className="text-[9px] font-black text-primary bg-blue-50 border border-blue-100 px-1.5 py-0.5 rounded uppercase tracking-widest mt-0.5 inline-block">Leader</span>
                      ) : (
                        <span className="text-[9px] font-bold text-text-muted bg-gray-100 border border-border px-1.5 py-0.5 rounded uppercase tracking-widest mt-0.5 inline-block">Member</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {part.isMuted ? (
                      <span className="p-1 bg-red-50 border border-red-100 rounded-lg animate-fade-in" title="Muted">
                        <MicOffIcon className="w-3.5 h-3.5 text-danger" />
                      </span>
                    ) : (
                      <span className="p-1 bg-emerald-50 border border-emerald-100 rounded-lg animate-fade-in" title="Active Mic">
                        <MicrophoneIcon className="w-3.5 h-3.5 text-emerald-600" />
                      </span>
                    )}
                    {part.isVideoOff ? (
                      <span className="p-1 bg-red-50 border border-red-100 rounded-lg animate-fade-in" title="Camera Off">
                        <VideoCameraSlashIcon className="w-3.5 h-3.5 text-danger" />
                      </span>
                    ) : (
                      <span className="p-1 bg-emerald-50 border border-emerald-100 rounded-lg animate-fade-in" title="Camera On">
                        <VideoCameraIcon className="w-3.5 h-3.5 text-emerald-600" />
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Controls Floating Dock */}
      <div className="h-20 bg-card border-t border-border backdrop-blur-md flex items-center justify-center gap-4 shrink-0 px-6 z-10 relative">
         <button 
           onClick={toggleMic}
           className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300 ${
             isMuted 
               ? 'bg-red-50 hover:bg-red-100 text-danger border border-red-200' 
               : 'btn-secondary text-text-primary'
           }`}
           title={isMuted ? "Unmute Microphone" : "Mute Microphone"}
         >
           {isMuted ? <MicOffIcon className="w-5 h-5" /> : <MicrophoneIcon className="w-5 h-5 text-primary" />}
         </button>
         
         <button 
           onClick={toggleCamera}
           className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300 ${
             isVideoOff 
               ? 'bg-red-50 hover:bg-red-100 text-danger border border-red-200' 
               : 'btn-secondary text-text-primary'
           }`}
           title={isVideoOff ? "Turn Camera On" : "Turn Camera Off"}
         >
           {isVideoOff ? <VideoCameraSlashIcon className="w-5 h-5" /> : <VideoCameraIcon className="w-5 h-5 text-primary" />}
         </button>

         <button 
           onClick={toggleScreenShare}
           className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300 ${
             isScreenSharing 
               ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-600 border border-emerald-200' 
               : 'btn-secondary text-text-primary'
           }`}
           title={isScreenSharing ? "Stop Sharing Screen" : "Share Screen"}
         >
           <ComputerDesktopIcon className={`w-5 h-5 ${isScreenSharing ? 'text-emerald-600 animate-pulse' : 'text-primary'}`} />
         </button>

         <div className="w-px h-6 bg-border mx-2"></div>

         <button 
           onClick={handleLeave}
           className="h-10 px-6 btn-danger rounded-xl text-xs font-extrabold uppercase tracking-wider shadow-sm"
           title="Leave Meeting"
         >
           <PhoneXMarkIcon className="w-4 h-4 mr-2" />
           Leave Meet
         </button>
      </div>

    </div>
  );
};

// Extracted remote video component to handle stream assignment reliably
const RemoteVideo = ({ stream: remoteStream }) => {
  const ref = useRef(null);
  
  useEffect(() => {
    console.log(`[DIAGNOSTIC - 8. VIDEO ELEMENT ATTACHED] Attaching remote stream to video element:`, remoteStream);
    if (ref.current && remoteStream) {
      ref.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  return <video ref={ref} autoPlay playsInline className="w-full h-full object-cover" />;
};

export default MeetRoom;
