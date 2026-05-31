import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from '../../utils/axios';
import { useAuth } from '../../context/AuthContext';
import CountdownTimer from '../../components/CountdownTimer';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import Modal from '../../components/Modal';
import toast from 'react-hot-toast';
import TeamChat from '../chat/TeamChat';
import TaskBoard from '../tasks/TaskBoard';
import useSocket from '../../hooks/useSocket';
import { 
  ArrowLeftIcon,
  VideoCameraIcon,
  SparklesIcon,
  ChatBubbleLeftRightIcon,
  ClipboardDocumentListIcon,
  InformationCircleIcon
} from '@heroicons/react/24/outline';

const TeamDetails = () => {
  const { teamId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const socket = useSocket();

  const [activeTab, setActiveTab] = useState('overview');
  const [team, setTeam] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Tab 4: Meet state
  const [meets, setMeets] = useState([]);
  const [showMeetModal, setShowMeetModal] = useState(false);
  const [meetForm, setMeetForm] = useState({ title: '', date: '', time: '', duration: 30 });
  
  // Tab 5: AI state
  const [chemistry, setChemistry] = useState(null);
  const [skillGap, setSkillGap] = useState(null);
  const [ideaValid, setIdeaValid] = useState(null);
  const [aiMatch, setAiMatch] = useState([]);
  const [projectSummary, setProjectSummary] = useState(null);
  const [aiLoading, setAiLoading] = useState({ chemistry: false, skillGap: false, validate: false, match: false, summary: false });
  const [ideaForm, setIdeaForm] = useState({ title: '', description: '', targetUsers: '', techStack: '' });

  const isLeader = team?.leader?._id && user?._id && String(team.leader._id).trim().toLowerCase() === String(user._id).trim().toLowerCase();
  const isMember = isLeader || team?.members?.some(m => {
    const memberUserId = m.userId?._id || m.userId;
    return memberUserId && user?._id && String(memberUserId).trim().toLowerCase() === String(user._id).trim().toLowerCase();
  });

  useEffect(() => {
    fetchTeamData();
    if (isMember) {
      fetchMeets();
    }
  }, [teamId, isMember]);

  useEffect(() => {
    if (!socket || !teamId || !isMember) return;

    console.log(`[SOCKET EMIT] Emitting join_team_chat for teamId: ${teamId}`);
    socket.emit("join_team_chat", { teamId });

    const handleMeetStarted = (data) => {
      console.log(`[SOCKET RECEIVE] Received "meet-started" event with payload:`, data);
      fetchMeets();
    };

    const handleMeetEnded = (data) => {
      console.log(`[SOCKET RECEIVE] Received "meet-ended" event with payload:`, data);
      fetchMeets();
    };

    socket.on("meet-started", handleMeetStarted);
    socket.on("meet-ended", handleMeetEnded);

    return () => {
      socket.off("meet-started", handleMeetStarted);
      socket.off("meet-ended", handleMeetEnded);
    };
  }, [socket, teamId, isMember]);

  const fetchTeamData = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`/teams/${teamId}`);
      setTeam(res.data?.team || res.data?.data || res.data);
      // Try to preload chemistry
      const chemRes = await axios.get(`/ai/chemistry/${teamId}`).catch(() => null);
      if (chemRes) setChemistry(chemRes.data?.data || chemRes.data);
    } catch (error) {
      toast.error('Failed to load team details');
      navigate('/teams');
    } finally {
      setLoading(false);
    }
  };

  const fetchMeets = async () => {
    try {
      console.log(`[MEET FETCH] Initiated fetch for teamId: ${teamId}`);
      const res = await axios.get(`/meet/${teamId}`);
      const data = res.data?.data || res.data || [];
      console.log(`[MEET FETCH] Successfully fetched ${data.length} meetings:`);
      data.forEach((m, idx) => {
        console.log(`[MEET FETCH - ITEM ${idx + 1}] Details:
        - _id: ${m._id}
        - roomId: ${m.roomId}
        - teamId: ${m.teamId?._id || m.teamId}
        - status: ${m.status}
        - createdAt: ${m.createdAt}
        - startedAt: ${m.startedAt}
        - endedAt: ${m.endedAt}`);
      });
      console.log(`[MEET STATE UPDATE] Updating React state meets with ${data.length} items`);
      setMeets(data);
    } catch (error) {
      console.error(`[MEET FETCH ERROR] Failed to fetch meetings for teamId: ${teamId}:`, error);
    }
  };

  const handleLeaveTeam = async () => {
    if (!window.confirm('Are you sure you want to leave this team?')) return;
    try {
      await axios.patch(`/teams/${teamId}/leave`);
      toast.success('You have left the team');
      navigate('/teams');
    } catch (error) {
      toast.error('Failed to leave team');
    }
  };

  const handleScheduleMeet = async (e) => {
    e.preventDefault();
    try {
      const scheduledDateTime = new Date(`${meetForm.date}T${meetForm.time}`);
      await axios.post(`/meet/schedule/${teamId}`, {
        title: meetForm.title,
        scheduledAt: scheduledDateTime.toISOString(),
        duration: Number(meetForm.duration)
      });
      toast.success('Meet scheduled');
      setShowMeetModal(false);
      fetchMeets();
    } catch (error) {
      toast.error('Failed to schedule meet');
    }
  };

  const handleStartMeet = async (roomId) => {
    try {
      await axios.patch(`/meet/start/${roomId}`);
      toast.success('Meet started!');
      navigate(`/meet/${roomId}`);
    } catch (error) {
      toast.error('Failed to start meet');
    }
  };

  const handleStartInstantMeet = async () => {
    try {
      const now = new Date();
      // Schedule an instant meet
      const res = await axios.post(`/meet/schedule/${teamId}`, {
        title: `Instant Meet - ${team?.teamName || 'Squad'}`,
        scheduledAt: now.toISOString(),
        duration: 60
      });
      const meetData = res.data?.data || res.data;
      if (meetData?.roomId) {
        // Automatically start meeting
        await axios.patch(`/meet/start/${meetData.roomId}`);
        toast.success('Instant meeting started!');
        navigate(`/meet/${meetData.roomId}`);
      } else {
        throw new Error('Room ID not returned from schedule endpoint');
      }
    } catch (error) {
      console.error("Failed to start instant meeting:", error);
      toast.error('Failed to start instant meeting');
    }
  };

  const handleCancelMeet = async (meetId) => {
    if (!window.confirm('Cancel this meet?')) return;
    try {
      await axios.delete(`/meet/${meetId}`);
      toast.success('Meet cancelled');
      fetchMeets();
    } catch (error) {
      toast.error('Failed to cancel meet');
    }
  };

  // AI Function handlers
  const fetchSkillGap = async () => {
    setAiLoading(prev => ({...prev, skillGap: true}));
    try {
      const res = await axios.get(`/ai/skill-gap/${teamId}`);
      setSkillGap(res.data?.data || res.data);
    } catch (err) { toast.error('Skill gap analysis failed'); }
    finally { setAiLoading(prev => ({...prev, skillGap: false})); }
  };

  const handleValidateIdea = async (e) => {
    e.preventDefault();
    setAiLoading(prev => ({...prev, validate: true}));
    try {
      const res = await axios.post(`/ai/validate-idea/${teamId}`, ideaForm);
      setIdeaValid(res.data?.data || res.data);
    } catch (err) { toast.error('Idea validation failed'); }
    finally { setAiLoading(prev => ({...prev, validate: false})); }
  };

  const fetchAiMatch = async () => {
    setAiLoading(prev => ({...prev, match: true}));
    try {
      const res = await axios.get(`/ai/match/${teamId}`);
      setAiMatch(res.data?.data?.matches || res.data?.matches || res.data?.data || res.data || []);
    } catch (err) { toast.error('Matchmaker failed'); }
    finally { setAiLoading(prev => ({...prev, match: false})); }
  };

  const fetchSummary = async () => {
    setAiLoading(prev => ({...prev, summary: true}));
    try {
      const res = await axios.get(`/summary/${teamId}/project`);
      setProjectSummary(res.data?.data || res.data);
    } catch (err) { toast.error('Summary failed'); }
    finally { setAiLoading(prev => ({...prev, summary: false})); }
  };

  if (loading) return <div className="flex h-screen items-center justify-center"><LoadingSpinner /></div>;
  if (!team) return null;

  const tabs = [
    { id: 'overview', name: 'Overview', icon: InformationCircleIcon },
    { id: 'chat', name: 'Chat', icon: ChatBubbleLeftRightIcon },
    { id: 'tasks', name: 'Tasks', icon: ClipboardDocumentListIcon },
    { id: 'meet', name: 'Meet', icon: VideoCameraIcon },
    { id: 'ai', name: 'AI Tools', icon: SparklesIcon }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in font-sans relative">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-border/80 pb-6 relative z-10">
        <div className="flex items-center gap-4">
          <Link 
            to="/teams" 
            className="p-2.5 bg-white border border-border rounded-xl text-gray-500 hover:text-gray-900 transition-all flex items-center justify-center shadow-sm hover:shadow-md"
          >
            <ArrowLeftIcon className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="font-display font-black text-2xl sm:text-3xl text-gray-900 tracking-tight leading-tight">
              {team.teamName || team.name}
            </h1>
            {team.hackathon && (
              <p className="text-xs text-primary font-bold mt-1.5 uppercase tracking-wider flex items-center gap-1.5">
                <span>🏆</span> Hackathon: <span className="text-gray-700 font-semibold normal-case">{team.hackathon.name}</span>
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="border-b border-border mb-8 overflow-x-auto relative z-10">
        <nav className="flex space-x-8 min-w-max px-1">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 py-4 px-1 border-b-2 font-bold text-sm transition-all whitespace-nowrap ${
                activeTab === tab.id
                  ? 'border-primary text-primary'
                  : 'border-transparent text-text-muted hover:text-text-primary hover:border-border'
              }`}
            >
              <tab.icon className="w-5 h-5" />
              {tab.name}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Contents */}
      <div className="min-h-[500px] relative z-10">
        {activeTab === 'overview' && (
          <div className="space-y-8 animate-fade-in">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Left Column */}
              <div className="md:col-span-2 space-y-6">
                <div className="bg-white border border-border rounded-2xl p-6 shadow-sm">
                  <h2 className="text-base font-extrabold text-gray-900 mb-5 flex items-center gap-2 tracking-tight">
                    <span>👥</span> Team Members
                  </h2>
                  <div className="space-y-3">
                    {/* Leader */}
                    <div className="flex items-center justify-between p-4 bg-gray-50/50 border border-border/80 rounded-xl hover:border-blue-200 transition-all group">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 text-primary flex items-center justify-center font-bold text-lg">
                          {team.leader?.name?.charAt(0).toUpperCase() || 'L'}
                        </div>
                        <div>
                          <p className="font-bold text-gray-900 flex items-center gap-2">
                            {team.leader?.name} 
                            <span className="text-[9px] bg-primary text-white font-black px-2 py-0.5 rounded-full shadow-sm tracking-wider uppercase">
                              LEADER
                            </span>
                          </p>
                          <Link 
                            to={`/profile/${team.leader?.username || team.leader?._id}`} 
                            className="text-xs text-primary hover:text-blue-700 font-bold flex items-center gap-1 mt-1 transition-colors"
                          >
                            View Profile <span>→</span>
                          </Link>
                        </div>
                      </div>
                    </div>
                    {/* Members */}
                    {team.members?.filter(m => {
                      const memberUserId = m.userId?._id || m.userId;
                      const leaderId = team.leader?._id || team.leader;
                      return memberUserId && leaderId && String(memberUserId).trim().toLowerCase() !== String(leaderId).trim().toLowerCase();
                    }).map(member => {
                      const memberUser = member.userId || member;
                      return (
                        <div key={member._id || memberUser._id} className="flex items-center justify-between p-4 bg-white border border-border/80 rounded-xl hover:border-blue-100 transition-all">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-gray-50 border border-border text-gray-600 flex items-center justify-center font-bold text-lg">
                              {memberUser.name?.charAt(0).toUpperCase() || 'M'}
                            </div>
                            <div>
                              <p className="font-bold text-gray-900">{memberUser.name}</p>
                              <Link 
                                to={`/profile/${memberUser.username || memberUser._id}`} 
                                className="text-xs text-primary hover:text-blue-700 font-bold flex items-center gap-1 mt-1 transition-colors"
                              >
                                View Profile <span>→</span>
                              </Link>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-white border border-border rounded-2xl p-6 shadow-sm">
                  <h2 className="text-base font-extrabold text-gray-900 mb-5 flex items-center gap-2 tracking-tight">
                    <span>🎯</span> Open Slots
                  </h2>
                  {team.openSlots?.length > 0 ? (
                    <div className="space-y-3">
                      {team.openSlots.map((slot, idx) => (
                        <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-gray-50/50 border border-border/80 rounded-xl gap-4 hover:border-blue-100 transition-all">
                          <div>
                            <p className="font-bold text-gray-900 flex items-center gap-2">
                              {slot.role}
                              {slot.filled || slot.isFilled ? (
                                <span className="text-[9px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-100 font-bold uppercase tracking-wider">FILLED</span>
                              ) : (
                                <span className="text-[9px] bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full border border-amber-100 font-bold uppercase tracking-wider">OPEN</span>
                              )}
                            </p>
                            <p className="text-xs text-gray-500 mt-1.5 font-semibold flex items-center gap-1">
                              <span>🏆</span> Min Score: <span className="text-gray-900 font-bold">{slot.minScore}</span>
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {slot.requiredSkills?.map((skill, sIdx) => (
                              <span key={sIdx} className="text-xs bg-blue-50 border border-blue-100/60 px-2.5 py-1 rounded-full text-primary font-bold">
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-6 bg-gray-50/40 border border-dashed border-border rounded-xl">
                      <p className="text-sm text-gray-500 font-semibold">No open slots available for this squad.</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column */}
              <div className="space-y-6">
                <div className="bg-white border border-border rounded-2xl p-6 text-center shadow-sm relative overflow-hidden">
                  <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4">Hackathon Starts In</h3>
                  {team.hackathon?.startDate ? (
                    <div className="py-2 flex justify-center">
                      <CountdownTimer targetDate={team.hackathon.startDate} />
                    </div>
                  ) : (
                    <span className="text-sm text-gray-500 font-semibold">Date not set</span>
                  )}
                </div>

                {chemistry && (
                  <div className="bg-white border border-border rounded-2xl p-6 shadow-sm relative overflow-hidden">
                    <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-5 flex justify-between items-center">
                      <span>Team Chemistry</span>
                      <span className="text-lg">🧪</span>
                    </h3>
                    <div className="text-center mb-6">
                      <div className="inline-flex items-baseline gap-1 relative">
                        <span className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">{chemistry.score}</span>
                        <span className="text-xs text-gray-400 font-bold">/100</span>
                      </div>
                      <p className="text-sm font-extrabold mt-2 text-gray-900">{chemistry.verdict}</p>
                    </div>
                    <div className="space-y-3 mt-4 border-t border-border pt-4">
                      {chemistry.strengths?.slice(0, 3).map((s, i) => (
                        <div key={i} className="flex items-start gap-2.5 text-xs text-gray-600 font-medium">
                          <span className="text-emerald-500 text-[10px] mt-1 shrink-0">✔</span>
                          <span>{s}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-2 space-y-3">
                  {isLeader && (
                    <>
                      <button className="w-full py-3 bg-white hover:bg-gray-50 text-gray-800 rounded-xl transition-all font-bold border border-border flex items-center justify-center gap-2 text-xs shadow-sm">
                        <span>✏</span> Edit Team
                      </button>
                      <button className="w-full py-3 bg-white hover:bg-gray-50 text-gray-800 rounded-xl transition-all font-bold border border-border flex items-center justify-center gap-2 text-xs shadow-sm">
                        <span>⚙</span> Manage Slots
                      </button>
                    </>
                  )}
                  {isMember && !isLeader && (
                    <button 
                      onClick={handleLeaveTeam} 
                      className="w-full py-3 bg-red-50 hover:bg-red-100/80 text-danger border border-red-200 rounded-xl transition-all font-bold text-xs shadow-sm flex items-center justify-center gap-2"
                    >
                      <span>🚪</span> Leave Team
                    </button>
                  )}
                  {!isMember && (
                    <div className="bg-gray-50 border border-border rounded-2xl p-5 text-center shadow-sm">
                      <span className="text-2xl block mb-2 select-none">📢</span>
                      <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider mb-1">Guest Mode</h4>
                      <p className="text-[11px] text-gray-500 font-semibold leading-relaxed">
                        You are viewing this squad as a visitor. Apply via the Discovery directory to join!
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'chat' && (
          <div className="bg-white border border-border rounded-2xl h-[600px] overflow-hidden shadow-sm animate-fade-in">
             {isMember ? <TeamChat isEmbed={true} teamId={teamId} /> : <div className="p-8 text-center text-gray-500">Members only feature.</div>}
          </div>
        )}

        {activeTab === 'tasks' && (
          <div className="bg-white border border-border rounded-2xl min-h-[600px] shadow-sm p-1 overflow-hidden animate-fade-in">
             {isMember ? <TaskBoard isEmbed={true} teamId={teamId} /> : <div className="p-8 text-center text-gray-500">Members only feature.</div>}
          </div>
        )}

        {activeTab === 'meet' && (
          <div className="space-y-8 animate-fade-in">
            {!isMember ? (
              <div className="p-8 text-center text-gray-500 bg-white border border-border rounded-2xl shadow-sm">Members only feature.</div>
            ) : (
              <>
                {/* Header and Actions */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-border pb-5 gap-4">
                  <div>
                    <h2 className="text-lg font-extrabold text-gray-900 tracking-tight">Team Meetings</h2>
                    <p className="text-xs text-gray-500 mt-0.5 font-semibold">Coordinate standups, pair program, and brainstorm with WebRTC audio & video.</p>
                  </div>
                  {isLeader && (
                    <div className="flex flex-wrap gap-2.5">
                      <button 
                        onClick={handleStartInstantMeet}
                        className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-sm flex items-center gap-1.5 transition-all duration-200"
                      >
                        <span>⚡</span> Start Instant Meeting
                      </button>
                      <button 
                        onClick={() => setShowMeetModal(true)}
                        className="btn-primary text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm flex items-center gap-1.5"
                      >
                        <span>📅</span> Schedule Meeting
                      </button>
                    </div>
                  )}
                </div>

                {/* ==================================================
                    SECTION 1: ACTIVE MEETING
                    ================================================== */}
                <div className="space-y-4">
                  <h3 className="text-xs font-black text-gray-400 uppercase tracking-wider flex items-center gap-2">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                    </span>
                    Active Meeting
                  </h3>
                  
                  {(() => {
                    const activeMeets = meets.filter(m => m.status === 'live');
                    console.log(`[ACTIVE MEETINGS FILTER] meets input count: ${meets.length}, active output count: ${activeMeets.length}`);
                    activeMeets.forEach((m, idx) => {
                      console.log(`[ACTIVE MEETINGS FILTER - ITEM ${idx + 1}] _id: ${m._id}, roomId: ${m.roomId}, status: ${m.status}, startedAt: ${m.startedAt}, endedAt: ${m.endedAt}`);
                    });
                    if (activeMeets.length > 0) {
                      return (
                        <div className="grid grid-cols-1 gap-4">
                          {activeMeets.map(meet => (
                            <div key={meet._id} className="bg-emerald-50 border border-emerald-200 shadow-sm rounded-2xl p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative overflow-hidden group">
                              <div className="space-y-1 z-10">
                                <h4 className="text-base font-extrabold text-emerald-900 flex items-center gap-2">
                                  <span className="relative flex h-2 w-2">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                                  </span>
                                  {meet.title}
                                </h4>
                                <p className="text-xs text-emerald-700 font-semibold">
                                  Started: <span>{new Date(meet.updatedAt || meet.createdAt).toLocaleString()}</span>
                                </p>
                              </div>
                              <Link 
                                to={`/meet/${meet.roomId}`} 
                                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-sm text-center transition-all duration-200 shrink-0 z-10 flex items-center justify-center gap-1.5"
                              >
                                <span>⚡</span> Join Meeting
                              </Link>
                            </div>
                          ))}
                        </div>
                      );
                    } else {
                      return (
                        <div className="bg-white border border-dashed border-border rounded-2xl p-6 text-center text-xs font-bold text-gray-400 select-none">
                          No Active Meeting
                        </div>
                      );
                    }
                  })()}
                </div>

                {/* ==================================================
                    SECTION 2: SCHEDULED MEETINGS
                    ================================================== */}
                <div className="space-y-4">
                  <h3 className="text-xs font-extrabold text-text-muted uppercase tracking-wider flex items-center gap-2">
                    <span>📅</span>
                    Scheduled Meetings
                  </h3>
                  
                  {(() => {
                    const scheduledMeets = meets.filter(m => m.status === 'scheduled');
                    if (scheduledMeets.length > 0) {
                      return (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {scheduledMeets.map(meet => (
                            <div key={meet._id} className="bg-white border border-border rounded-2xl p-5 shadow-sm flex flex-col justify-between hover:border-blue-200 transition-all">
                              <div>
                                <div className="flex justify-between items-start mb-3">
                                  <h4 className="font-extrabold text-gray-900 text-base tracking-tight leading-snug">{meet.title}</h4>
                                  <span className="text-[10px] font-bold text-gray-500 bg-gray-50 px-2.5 py-1 rounded-full border border-border tracking-wider uppercase">Scheduled</span>
                                </div>
                                <div className="space-y-1.5 text-xs text-gray-500 mb-5 font-semibold">
                                  <p className="flex items-center gap-1.5">
                                    <span>📅</span> Date: <span className="text-gray-900 font-bold">{new Date(meet.scheduledAt).toLocaleDateString()}</span>
                                  </p>
                                  <p className="flex items-center gap-1.5">
                                    <span>🕒</span> Time: <span className="text-gray-900 font-bold">{new Date(meet.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                  </p>
                                  <p className="flex items-center gap-1.5">
                                    <span>⌛</span> Duration: <span className="text-gray-900 font-bold">{meet.duration} min</span>
                                  </p>
                                </div>
                              </div>
                              <div className="flex gap-2.5 border-t border-border pt-4 mt-auto">
                                {isLeader && (
                                  <>
                                    <button 
                                      onClick={() => handleStartMeet(meet.roomId)} 
                                      className="flex-1 bg-primary hover:bg-blue-700 text-white py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1"
                                    >
                                      <span>🚀</span> Start Meet
                                    </button>
                                    <button 
                                      onClick={() => handleCancelMeet(meet._id)} 
                                      className="px-4 py-2 bg-red-50 hover:bg-red-100 text-danger rounded-xl text-xs font-bold border border-red-200 transition-all"
                                    >
                                      Cancel
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      );
                    } else {
                      return (
                        <div className="bg-white border border-dashed border-border rounded-2xl p-6 text-center text-xs font-bold text-gray-400 select-none">
                          No scheduled meetings
                        </div>
                      );
                    }
                  })()}
                </div>

                {/* ==================================================
                    SECTION 3: PREVIOUS MEETINGS
                    ================================================== */}
                <div className="space-y-4">
                  <h3 className="text-xs font-extrabold text-text-muted uppercase tracking-wider flex items-center gap-2">
                    <span>🎬</span>
                    Previous Meetings
                  </h3>
                  
                  {(() => {
                    const completedMeets = meets.filter(m => m.status === 'completed' || m.status === 'ended');
                    console.log(`[PREVIOUS MEETINGS FILTER] meets input count: ${meets.length}, completed/ended output count: ${completedMeets.length}`);
                    completedMeets.forEach((m, idx) => {
                      console.log(`[PREVIOUS MEETINGS FILTER - ITEM ${idx + 1}] _id: ${m._id}, roomId: ${m.roomId}, status: ${m.status}, startedAt: ${m.startedAt}, endedAt: ${m.endedAt}`);
                    });
                    if (completedMeets.length > 0) {
                      return (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {completedMeets.map(meet => (
                            <div key={meet._id} className="bg-white border border-border rounded-2xl p-4 shadow-sm flex justify-between items-center hover:border-blue-100 transition-all">
                              <div className="space-y-1">
                                <h4 className="font-extrabold text-gray-950 text-sm tracking-tight">{meet.title}</h4>
                                <p className="text-[11px] text-gray-500 font-semibold flex items-center gap-1.5">
                                  <span>🏁</span> Ended: <span className="text-gray-900">{new Date(meet.endedAt || meet.updatedAt || meet.createdAt).toLocaleString()}</span>
                                </p>
                              </div>
                              <span className="text-[9px] font-bold text-gray-500 bg-gray-50 px-2.5 py-1 rounded-full border border-border tracking-wider uppercase shrink-0">
                                {meet.status === 'completed' ? 'Completed' : 'Ended'}
                              </span>
                            </div>
                          ))}
                        </div>
                      );
                    } else {
                      return (
                        <div className="bg-white border border-dashed border-border rounded-2xl p-6 text-center text-xs font-bold text-gray-400 select-none">
                          No previous meetings
                        </div>
                      );
                    }
                  })()}
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'ai' && (
          <div className="space-y-8 animate-fade-in">
            {!isMember ? (
              <div className="p-8 text-center text-gray-500 bg-white border border-border rounded-2xl shadow-sm">Members only feature.</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* AI Match - Leader Only */}
                {isLeader && (
                  <div className="bg-white border border-border rounded-2xl p-6 md:col-span-2 shadow-sm relative overflow-hidden">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 border-b border-border pb-4">
                      <div>
                        <h2 className="text-base font-extrabold text-gray-900 flex items-center gap-2 tracking-tight">
                          <SparklesIcon className="w-5 h-5 text-primary animate-pulse"/> AI Teammate Matchmaker
                        </h2>
                        <p className="text-xs text-gray-500 mt-0.5 font-semibold">Scans the global developer directory to match candidates with open slots using Gemini analysis.</p>
                      </div>
                      <button 
                        onClick={fetchAiMatch} 
                        disabled={aiLoading.match} 
                        className="btn-primary text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm disabled:opacity-50"
                      >
                        {aiLoading.match ? 'Scanning Talent Network...' : '✨ Find Best Matches'}
                      </button>
                    </div>
                    
                    {aiMatch.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {aiMatch.map((match, i) => (
                          <div key={i} className="bg-white border border-border p-5 rounded-xl flex flex-col justify-between hover:border-blue-200 transition-all">
                            <div>
                              <div className="flex justify-between items-start mb-3 gap-2">
                                <p className="font-extrabold text-gray-950 text-sm leading-snug">{match.name || match.user?.name}</p>
                                <span className="shrink-0 text-[9px] font-black bg-blue-50 text-primary border border-blue-100 px-2 py-0.5 rounded-full uppercase tracking-wider">
                                  Fit: {match.fitRating}/10
                                </span>
                              </div>
                              <p className="text-xs text-gray-500 font-semibold leading-relaxed mb-4">{match.whyGoodFit || match.insight}</p>
                            </div>
                            <button 
                              onClick={() => {
                                axios.post('/join-request/send', { 
                                  teamId, 
                                  appliedRole: match.targetRole || (team.openSlots?.find(s => !s.filled)?.role || ''),
                                  message: 'Hello! Our AI matched your profile with our open slot. Would you be interested in joining?',
                                  isInvite: true
                                }).then(() => toast.success('Invite sent!')).catch(() => toast.error('Failed to send invite'));
                              }}
                              className="w-full py-2 bg-gray-50 hover:bg-gray-100 border border-border text-primary rounded-lg text-xs font-bold transition-all mt-auto flex items-center justify-center gap-1.5"
                            >
                              <span>✉</span> Invite Teammate
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-6 bg-gray-50/40 border border-dashed border-border rounded-xl">
                        <p className="text-xs text-gray-400 font-bold">Click matching button to find candidates for open slots.</p>
                      </div>
                    )}
                  </div>
                )}
 
                {/* Skill Gap */}
                <div className="bg-white border border-border rounded-2xl p-6 shadow-sm flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-center mb-5 border-b border-border pb-3">
                      <h2 className="text-base font-extrabold text-gray-900 flex items-center gap-1.5 tracking-tight">
                        <span>📊</span> Skill Gap Analysis
                      </h2>
                      <button 
                        onClick={fetchSkillGap} 
                        disabled={aiLoading.skillGap} 
                        className="text-xs text-primary hover:text-blue-700 font-bold transition-all disabled:opacity-50"
                      >
                        {aiLoading.skillGap ? 'Analyzing...' : 'Analyze Squad'}
                      </button>
                    </div>
                    {skillGap ? (
                      <div className="space-y-4">
                        <div>
                          <h4 className="text-[10px] font-black text-rose-500 uppercase tracking-widest mb-2 flex items-center gap-1">
                            <span>●</span> Critical Gaps
                          </h4>
                          <div className="flex flex-wrap gap-1.5">
                            {skillGap.criticalGaps?.map((gap, i) => (
                              <span key={i} className="bg-rose-50 text-rose-700 border border-rose-100 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider">
                                {gap}
                              </span>
                            ))}
                            {(!skillGap.criticalGaps || skillGap.criticalGaps.length === 0) && (
                              <span className="text-xs text-gray-500 font-semibold italic">None detected</span>
                            )}
                          </div>
                        </div>
                        <div>
                          <h4 className="text-[10px] font-black text-amber-600 uppercase tracking-widest mb-2 flex items-center gap-1">
                            <span>●</span> Optional / Nice to Have
                          </h4>
                          <div className="flex flex-wrap gap-1.5">
                            {skillGap.niceToHave?.map((gap, i) => (
                              <span key={i} className="bg-amber-50 text-amber-700 border border-amber-100 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider">
                                {gap}
                              </span>
                            ))}
                            {(!skillGap.niceToHave || skillGap.niceToHave.length === 0) && (
                              <span className="text-xs text-gray-500 font-semibold italic">None detected</span>
                            )}
                          </div>
                        </div>
                        <div className="bg-gray-50 border border-border p-3.5 rounded-xl mt-3">
                          <p className="text-xs text-gray-600 leading-relaxed font-semibold">
                            <strong className="text-gray-900 font-extrabold block mb-1">💡 Smart Recommendation:</strong> 
                            {skillGap.recommendation}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-10 bg-gray-50/40 border border-dashed border-border rounded-xl flex items-center justify-center min-h-[160px]">
                        <p className="text-xs text-gray-400 font-bold max-w-[80%] italic">Detect missing engineering profiles based on scheduled sprint tasks and team profile databases.</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Project Summary */}
                <div className="bg-white border border-border rounded-2xl p-6 shadow-sm flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-center mb-5 border-b border-border pb-3">
                      <h2 className="text-base font-extrabold text-gray-900 flex items-center gap-1.5 tracking-tight">
                        <span>📝</span> AI Project Briefing
                      </h2>
                      <button 
                        onClick={fetchSummary} 
                        disabled={aiLoading.summary} 
                        className="text-xs text-primary hover:text-blue-700 font-bold transition-all disabled:opacity-50"
                      >
                        {aiLoading.summary ? 'Synthesizing...' : 'Generate Brief'}
                      </button>
                    </div>
                    {projectSummary ? (
                       <div className="bg-gray-50 border border-border p-4 rounded-xl max-h-[220px] overflow-y-auto">
                         <p className="text-xs text-gray-600 leading-relaxed font-semibold whitespace-pre-wrap">{projectSummary.summary}</p>
                       </div>
                    ) : (
                      <div className="text-center py-10 bg-gray-50/40 border border-dashed border-border rounded-xl flex items-center justify-center min-h-[160px]">
                        <p className="text-xs text-gray-400 font-bold max-w-[80%] italic">Synthesize active task statuses, chat conversations, and files into an executive project progress summary.</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Idea Validator */}
                <div className="bg-white border border-border rounded-2xl p-6 md:col-span-2 shadow-sm">
                   <div className="border-b border-border pb-4 mb-5">
                     <h2 className="text-base font-extrabold text-gray-900 flex items-center gap-1.5 tracking-tight">
                       <span>💡</span> Pitch & Product Idea Validator
                     </h2>
                     <p className="text-xs text-gray-500 mt-0.5 font-semibold">Submit your project idea to receive a technical feasibility review and rating breakdown from Gemini.</p>
                   </div>
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                     <form onSubmit={handleValidateIdea} className="space-y-4">
                       <div>
                         <input 
                           type="text" 
                           placeholder="Project Title" 
                           required 
                           value={ideaForm.title} 
                           onChange={e => setIdeaForm({...ideaForm, title: e.target.value})} 
                           className="w-full bg-white border border-border rounded-xl px-4 py-2.5 text-xs text-gray-900 placeholder-gray-400 outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all font-bold"
                         />
                       </div>
                       <div>
                         <textarea 
                           placeholder="Pitch Description (Explain product objective, solution, target audience...)" 
                           required 
                           rows="4" 
                           value={ideaForm.description} 
                           onChange={e => setIdeaForm({...ideaForm, description: e.target.value})} 
                           className="w-full bg-white border border-border rounded-xl px-4 py-2.5 text-xs text-gray-900 placeholder-gray-400 outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all font-semibold resize-none"
                         ></textarea>
                       </div>
                       <div className="grid grid-cols-2 gap-4">
                         <input 
                           type="text" 
                           placeholder="Target Segment" 
                           required 
                           value={ideaForm.targetUsers} 
                           onChange={e => setIdeaForm({...ideaForm, targetUsers: e.target.value})} 
                           className="w-full bg-white border border-border rounded-xl px-4 py-2.5 text-xs text-gray-900 placeholder-gray-400 outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all font-bold"
                         />
                         <input 
                           type="text" 
                           placeholder="Tech Stack" 
                           required 
                           value={ideaForm.techStack} 
                           onChange={e => setIdeaForm({...ideaForm, techStack: e.target.value})} 
                           className="w-full bg-white border border-border rounded-xl px-4 py-2.5 text-xs text-gray-900 placeholder-gray-400 outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all font-bold"
                         />
                       </div>
                       <button 
                         type="submit" 
                         disabled={aiLoading.validate} 
                         className="btn-primary text-xs font-bold py-2.5 rounded-xl shadow-sm w-full disabled:opacity-50 transition-all"
                       >
                         {aiLoading.validate ? 'Analyzing Pitch Feasibility...' : '🚀 Submit Idea to Validator'}
                       </button>
                     </form>
                     
                     <div className="bg-gray-50 border border-border rounded-xl p-5 flex flex-col justify-center min-h-[220px]">
                       {ideaValid ? (
                         <div className="space-y-4">
                           <div className="flex justify-between items-center border-b border-border pb-3">
                             <div>
                               <h3 className="font-extrabold text-sm text-gray-900 tracking-tight uppercase">{ideaValid.verdict}</h3>
                               <p className="text-[10px] text-gray-400 mt-0.5 font-bold">Overall Verdict</p>
                             </div>
                             <span className="text-xl font-black text-primary bg-blue-50 border border-blue-100 px-3 py-1 rounded-xl">
                               {ideaValid.overallScore}/10
                             </span>
                           </div>
                           <p className="text-xs text-gray-500 font-semibold leading-relaxed">{ideaValid.summary}</p>
                           <div className="space-y-2.5 border-t border-border pt-3.5">
                             {['feasibility', 'innovation', 'marketFit'].map(key => (
                               <div key={key} className="flex justify-between items-center text-xs">
                                 <span className="text-gray-500 capitalize font-bold">{key.replace(/([A-Z])/g, ' $1')}</span>
                                 <div className="flex items-center gap-2">
                                   <div className="w-24 h-1.5 bg-gray-200 rounded-full overflow-hidden border border-border">
                                     <div 
                                       className="h-full bg-primary" 
                                       style={{ width: `${(ideaValid.ratings?.[key] || 0) * 10}%` }}
                                     />
                                   </div>
                                   <span className="font-bold text-gray-900 min-w-[32px] text-right">{ideaValid.ratings?.[key] || 0}/10</span>
                                 </div>
                                </div>
                             ))}
                           </div>
                         </div>
                       ) : (
                         <div className="text-center py-6">
                           <span className="text-3xl block mb-2">📊</span>
                           <p className="text-xs text-gray-400 font-bold max-w-[80%] mx-auto italic">Submit your proposal on the left to receive a breakdown across Feasibility, Innovation, and Market Fit metrics.</p>
                         </div>
                       )}
                     </div>
                   </div>
                 </div>

              </div>
            )}
          </div>
        )}
      </div>

      {/* Meet Modal */}
      <Modal isOpen={showMeetModal} onClose={() => setShowMeetModal(false)} title="Schedule a Meet">
        <form onSubmit={handleScheduleMeet} className="space-y-5 font-sans">
          <div>
            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Title</label>
            <input 
              type="text" 
              required 
              value={meetForm.title} 
              onChange={e => setMeetForm({...meetForm, title: e.target.value})} 
              className="w-full bg-white border border-border rounded-xl px-4 py-2.5 text-xs text-gray-900 placeholder-gray-400 outline-none focus:border-primary transition-all font-bold" 
              placeholder="e.g. Daily Standup / Sprint Planning"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Date</label>
              <input 
                type="date" 
                required 
                value={meetForm.date} 
                onChange={e => setMeetForm({...meetForm, date: e.target.value})} 
                className="w-full bg-white border border-border rounded-xl px-4 py-2.5 text-xs text-gray-900 outline-none focus:border-primary transition-all font-bold cursor-pointer"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Time</label>
              <input 
                type="time" 
                required 
                value={meetForm.time} 
                onChange={e => setMeetForm({...meetForm, time: e.target.value})} 
                className="w-full bg-white border border-border rounded-xl px-4 py-2.5 text-xs text-gray-900 outline-none focus:border-primary transition-all font-bold cursor-pointer"
              />
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Duration (minutes)</label>
            <div className="relative flex items-center">
              <select 
                value={meetForm.duration} 
                onChange={e => setMeetForm({...meetForm, duration: Number(e.target.value)})} 
                className="w-full bg-white border border-border rounded-xl pl-4 pr-10 py-2.5 text-xs text-gray-900 outline-none focus:border-primary transition-all font-bold cursor-pointer appearance-none"
              >
                <option value={30}>30 Minutes</option>
                <option value={60}>60 Minutes</option>
                <option value={90}>90 Minutes</option>
              </select>
              <svg className="w-4 h-4 text-gray-400 absolute right-3.5 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>
          <div className="pt-4 flex justify-end gap-3 border-t border-border">
            <button 
              type="button" 
              onClick={() => setShowMeetModal(false)} 
              className="btn-outline px-5 py-2.5 text-xs font-bold transition-all"
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="btn-primary px-5 py-2.5 text-xs font-bold shadow-sm transition-all"
            >
              Schedule Meet 📅
            </button>
          </div>
        </form>
      </Modal>

    </div>
  );
};

export default TeamDetails;
