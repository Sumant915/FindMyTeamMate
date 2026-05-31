const mongoose = require("mongoose");
require("dotenv").config();
const User = require("../models/user.model");

const listUsers = async () => {
  try {
    const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/FIND_MY_TEAM";
    await mongoose.connect(mongoUri);
    console.log("Connected to MongoDB successfully at " + mongoUri);
    const users = await User.find({});
    console.log(`Total users in database: ${users.length}`);
    users.forEach((u, i) => {
      console.log(`User #${i + 1}:`);
      console.log(`  Name: ${u.name}`);
      console.log(`  Email: ${u.email}`);
      console.log(`  College: ${u.education?.institutionName}`);
      console.log(`  Skills:`, u.skills);
      console.log(`  Scores: total: ${u.scores?.total}, ai: ${u.scores?.ai}, github: ${u.scores?.github}, leetcode: ${u.scores?.leetcode}, cf: ${u.scores?.cf}, projects: ${u.scores?.projects}`);
      console.log(`  Tier: ${u.tier}`);
      console.log(`-----------------------------------------------`);
    });
  } catch (err) {
    console.error(err);
  } finally {
    await mongoose.disconnect();
  }
};

listUsers();
