const mongoose = require("mongoose");
require("dotenv").config();
const Meet = require("../models/Meet");

const checkMeets = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/provenstack";
    await mongoose.connect(mongoUri);
    console.log("Connected to MongoDB successfully");
    const meets = await Meet.find({}).sort({ createdAt: -1 });
    console.log(`Total meetings found: ${meets.length}`);
    meets.forEach(m => {
      console.log(`Title: ${m.title}`);
      console.log(`  RoomId: ${m.roomId}`);
      console.log(`  Status: ${m.status}`);
      console.log(`  StartedAt: ${m.startedAt}`);
      console.log(`  EndedAt: ${m.endedAt}`);
      console.log(`  Participants count: ${m.participants.length}`);
      console.log(`  Participants list:`, m.participants);
      console.log(`-----------------------------------------------`);
    });
  } catch (err) {
    console.error("Database connection or query failed:", err);
  } finally {
    await mongoose.disconnect();
  }
};

checkMeets();
