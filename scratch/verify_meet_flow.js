const mongoose = require("mongoose");
require("dotenv").config();
const Meet = require("../models/Meet");
const Team = require("../models/team.model");
const User = require("../models/user.model");

// Mock io to trace emissions
const mockIo = {
  to: (room) => ({
    emit: (event, data) => {
      console.log(`[Socket Broadcast to ${room}] Event: "${event}", Data:`, data);
    }
  })
};

// Mock setTimeout database trigger mimicking socket/chatHandler.js
const meetCompletionTimeouts = {};
const scheduleMeetCompletionGracePeriod = (roomId, io) => {
  if (meetCompletionTimeouts[roomId]) {
    clearTimeout(meetCompletionTimeouts[roomId]);
  }

  meetCompletionTimeouts[roomId] = setTimeout(async () => {
    try {
      const currentMeet = await Meet.findOne({ roomId });
      // In this mock simulation, activeMeets[roomId] count is 0
      const currentActiveCount = 0;

      if (currentMeet && currentMeet.status === "live" && currentActiveCount === 0) {
        currentMeet.status = "completed";
        currentMeet.endedAt = new Date();
        
        currentMeet.participants.forEach(p => {
          if (!p.leftAt) p.leftAt = new Date();
        });

        await currentMeet.save();
        console.log(`[Grace Period Timer Fired] Meet ${roomId} status set to completed.`);
        io.to(roomId).emit("meet-ended", { roomId });
        io.to(currentMeet.teamId.toString()).emit("meet-ended", { roomId });
      }
    } catch (err) {
      console.error(err);
    }
  }, 3000); // use 3 seconds for test speed
};

const runVerify = async () => {
  try {
    const mongoUri = process.env.MONGO_URI || "mongodb://localhost:27017/FIND_MY_TEAM";
    await mongoose.connect(mongoUri);
    console.log("Connected to MongoDB");

    // Clean up old meets
    await Meet.deleteMany({});
    console.log("Cleaned up old meetings.");

    // Create a mock team & leader
    let user = await User.findOne({});
    if (!user) {
      console.log("No user found. Creating test user...");
      user = await User.create({
        name: "Test User",
        email: "test@example.com",
        password: "password123",
        username: "testuser",
        skills: ["React"]
      });
    }
    let team = await Team.findOne({ leader: user._id });
    if (!team) {
      console.log("No team found for leader. Creating one.");
      team = await Team.create({
        teamName: "Test Team",
        description: "Test description",
        leader: user._id,
        members: [{ userId: user._id, role: "Leader", commitmentSigned: true }],
        maxMembers: 5
      });
    }
    const teamId = team._id;

    console.log("\n--- SIMULATING USER A (LEADER) CREATING INSTANT MEETING ---");
    const roomId = "test-room-12345";
    const meet = await Meet.create({
      teamId,
      title: "Instant Meet - Test Team",
      scheduledAt: new Date(),
      duration: 60,
      createdBy: user._id,
      roomId,
      status: "scheduled",
      participants: []
    });
    console.log(`Created meet with status: ${meet.status}, startedAt: ${meet.startedAt}, endedAt: ${meet.endedAt}`);

    console.log("\n--- SIMULATING LEADER STARTING MEETING ---");
    meet.status = "live";
    meet.startedAt = new Date();
    meet.endedAt = null;
    await meet.save();
    console.log(`Started meet status: ${meet.status}, startedAt: ${meet.startedAt}, endedAt: ${meet.endedAt}`);

    // Mock chatHandler.js events
    // 1. Simulating Strict Mode unmount/remount BEFORE join-meet-room
    console.log("\n--- SIMULATING STRICT MODE UNMOUNT BEFORE JOIN (leave-meet-room) ---");
    let foundMeet = await Meet.findOne({ roomId });
    let participant = foundMeet.participants.find(
      (p) => p.userId.toString() === user._id.toString() && !p.leftAt
    );
    if (participant) {
      console.log("FAIL: Participant found when they shouldn't be!");
    } else {
      console.log("SUCCESS: Participant not found before joining. Skip completion logic.");
    }

    // 2. Simulating Join
    console.log("\n--- SIMULATING LEADER JOINING MEETING (join-meet-room) ---");
    foundMeet.participants.push({
      userId: user._id,
      joinedAt: new Date(),
      leftAt: null
    });
    await foundMeet.save();
    console.log(`Leader joined. Participants count: ${foundMeet.participants.length}`);

    // 3. Simulating page refresh (disconnect triggering timeout)
    console.log("\n--- SIMULATING PAGE REFRESH OR CONNECTION FLICKER (disconnect) ---");
    foundMeet = await Meet.findOne({ roomId });
    participant = foundMeet.participants.find(
      (p) => p.userId.toString() === user._id.toString() && !p.leftAt
    );
    if (participant) {
      participant.leftAt = new Date();
      await foundMeet.save();

      console.log("Last participant disconnected. Scheduling 3-second grace period timeout...");
      scheduleMeetCompletionGracePeriod(roomId, mockIo);
    }

    // Check status immediately after disconnect (should still be live!)
    let intermediateMeet = await Meet.findOne({ roomId });
    console.log(`\nImmediate status after disconnect (should still be live): "${intermediateMeet.status}"`);

    // Simulate rejoining within 1.5 seconds (cancelling timeout)
    console.log("\n--- SIMULATING LEADER REJOINING WITHIN 1.5 SECONDS (page loaded/remounted) ---");
    if (meetCompletionTimeouts[roomId]) {
      clearTimeout(meetCompletionTimeouts[roomId]);
      delete meetCompletionTimeouts[roomId];
      console.log("SUCCESS: Cancelled completion timeout as leader rejoined!");
    }

    // Wait 3.5 seconds to see if it remains live
    console.log("Waiting 3.5 seconds to confirm timeout was cancelled and status remains live...");
    await new Promise(resolve => setTimeout(resolve, 3500));
    let postRejoinMeet = await Meet.findOne({ roomId });
    console.log(`Status after 3.5 seconds (should be live): "${postRejoinMeet.status}"`);

    // Now simulate final disconnect (no rejoin)
    console.log("\n--- SIMULATING FINAL DISCONNECT (everyone leaves, no rejoin) ---");
    postRejoinMeet.participants[0].leftAt = new Date();
    await postRejoinMeet.save();
    scheduleMeetCompletionGracePeriod(roomId, mockIo);
    
    console.log("Waiting 3.5 seconds for grace period to expire...");
    await new Promise(resolve => setTimeout(resolve, 3500));

    let finalMeet = await Meet.findOne({ roomId });
    console.log(`\nFinal status after grace period expired (should be completed): "${finalMeet.status}"`);
    console.log(`EndedAt timestamp: ${finalMeet.endedAt}`);

    // Cleanup mock data
    console.log("\n--- CLEANING UP TEST DATA ---");
    await Meet.deleteMany({ roomId });
    await Team.deleteMany({ teamName: "Test Team" });
    await User.deleteMany({ email: "test@example.com" });
    console.log("Cleanup complete.");

  } catch (err) {
    console.error(err);
  } finally {
    await mongoose.disconnect();
  }
};

runVerify();
