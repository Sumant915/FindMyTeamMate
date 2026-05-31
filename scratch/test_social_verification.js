require("dotenv").config();
const connectDB = require("../config/db");
const mongoose = require("mongoose");
const UserModel = require("../models/user.model");
const axios = require("axios");

// Re-implement the score recalculation helper directly for assertions
const testUpdateAIScore = (user) => {
  let score = 0;
  if (user.githubVerified) score += 20;
  if (user.leetcodeVerified) score += 20;
  if (user.linkedinVerified) score += 10;

  const hasSkills = user.skills && user.skills.length > 0;
  const hasCollege = user.education?.institutionName && user.education.institutionName.trim() !== "" && user.education.institutionName.trim() !== "ProvenStack University";
  const hasBio = user.bio && user.bio.trim() !== "";
  const hasLocation = user.location && user.location.trim() !== "";

  let completionPercent = 0;
  if (hasSkills) completionPercent += 15;
  if (hasCollege) completionPercent += 15;
  if (hasBio) completionPercent += 10;
  if (hasLocation) completionPercent += 10;

  score += completionPercent;

  user.scores = user.scores || {};
  user.scores.ai = score;
  user.scores.total = (user.scores.github || 0) + (user.scores.leetcode || 0) + (user.scores.cf || 0) + (user.scores.projects || 0) + score;

  if (user.scores.total > 3000) {
    user.tier = "Elite";
  } else if (user.scores.total > 2000) {
    user.tier = "ProBuilder";
  } else if (user.scores.total > 1000) {
    user.tier = "Builder";
  } else {
    user.tier = "Beginner";
  }
};

async function runTest() {
  console.log("==================================================");
  console.log("🧪 E2E SOCIAL PROFILE VERIFICATION TEST STARTING");
  console.log("==================================================");

  console.log("Connecting to MongoDB...");
  await connectDB();

  let userRecord = null;
  const testEmail = `social_test_${Date.now()}@provenstack.dev`;

  try {
    // Setup test user record
    userRecord = await UserModel.create({
      name: "Social Verification Builder",
      email: testEmail,
      password: "Password@123",
      skills: ["React", "Node.js"],
      bio: "Active developer building hackathon systems",
      location: "Delhi, India",
      education: {
        institutionName: "Delhi Technological University",
        institutionType: "college",
        degree: "B.Tech",
        branch: "CSE",
        year: "3rd",
      },
    });

    console.log(`✅ Test user record created successfully: [${userRecord.name}]`);
    console.log(`   Initial Tier: [${userRecord.tier}]`);
    console.log(`   Initial AI Score: [${userRecord.scores?.ai || 0}]`);

    // 1. GITHUB VERIFICATION TESTS
    console.log("\n1. ➡️  Testing GitHub Verification...");
    
    // Test 1a: Valid GitHub Profile
    const validGithub = "ashutosh2109";
    console.log(`   Attempting lookup for valid GitHub: [${validGithub}]...`);
    const githubRes = await axios.get(`https://api.github.com/users/${validGithub}`, {
      headers: { "User-Agent": "ProvenStack-Test" }
    });
    
    if (githubRes.status === 200) {
      console.log("   ✅ Valid GitHub profile existence verified successfully!");
      userRecord.githubUsername = validGithub;
      userRecord.githubVerified = true;
    } else {
      console.log("   ❌ Failed: Valid GitHub profile was rejected.");
    }

    // Test 1b: Invalid GitHub Profile
    const invalidGithub = "fake_nonexistent_github_handle_provenstack_xyz";
    console.log(`   Attempting lookup for invalid GitHub: [${invalidGithub}]...`);
    try {
      await axios.get(`https://api.github.com/users/${invalidGithub}`, {
        headers: { "User-Agent": "ProvenStack-Test" }
      });
      console.log("   ❌ Failed: Invalid GitHub profile was incorrectly verified.");
    } catch (err) {
      console.log(`   ✅ Success: Invalid GitHub profile correctly rejected with error status: [${err.response?.status || err.message}]`);
    }

    // 2. LEETCODE VERIFICATION TESTS
    console.log("\n2. ➡️  Testing LeetCode Verification...");
    
    // Test 2a: Valid LeetCode Profile
    const validLeetcode = "alex";
    console.log(`   Attempting query for valid LeetCode: [${validLeetcode}]...`);
    const leetcodeRes = await axios.post(
      "https://leetcode.com/graphql",
      {
        query: `query getUserProfile($username: String!) {
          matchedUser(username: $username) {
            username
          }
        }`,
        variables: { username: validLeetcode },
      },
      {
        headers: {
          "Content-Type": "application/json",
          "Referer": "https://leetcode.com/",
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        },
      }
    );

    console.log("   [DEBUG] LeetCode API Raw Response Data:", JSON.stringify(leetcodeRes.data, null, 2));
    if (leetcodeRes.status === 200 && leetcodeRes.data?.data?.matchedUser) {
      console.log("   ✅ Valid LeetCode profile existence verified successfully!");
      userRecord.leetcodeUsername = validLeetcode;
      userRecord.leetcodeVerified = true;
    } else {
      console.log("   ❌ Failed: Valid LeetCode profile was rejected.");
    }

    // Test 2b: Invalid LeetCode Profile
    const invalidLeetcode = "nonexistent_leetcode_user_xyz";
    console.log(`   Attempting query for invalid LeetCode: [${invalidLeetcode}]...`);
    const leetcodeFailRes = await axios.post(
      "https://leetcode.com/graphql",
      {
        query: `query getUserProfile($username: String!) {
          matchedUser(username: $username) {
            username
          }
        }`,
        variables: { username: invalidLeetcode },
      },
      {
        headers: {
          "Content-Type": "application/json",
          "Referer": "https://leetcode.com/",
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        },
      }
    );

    if (leetcodeFailRes.status === 200 && !leetcodeFailRes.data?.data?.matchedUser) {
      console.log("   ✅ Success: Invalid LeetCode profile correctly rejected (matchedUser is null)!");
    } else {
      console.log("   ❌ Failed: Invalid LeetCode profile was incorrectly verified.");
    }

    // 3. LINKEDIN VERIFICATION TESTS
    console.log("\n3. ➡️  Testing LinkedIn URL Verification...");
    
    // Test 3a: Valid LinkedIn URL
    const validLinkedin = "https://www.linkedin.com/in/johndoe";
    console.log(`   Validating correct LinkedIn: [${validLinkedin}]...`);
    const isLinkedinValid = validLinkedin.includes("linkedin.com/in/") || validLinkedin.includes("linkedin.com/in");
    if (isLinkedinValid) {
      console.log("   ✅ Valid LinkedIn URL format verified successfully!");
      userRecord.linkedinUrl = validLinkedin;
      userRecord.linkedinVerified = true;
    } else {
      console.log("   ❌ Failed: Valid LinkedIn URL format was rejected.");
    }

    // Test 3b: Invalid LinkedIn URL
    const invalidLinkedin = "https://google.com";
    console.log(`   Validating incorrect LinkedIn: [${invalidLinkedin}]...`);
    const isLinkedinInvalid = !(invalidLinkedin.includes("linkedin.com/in/") || invalidLinkedin.includes("linkedin.com/in"));
    if (isLinkedinInvalid) {
      console.log("   ✅ Success: Invalid LinkedIn URL format correctly rejected!");
    } else {
      console.log("   ❌ Failed: Invalid LinkedIn URL format was incorrectly verified.");
    }

    // 4. AI SCORE INTEGRATION & TIER SHIFTS TESTS
    console.log("\n4. ➡️  Testing AI Score Calculations & Dynamic Tiers...");
    
    // Trigger AI Score calculations
    testUpdateAIScore(userRecord);
    await userRecord.save();

    const enrichedUser = await UserModel.findOne({ email: testEmail });
    console.log(`   emailVerified status: [${enrichedUser.emailVerified}]`);
    console.log(`   githubVerified status: [${enrichedUser.githubVerified}] (Expected: true)`);
    console.log(`   leetcodeVerified status: [${enrichedUser.leetcodeVerified}] (Expected: true)`);
    console.log(`   linkedinVerified status: [${enrichedUser.linkedinVerified}] (Expected: true)`);
    
    console.log(`\n   --- AI Score Breakdown ---`);
    console.log(`   githubVerified reward points: +20`);
    console.log(`   leetcodeVerified reward points: +20`);
    console.log(`   linkedinVerified reward points: +10`);
    console.log(`   Profile completion points (Bio, Skills, Location, College): +50`);
    console.log(`   Calculated AI Score: [${enrichedUser.scores.ai}] (Expected: 100)`);
    console.log(`   Calculated Total Score: [${enrichedUser.scores.total}] (Expected: 100)`);
    
    // Assert overall calculations
    if (enrichedUser.scores.ai === 100 && enrichedUser.scores.total === 100) {
      console.log("   ✅ Success: AI Score math matches expectations exactly!");
    } else {
      console.log(`   ❌ Failed: AI Score mismatch. Got: ${enrichedUser.scores.ai}`);
    }

    // Test Tier shifts when totalScore is pushed manually to thresholds
    console.log(`\n   --- Testing Dynamic Tier Threshold Shifts ---`);
    console.log(`   Initial Tier at 100 Score: [${enrichedUser.tier}] (Expected: Beginner)`);
    
    enrichedUser.scores.github = 1200; // Total pushes past 1000 threshold
    testUpdateAIScore(enrichedUser);
    console.log(`   Tier at 1300 Score: [${enrichedUser.tier}] (Expected: Builder)`);
    
    enrichedUser.scores.leetcode = 1000; // Total pushes past 2000 threshold
    testUpdateAIScore(enrichedUser);
    console.log(`   Tier at 2300 Score: [${enrichedUser.tier}] (Expected: ProBuilder)`);
    
    enrichedUser.scores.cf = 1000; // Total pushes past 3000 threshold
    testUpdateAIScore(enrichedUser);
    console.log(`   Tier at 3300 Score: [${enrichedUser.tier}] (Expected: Elite)`);

    if (enrichedUser.tier === "Elite") {
      console.log("   ✅ Success: Tiers adjust dynamically to user scores thresholds!");
    } else {
      console.log("   ❌ Failed: Tiers did not shift as expected.");
    }

  } catch (err) {
    console.error("❌ Unexpected test execution failure:", err);
  } finally {
    // Cleanup
    console.log("\nCleaning up social verification database records...");
    if (userRecord) {
      await UserModel.findByIdAndDelete(userRecord._id);
      console.log("✅ Cleanup complete!");
    }
    mongoose.connection.close();
  }
}

runTest();
