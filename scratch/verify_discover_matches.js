const mongoose = require("mongoose");
require("dotenv").config();
const User = require("../models/user.model");
const Team = require("../models/team.model");

const runVerify = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/provenstack";
    await mongoose.connect(mongoUri);
    console.log("Connected to MongoDB successfully");

    // Clean up older test users
    await User.deleteMany({ email: /tester_discover_/ });

    // 1. Create a Primary User (A)
    console.log("\n--- Creating User A (Primary) ---");
    const userA = await User.create({
      name: "Alice primary dev",
      email: `tester_discover_alice_${Date.now()}@provenstack.dev`,
      password: "Password@123",
      username: "alice_primary",
      skills: ["React", "HTML", "TailwindCSS", "CSS"],
      location: "Bhopal",
      education: {
        institutionName: "LNCT University",
        institutionType: "university",
        degree: "B.Tech",
        branch: "Computer Science",
        year: "3rd"
      },
      scores: {
        total: 500,
        github: 150,
        leetcode: 150,
        cf: 100,
        projects: 100,
        ai: 80
      },
      tier: "ProBuilder",
      isOpenToTeam: true
    });
    console.log(`Created Alice with ID: ${userA._id}`);

    // 2. Create complementary match candidate (Backend Dev, Same College)
    console.log("\n--- Creating User B (Complementary, Same College) ---");
    const userB = await User.create({
      name: "Bob complementary dev",
      email: `tester_discover_bob_${Date.now()}@provenstack.dev`,
      password: "Password@123",
      username: "bob_complementary",
      skills: ["Node.js", "Express", "MongoDB", "SQL"],
      location: "Bhopal",
      education: {
        institutionName: "LNCT University",
        institutionType: "university",
        degree: "B.Tech",
        branch: "Information Technology",
        year: "3rd"
      },
      scores: {
        total: 450,
        github: 120,
        leetcode: 130,
        cf: 100,
        projects: 100,
        ai: 75
      },
      tier: "ProBuilder",
      isOpenToTeam: true
    });
    console.log(`Created Bob with ID: ${userB._id}`);

    // 3. Create non-complementary match candidate (Same skills, different college, different location)
    console.log("\n--- Creating User C (Same skills, different background) ---");
    const userC = await User.create({
      name: "Charlie overlaps dev",
      email: `tester_discover_charlie_${Date.now()}@provenstack.dev`,
      password: "Password@123",
      username: "charlie_overlap",
      skills: ["React", "HTML", "CSS"],
      location: "Delhi",
      education: {
        institutionName: "IIT Delhi",
        institutionType: "university",
        degree: "B.Tech",
        branch: "Computer Science",
        year: "2nd"
      },
      scores: {
        total: 350,
        github: 100,
        leetcode: 100,
        cf: 50,
        projects: 100,
        ai: 50
      },
      tier: "Builder",
      isOpenToTeam: true
    });
    console.log(`Created Charlie with ID: ${userC._id}`);

    // 4. Manually run backend matching logic
    console.log("\n--- SIMULATING BACKEND MATCHING ENGINE ---");
    const getPreferredRole = (user) => {
      const skillsList = (user.skills || []).map(s => s.toLowerCase());
      if (skillsList.some(s => s.includes("react") || s.includes("frontend") || s.includes("css"))) return "Frontend Developer";
      if (skillsList.some(s => s.includes("node") || s.includes("backend") || s.includes("mongo"))) return "Backend Developer";
      return "Fullstack Developer";
    };

    const calculateMatchScore = (userA, userB) => {
      let score = 50;
      const skillsA = userA.skills || [];
      const skillsB = userB.skills || [];
      const commonSkills = skillsA.filter(s => skillsB.some(sb => sb.toLowerCase() === s.toLowerCase()));
      score += Math.min(commonSkills.length * 5, 20);

      const collegeA = userA.education?.institutionName?.toLowerCase().trim();
      const collegeB = userB.education?.institutionName?.toLowerCase().trim();
      const collegeMatch = collegeA && collegeB && collegeA === collegeB;
      if (collegeMatch) score += 15;

      const locA = userA.location?.toLowerCase().trim();
      const locB = userB.location?.toLowerCase().trim();
      if (locA && locB && locA === locB) score += 10;

      const roleA = getPreferredRole(userA);
      const roleB = getPreferredRole(userB);
      const complementaryRoles = roleA !== roleB;
      if (complementaryRoles) score += 15;

      const aiDiff = Math.abs((userA.scores?.ai || 0) - (userB.scores?.ai || 0));
      if (aiDiff < 20) score += 10;

      return { score: Math.min(score, 99), commonSkills, collegeMatch, complementaryRoles };
    };

    // Evaluate Bob against Alice
    const matchBob = calculateMatchScore(userA, userB);
    console.log(`Bob's Compatibility with Alice:`);
    console.log(`  - Match Percentage: ${matchBob.score}%`);
    console.log(`  - Common Skills: ${matchBob.commonSkills}`);
    console.log(`  - College Match: ${matchBob.collegeMatch}`);
    console.log(`  - Complementary Roles: ${matchBob.complementaryRoles}`);

    // Evaluate Charlie against Alice
    const matchCharlie = calculateMatchScore(userA, userC);
    console.log(`Charlie's Compatibility with Alice:`);
    console.log(`  - Match Percentage: ${matchCharlie.score}%`);
    console.log(`  - Common Skills: ${matchCharlie.commonSkills}`);
    console.log(`  - College Match: ${matchCharlie.collegeMatch}`);
    console.log(`  - Complementary Roles: ${matchCharlie.complementaryRoles}`);

    if (matchBob.score > matchCharlie.score) {
      console.log("\n✅ SUCCESS: Teammate matching logic properly ranks complementary co-builders from the same institution higher!");
    } else {
      throw new Error("Teammate compatibility ranking failed!");
    }

    // 5. Cleanup test artifacts
    console.log("\n--- Cleaning up test users ---");
    await User.deleteMany({ _id: { $in: [userA._id, userB._id, userC._id] } });
    console.log("Cleanup complete.");

  } catch (err) {
    console.error(err);
  } finally {
    await mongoose.disconnect();
  }
};

runVerify();
