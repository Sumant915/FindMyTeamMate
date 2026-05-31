const Meet = require("../models/Meet");
const Team = require("../models/team.model");

// In-memory active meetings participant tracker
const activeMeets = {}; 
const meetCompletionTimeouts = {};

const scheduleMeetCompletionGracePeriod = (roomId, io) => {
  if (meetCompletionTimeouts[roomId]) {
    clearTimeout(meetCompletionTimeouts[roomId]);
  }

  meetCompletionTimeouts[roomId] = setTimeout(async () => {
    try {
      const currentMeet = await Meet.findOne({ roomId });
      const currentActiveCount = activeMeets[roomId] ? activeMeets[roomId].length : 0;

      if (currentMeet && currentMeet.status === "live" && currentActiveCount === 0) {
        currentMeet.status = "completed";
        currentMeet.endedAt = new Date();
        
        currentMeet.participants.forEach(p => {
          if (!p.leftAt) p.leftAt = new Date();
        });

        await currentMeet.save();
        console.log(`Grace period ended. Meet ${roomId} status set to completed.`);

        io.to(roomId).emit("meet-ended", { roomId });
        io.to(currentMeet.teamId.toString()).emit("meet-ended", { roomId });

        delete activeMeets[roomId];
        delete meetCompletionTimeouts[roomId];
      }
    } catch (err) {
      console.error("Error in meet completion grace period:", err);
    }
  }, 60000);
};

/**
 * Socket.io handlers for real-time team collaboration and video meetings
 */
module.exports = (io, socket) => {
  // Join a team's real-time chat room
  socket.on("join_team_chat", ({ teamId }) => {
    if (teamId) {
      socket.join(teamId);
      console.log(`Socket ${socket.id} joined team room: ${teamId}`);
    }
  });

  // Leave a team's real-time chat room
  socket.on("leave_team_chat", ({ teamId }) => {
    if (teamId) {
      socket.leave(teamId);
      console.log(`Socket ${socket.id} left team room: ${teamId}`);
    }
  });

  // Typing indicators
  socket.on("typing", ({ teamId, userName }) => {
    if (teamId) {
      socket.to(teamId).emit("user_typing", { userName });
    }
  });

  socket.on("stop_typing", ({ teamId, userName }) => {
    if (teamId) {
      socket.to(teamId).emit("user_stop_typing", { userName });
    }
  });

  // ==========================================
  // VIDEO MEET SOCKET.IO EVENTS
  // ==========================================

  // Join video meeting room
  socket.on("join-meet-room", async ({ roomId, userId, peerId, name }) => {
    try {
      if (!roomId || !userId || !peerId) return;

      if (meetCompletionTimeouts[roomId]) {
        clearTimeout(meetCompletionTimeouts[roomId]);
        delete meetCompletionTimeouts[roomId];
        console.log(`Cancelled completion timeout for room ${roomId} as a user joined.`);
      }

      const meet = await Meet.findOne({ roomId });
      if (!meet) return;

      if (meet.status === "ended" || meet.status === "completed") {
        socket.emit("error", { message: "Meet has ended" });
        return;
      }

      // Check membership
      const team = await Team.findById(meet.teamId);
      if (!team) return;

      const isMember = team.members.some(
        (member) => member.userId.toString() === userId.toString()
      );

      if (!isMember) {
        socket.emit("error", { message: "Only team members are allowed in this meeting" });
        return;
      }

      socket.join(roomId);
      console.log(`Socket ${socket.id} joined video meet room: ${roomId}`);

      // Set socket references for disconnect fallback
      socket.meetRoomId = roomId;
      socket.meetUserId = userId;

      // Initialize active list for the room
      if (!activeMeets[roomId]) {
        activeMeets[roomId] = [];
      }

      // Filter out any stale connections for this user to prevent duplicates
      activeMeets[roomId] = activeMeets[roomId].filter(
        (p) => p.userId !== userId && p.socketId !== socket.id
      );

      // Get currently active participants in the room
      const currentParticipants = [...activeMeets[roomId]];

      // Send the list of current participants to the joining client
      socket.emit("meet-participants-list", currentParticipants);

      // Add joining user to active list
      activeMeets[roomId].push({
        userId,
        peerId,
        name,
        socketId: socket.id
      });

      // Upsert participant history in DB
      const existingParticipant = meet.participants.find(
        (p) => p.userId.toString() === userId.toString()
      );

      if (existingParticipant) {
        existingParticipant.joinedAt = new Date();
        existingParticipant.leftAt = null;
      } else {
        meet.participants.push({
          userId,
          joinedAt: new Date(),
          leftAt: null,
        });
      }

      await meet.save();

      // Emit user-joined-meet to other members in the room
      socket.to(roomId).emit("user-joined-meet", { userId, peerId, name });
    } catch (error) {
      console.error("Error joining video meeting room:", error);
    }
  });

  // Leave video meeting room
  socket.on("leave-meet-room", async ({ roomId, userId }) => {
    try {
      if (!roomId || !userId) return;

      const meet = await Meet.findOne({ roomId });
      if (meet) {
        const participant = meet.participants.find(
          (p) => p.userId.toString() === userId.toString() && !p.leftAt
        );
        
        if (participant) {
          participant.leftAt = new Date();

          // Clean up socket mapping in activeMeets list
          if (activeMeets[roomId]) {
            activeMeets[roomId] = activeMeets[roomId].filter(
              (p) => p.userId !== userId && p.socketId !== socket.id
            );
          }

          // Check if there are any active participants left
          const activeParticipantsCount = activeMeets[roomId] ? activeMeets[roomId].length : 0;
          const activeDbParticipants = meet.participants.filter(p => !p.leftAt);

          await meet.save();

          if (activeParticipantsCount === 0 || activeDbParticipants.length === 0) {
            console.log(`Last participant left explicitly. Scheduling grace period for Meet ${roomId}`);
            scheduleMeetCompletionGracePeriod(roomId, io);
          }
        }
      }

      // Emit user-left-meet to other members in the room
      socket.to(roomId).emit("user-left-meet", { userId });
      socket.leave(roomId);
      console.log(`Socket ${socket.id} left video meet room: ${roomId}`);

      delete socket.meetRoomId;
      delete socket.meetUserId;
    } catch (error) {
      console.error("Error leaving video meeting room:", error);
    }
  });

  // Toggle Audio
  socket.on("toggle-audio", ({ roomId, userId, isMuted }) => {
    if (roomId && userId) {
      socket.to(roomId).emit("toggle-audio", { userId, isMuted });
    }
  });

  // Toggle Video
  socket.on("toggle-video", ({ roomId, userId, isVideoOff }) => {
    if (roomId && userId) {
      socket.to(roomId).emit("toggle-video", { userId, isVideoOff });
    }
  });

  // Handle sudden socket disconnection
  socket.on("disconnect", async () => {
    try {
      const roomId = socket.meetRoomId;
      const userId = socket.meetUserId;
      if (!roomId || !userId) return;

      console.log(`Socket ${socket.id} disconnected unexpectedly, executing leave logic for meet: ${roomId}`);

      const meet = await Meet.findOne({ roomId });
      if (meet) {
        const participant = meet.participants.find(
          (p) => p.userId.toString() === userId.toString() && !p.leftAt
        );
        
        if (participant) {
          participant.leftAt = new Date();

          // Clean up socket mapping in activeMeets list
          if (activeMeets[roomId]) {
            activeMeets[roomId] = activeMeets[roomId].filter(
              (p) => p.userId !== userId && p.socketId !== socket.id
            );
          }

          // Check if there are any active participants left
          const activeParticipantsCount = activeMeets[roomId] ? activeMeets[roomId].length : 0;
          const activeDbParticipants = meet.participants.filter(p => !p.leftAt);

          await meet.save();

          if (activeParticipantsCount === 0 || activeDbParticipants.length === 0) {
            console.log(`Last participant disconnected. Scheduling grace period for Meet ${roomId}`);
            scheduleMeetCompletionGracePeriod(roomId, io);
          }
        }
      }

      // Emit user-left-meet to other members in the room
      socket.to(roomId).emit("user-left-meet", { userId });
    } catch (error) {
      console.error("Error handling socket disconnect for video meeting:", error);
    }
  });
};
