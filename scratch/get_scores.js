const mongoose = require("mongoose");
require("dotenv").config();
const User = require("../models/user.model");

const run = async () => {
  try {
    const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/FIND_MY_TEAM";
    await mongoose.connect(mongoUri);
    
    // Find all matching users
    const currentUsers = await User.find({ name: /ashu/i });
    const kabirUsers = await User.find({ name: /Kabir Bose/i });
    const priyaUsers = await User.find({ name: /Priya Patel/i });

    console.log("=== DATABASE VALUES ===");
    
    console.log("\n--- Current Logged In User Matches ---");
    currentUsers.forEach(u => {
      console.log(`Name: ${u.name}, Email: ${u.email}`);
      console.log(JSON.stringify(u.scores, null, 2));
    });

    console.log("\n--- Kabir Bose Matches ---");
    kabirUsers.forEach(u => {
      console.log(`Name: ${u.name}, Email: ${u.email}`);
      console.log(JSON.stringify(u.scores, null, 2));
    });

    console.log("\n--- Priya Patel Matches ---");
    priyaUsers.forEach(u => {
      console.log(`Name: ${u.name}, Email: ${u.email}`);
      console.log(JSON.stringify(u.scores, null, 2));
    });

  } catch (err) {
    console.error(err);
  } finally {
    await mongoose.disconnect();
  }
};

run();
