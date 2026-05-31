import { useEffect, useRef, useState, useCallback } from "react";
import { io } from "socket.io-client";

const useMeetSocket = (onMeetEnded) => {
  const socketRef = useRef(null);
  const [participants, setParticipants] = useState([]);

  // Capture onMeetEnded in a stable ref to prevent socket reconstruction on render
  const onMeetEndedRef = useRef(onMeetEnded);
  useEffect(() => {
    onMeetEndedRef.current = onMeetEnded;
  }, [onMeetEnded]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const socketUrl = (import.meta.env.VITE_API_URL || "http://localhost:3000/api").replace("/api", "");

    console.log(`[SOCKET CONNECT] Initiating connection to socket room at ${socketUrl}`);
    socketRef.current = io(socketUrl, {
      withCredentials: true,
      auth: { token }
    });

    const socket = socketRef.current;

    socket.on("connect", () => {
      console.log(`[SOCKET CONNECT] Connection established. Socket ID: ${socket.id}`);
    });

    socket.on("disconnect", (reason) => {
      console.log(`[SOCKET DISCONNECT] Socket disconnected. Reason: ${reason}`);
    });

    socket.on("meet-participants-list", (list) => {
      console.log(`[SOCKET RECEIVE] Received "meet-participants-list" with ${list.length} participants:`, list);
      setParticipants(list);
    });

    socket.on("user-joined-meet", (user) => {
      console.log(`[PARTICIPANT JOINED] Remote user joined signaling room:`, user);
      setParticipants(prev => {
        if (prev.find(p => p.userId === user.userId)) return prev;
        return [...prev, user];
      });
    });

    socket.on("user-left-meet", ({ userId }) => {
      console.log(`[PARTICIPANT LEFT] Remote user left signaling room: userId=${userId}`);
      setParticipants(prev => prev.filter(p => p.userId !== userId));
    });

    socket.on("toggle-audio", ({ userId, isMuted }) => {
      console.log(`[SOCKET RECEIVE] toggle-audio: userId=${userId}, isMuted=${isMuted}`);
      setParticipants(prev => prev.map(p => p.userId === userId ? { ...p, isMuted } : p));
    });

    socket.on("toggle-video", ({ userId, isVideoOff }) => {
      console.log(`[SOCKET RECEIVE] toggle-video: userId=${userId}, isVideoOff=${isVideoOff}`);
      setParticipants(prev => prev.map(p => p.userId === userId ? { ...p, isVideoOff } : p));
    });

    socket.on("meet-ended", () => {
      console.log(`[SOCKET RECEIVE] "meet-ended" event. Triggering cleanup redirect...`);
      if (onMeetEndedRef.current) onMeetEndedRef.current();
    });

    return () => {
      if (socket) {
        console.log(`[SOCKET CLEANUP] Disconnecting socket ${socket.id}`);
        socket.disconnect();
      }
    };
  }, []); // Mounted once, remains stable!

  const emitJoin = useCallback((roomId, peerId, name, userId) => {
    if (socketRef.current) {
      console.log(`[DIAGNOSTIC - 2. USER JOINED ROOM] Emitting "join-meet-room" for roomId: ${roomId}, peerId: ${peerId}, name: ${name}, userId: ${userId}`);
      socketRef.current.emit("join-meet-room", { roomId, peerId, name, userId });
    }
  }, []);

  const emitLeave = useCallback((roomId, userId) => {
    if (socketRef.current) {
      console.log(`[SOCKET EMIT] Emitting "leave-meet-room" for roomId: ${roomId}, userId: ${userId}`);
      socketRef.current.emit("leave-meet-room", { roomId, userId });
    }
  }, []);

  const emitToggleAudio = useCallback((roomId, isMuted, userId) => {
    if (socketRef.current) {
      console.log(`[SOCKET EMIT] Emitting "toggle-audio" for roomId: ${roomId}, isMuted: ${isMuted}, userId: ${userId}`);
      socketRef.current.emit("toggle-audio", { roomId, isMuted, userId });
    }
  }, []);

  const emitToggleVideo = useCallback((roomId, isVideoOff, userId) => {
    if (socketRef.current) {
      console.log(`[SOCKET EMIT] Emitting "toggle-video" for roomId: ${roomId}, isVideoOff: ${isVideoOff}, userId: ${userId}`);
      socketRef.current.emit("toggle-video", { roomId, isVideoOff, userId });
    }
  }, []);

  return {
    participants,
    emitJoin,
    emitLeave,
    emitToggleAudio,
    emitToggleVideo
  };
};

export default useMeetSocket;
