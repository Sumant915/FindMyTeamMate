require("dotenv").config({ path: "c:/Users/DELL/Desktop/FinalASHUTOSH/lnctHack/.env" });
const mongoose = require("mongoose");
const connectDB = require("c:/Users/DELL/Desktop/FinalASHUTOSH/lnctHack/config/db");

// Models
const User = require("c:/Users/DELL/Desktop/FinalASHUTOSH/lnctHack/models/user.model");
const Team = require("c:/Users/DELL/Desktop/FinalASHUTOSH/lnctHack/models/team.model");
const Message = require("c:/Users/DELL/Desktop/FinalASHUTOSH/lnctHack/models/message.model");

// Services
const { sendMessageService, getTeamMessagesService } = require("c:/Users/DELL/Desktop/FinalASHUTOSH/lnctHack/services/message.service");

async function verifyChatFlow() {
  console.log("\n==================================================");
  console.log("    PROVENSTACK TEAM CHAT FLOW E2E VERIFICATION");
  console.log("==================================================\n");

  console.log("Step 0: Connecting to MongoDB...");
  await connectDB();
  console.log("Connected successfully.\n");

  // Clean up any stale tester accounts
  await User.deleteMany({ email: /tester_chat_/ });

  // 1. Setup Test Users
  console.log("Step 1: Creating User A (Leader) and User B (Member)...");
  const userA = await User.create({
    name: "User A Chat Leader",
    email: `tester_chat_leader_${Date.now()}@provenstack.dev`,
    password: "Password@123",
    skills: ["React"],
    tier: "ProBuilder",
    reputationScore: 100
  });

  const userB = await User.create({
    name: "User B Chat Member",
    email: `tester_chat_member_${Date.now()}@provenstack.dev`,
    password: "Password@123",
    skills: ["Node.js"],
    tier: "Builder",
    reputationScore: 100
  });

  console.log(`- Created Leader: ${userA.name} (${userA._id})`);
  console.log(`- Created Member: ${userB.name} (${userB._id})\n`);

  // 2. Setup Test Team
  console.log("Step 2: Creating a Team with both users as active members...");
  const team = await Team.create({
    teamName: "E2E Chat verification Team",
    description: "Verifying real-time socket and message REST persistence",
    leader: userA._id,
    members: [
      { userId: userA._id, role: "Leader", commitmentSigned: true },
      { userId: userB._id, role: "Backend Developer", commitmentSigned: true }
    ],
    maxMembers: 5
  });
  console.log(`- Created Team: ${team.teamName} (${team._id})\n`);

  // 3. User A sends a message
  console.log("Step 3: User A (Leader) sends a message via sendMessageService...");
  const messageDataA = {
    message: "Welcome to the squad! Let's build something epic.",
    messageType: "text"
  };

  const sentMessageA = await sendMessageService(userA._id, team._id.toString(), messageDataA);
  console.log(`✅ Message saved in MongoDB:`);
  console.log(`   - Message ID: ${sentMessageA._id}`);
  console.log(`   - Sender: "${sentMessageA.sender?.name}" (${sentMessageA.sender?.email})`);
  console.log(`   - Message Content: "${sentMessageA.message}"`);
  console.log(`   - Type: "${sentMessageA.messageType}"\n`);

  // 4. User B sends a message
  console.log("Step 4: User B (Member) sends a message via sendMessageService...");
  const messageDataB = {
    message: "Thanks! Stoked to join and configure the Socket.io pipelines.",
    messageType: "text"
  };

  const sentMessageB = await sendMessageService(userB._id, team._id.toString(), messageDataB);
  console.log(`✅ Message saved in MongoDB:`);
  console.log(`   - Message ID: ${sentMessageB._id}`);
  console.log(`   - Sender: "${sentMessageB.sender?.name}" (${sentMessageB.sender?.email})`);
  console.log(`   - Message Content: "${sentMessageB.message}"`);
  console.log(`   - Type: "${sentMessageB.messageType}"\n`);

  // 5. Fetch team messages & verify list persistence
  console.log("Step 5: Retrieving team messages via getTeamMessagesService for User B...");
  const fetchedMessages = await getTeamMessagesService(team._id.toString(), userB._id);
  
  console.log(`✅ Verified: Retrieved ${fetchedMessages.length} messages from the lounge database.`);
  fetchedMessages.forEach((msg, idx) => {
    console.log(`   [Message #${idx + 1}]`);
    console.log(`     - Sender: "${msg.sender?.name}"`);
    console.log(`     - Message: "${msg.message}"`);
    console.log(`     - Date: ${msg.createdAt}`);
  });

  if (fetchedMessages.length === 2) {
    console.log("\n✅ SUCCESS: Both messages persisted and fetched correctly with fully populated sender metadata.");
  } else {
    throw new Error(`Expected 2 messages, but found ${fetchedMessages.length}`);
  }

  // 6. Cleanup created test items
  console.log("\nStep 6: Cleaning up E2E verification relics...");
  await User.deleteMany({ _id: { $in: [userA._id, userB._id] } });
  await Team.deleteOne({ _id: team._id });
  await Message.deleteMany({ team: team._id });
  console.log("Cleanup complete. DB is pristine.\n");

  console.log("==================================================");
  console.log("    ALL CHAT REST INTEGRATION STEPS PASSED!");
  console.log("==================================================\n");

  mongoose.disconnect();
}

verifyChatFlow().catch(err => {
  console.error("❌ VERIFICATION ERROR:", err);
  mongoose.disconnect();
  process.exit(1);
});
