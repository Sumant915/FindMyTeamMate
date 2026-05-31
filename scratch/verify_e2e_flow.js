const mongoose = require("mongoose");
require("dotenv").config();

// Connect DB
const { connectDB } = require("../config/mongoConnection");

// Models
const User = require("../models/user.model");
const Team = require("../models/team.model");
const JoinRequest = require("../models/JoinRequest");
const Notification = require("../models/Notification");
const Message = require("../models/message.model");

// Controllers
const { sendJoinRequest, acceptRequest } = require("../controllers/joinRequest.controller");

async function runTest() {
  console.log("Connecting to MongoDB...");
  await connectDB();
  console.log("Connected.");

  // Cleanup existing test users
  await User.deleteMany({ email: /tester_e2e_/ });

  // 1. Create Leader & Applicant
  const leader = await User.create({
    name: "Leader Tester",
    email: `tester_e2e_leader_${Date.now()}@test.com`,
    password: "Password@123",
    skills: ["React"],
    tier: "ProBuilder",
    scores: { total: 500, github: 200, leetcode: 150, cf: 150, projects: 0 }
  });

  const applicant = await User.create({
    name: "Applicant Tester",
    email: `tester_e2e_applicant_${Date.now()}@test.com`,
    password: "Password@123",
    skills: ["Node.js"],
    tier: "Builder",
    scores: { total: 400, github: 100, leetcode: 150, cf: 150, projects: 0 }
  });

  console.log(`Leader ID: ${leader._id}`);
  console.log(`Applicant ID: ${applicant._id}`);

  // 2. Create Team
  const team = await Team.create({
    teamName: "E2E Test Team",
    description: "Testing acceptRequest backend endpoint",
    leader: leader._id,
    members: [
      { userId: leader._id, role: "Leader", commitmentSigned: true }
    ],
    openSlots: [
      {
        role: "Backend Dev",
        minScore: 0,
        requiredSkills: ["Node.js"],
        filled: false,
        filledBy: null,
        pendingRequestsCount: 0
      }
    ],
    maxMembers: 5
  });

  console.log(`Team ID: ${team._id}`);

  // 3. Send Join Request
  console.log("Sending join request...");
  const request = await JoinRequest.create({
    team: team._id,
    sender: applicant._id,
    leader: leader._id,
    appliedRole: "Backend Dev",
    message: "I am ready!",
    status: "pending"
  });

  console.log(`Request ID: ${request._id}`);

  // 4. Accept Request
  console.log("Accepting request...");
  let mockReq = {
    params: { id: request._id.toString() },
    user: leader,
    app: {
      get: () => null // mocks io
    }
  };

  let mockRes = {
    status: function(code) {
      this.statusCode = code;
      return this;
    },
    json: function(data) {
      this.data = data;
      return this;
    }
  };

  try {
    await acceptRequest(mockReq, mockRes, (err) => {
      if (err) throw err;
    });
    // Sleep to allow asyncHandler promise to resolve database actions
    await new Promise((resolve) => setTimeout(resolve, 2000));
    console.log("STATUS CODE:", mockRes.statusCode);
    console.log("RESPONSE DATA:", mockRes.data);
  } catch (err) {
    console.error("EXCEPTIONAL ERROR THROWN DURING ACCEPT:");
    console.error(err.stack || err);
  }

  // Cleanup
  console.log("Cleaning up...");
  await User.deleteMany({ _id: { $in: [leader._id, applicant._id] } });
  await Team.deleteOne({ _id: team._id });
  await JoinRequest.deleteOne({ _id: request._id });
  await mongoose.disconnect();
  console.log("Done.");
}

runTest().catch(async (err) => {
  console.error("Fatal Test Failure:", err);
  await mongoose.disconnect();
});
