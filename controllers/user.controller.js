const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/apiError");
const ApiResponse = require("../utils/apiResponse");
const User = require("../models/user.model");
const axios = require("axios");
const {
  getCurrentUserService,
  updateProfileService,
  getAllUsersService,
  getSingleUserService,
  exploreUsersService,
} = require("../services/user.service");

let getCurrentUserController = asyncHandler(async (req, res) => {
  let user = await getCurrentUserService(req.user._id);

  return res.status(200).json({
    success: true,
    user,
  });
});

let updateProfileController = asyncHandler(async (req, res) => {
  let updatedUser = await updateProfileService(req.user._id, req.body);

  return res.status(200).json({
    success: true,
    message: "Profile updated successfully",
    user: updatedUser,
  });
});

let getAllUsersController = asyncHandler(async (req, res) => {
  let users = await getAllUsersService();

  return res.status(200).json({
    success: true,
    totalUsers: users.length,
    users,
  });
});

let getSingleUserController = asyncHandler(async (req, res) => {
  let user = await getSingleUserService(req.params.id);

  return res.status(200).json({
    success: true,
    user: user,
  });
});

let exploreUsersController = asyncHandler(async (req, res) => {
  let users = await exploreUsersService(req.query);

  return res.status(200).json({
    success: true,
    totalUsers: users.length,
    users,
  });
});

// GET USER REPUTATION & BADGES
const getUserReputationController = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const user = await User.findById(id);

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const score = user.reputationScore !== undefined ? user.reputationScore : 100;
  const dropouts = user.totalDropouts || 0;
  const teamsJoined = user.totalTeamsJoined || 0;

  // Determine badges dynamically
  const badges = [];
  if (score >= 180) {
    badges.push({ name: "Elite Hacker", color: "#FFD700", description: "Maintained a flawless top-tier reputation score above 180" });
  }
  if (score >= 150) {
    badges.push({ name: "Collaborator Pro", color: "#C0C0C0", description: "Demonstrated excellent collaboration and consistent team participation" });
  }
  if (score >= 120) {
    badges.push({ name: "Active Team Player", color: "#CD7F32", description: "Consistently joined teams and supported teammates" });
  }
  if (score >= 80 && score < 120) {
    badges.push({ name: "Reliable Member", color: "#4CAF50", description: "Maintained a stable and reliable reputation score" });
  }
  if (score < 80) {
    badges.push({ name: "Needs Improvement", color: "#FF9800", description: "Reputation score has dropped due to team leaves or rejections" });
  }
  if (dropouts >= 2) {
    badges.push({ name: "Frequent Dropout", color: "#F44336", description: "Dropped out of multiple teams close to hackathon deadlines" });
  }

  // Determine standing level
  let standing = "Standard";
  if (user.isBlacklisted) standing = "Blacklisted";
  else if (score >= 160) standing = "Excellent standing";
  else if (score >= 120) standing = "Good standing";
  else if (score >= 80) standing = "Standard standing";
  else if (score < 80) standing = "At risk of blacklist";

  const reputationData = {
    userId: user._id,
    userName: user.name,
    reputationScore: score,
    tier: user.tier,
    standing,
    totalTeamsJoined: teamsJoined,
    totalDropouts: dropouts,
    isBlacklisted: user.isBlacklisted,
    blacklistedReason: user.blacklistedReason || "",
    badges,
  };

  return res.status(200).json(new ApiResponse("User reputation statistics fetched successfully", reputationData));
});

const updateAIScore = async (user) => {
  let score = 0;

  // 1. Social Profile Verification points (up to 50 pts)
  if (user.githubVerified) score += 20;
  if (user.leetcodeVerified) score += 20;
  if (user.linkedinVerified) score += 10;

  // 2. Profile Completion points (up to 50 pts)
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

  // Update total score
  user.scores.total = (user.scores.github || 0) + (user.scores.leetcode || 0) + (user.scores.cf || 0) + (user.scores.projects || 0) + score;

  // Update tier dynamically
  if (user.scores.total > 3000) {
    user.tier = "Elite";
  } else if (user.scores.total > 2000) {
    user.tier = "ProBuilder";
  } else if (user.scores.total > 1000) {
    user.tier = "Builder";
  } else {
    user.tier = "Beginner";
  }

  await user.save();
};

const verifyGithubController = asyncHandler(async (req, res) => {
  const { githubUsername } = req.body;
  if (!githubUsername || !githubUsername.trim()) {
    throw new ApiError(400, "GitHub Username is required");
  }

  try {
    // Lookup GitHub profile (User-Agent header is required by GitHub API)
    const githubRes = await axios.get(`https://api.github.com/users/${githubUsername.trim()}`, {
      headers: {
        "User-Agent": "ProvenStack-Hackathon-App",
      },
    });

    if (githubRes.status === 200) {
      const user = await User.findById(req.user._id);
      if (!user) {
        throw new ApiError(404, "User not found");
      }

      user.githubUsername = githubUsername.trim();
      user.githubVerified = true;
      await updateAIScore(user);

      return res.status(200).json(new ApiResponse("GitHub profile connected and verified successfully", { user }));
    } else {
      throw new Error();
    }
  } catch (error) {
    throw new ApiError(400, "Invalid GitHub Username");
  }
});

const verifyLeetcodeController = asyncHandler(async (req, res) => {
  const { leetcodeUsername } = req.body;
  if (!leetcodeUsername || !leetcodeUsername.trim()) {
    throw new ApiError(400, "LeetCode Username is required");
  }

  try {
    // LeetCode GraphQL profile query check
    const leetcodeRes = await axios.post(
      "https://leetcode.com/graphql",
      {
        query: `query getUserProfile($username: String!) {
          matchedUser(username: $username) {
            username
          }
        }`,
        variables: { username: leetcodeUsername.trim() },
      },
      {
        headers: {
          "Content-Type": "application/json",
          "Referer": "https://leetcode.com/",
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        },
      }
    );

    if (leetcodeRes.status === 200 && leetcodeRes.data?.data?.matchedUser) {
      const user = await User.findById(req.user._id);
      if (!user) {
        throw new ApiError(404, "User not found");
      }

      user.leetcodeUsername = leetcodeUsername.trim();
      user.leetcodeVerified = true;
      await updateAIScore(user);

      return res.status(200).json(new ApiResponse("LeetCode profile connected and verified successfully", { user }));
    } else {
      throw new Error();
    }
  } catch (error) {
    throw new ApiError(400, "Invalid LeetCode Username");
  }
});

const verifyLinkedinController = asyncHandler(async (req, res) => {
  const { linkedinUrl } = req.body;
  if (!linkedinUrl || !linkedinUrl.trim()) {
    throw new ApiError(400, "LinkedIn Profile URL is required");
  }

  // Enforce pattern and check format
  const isValid = linkedinUrl.includes("linkedin.com/in/") || linkedinUrl.includes("linkedin.com/in");
  if (!isValid) {
    throw new ApiError(400, "Invalid LinkedIn Profile URL");
  }

  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  user.linkedinUrl = linkedinUrl.trim();
  user.linkedinVerified = true;
  await updateAIScore(user);

  return res.status(200).json(new ApiResponse("LinkedIn profile connected and verified successfully", { user }));
});

const disconnectGithubController = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) throw new ApiError(404, "User not found");

  user.githubUsername = "";
  user.githubVerified = false;
  await updateAIScore(user);

  return res.status(200).json(new ApiResponse("GitHub profile disconnected successfully", { user }));
});

const disconnectLeetcodeController = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) throw new ApiError(404, "User not found");

  user.leetcodeUsername = "";
  user.leetcodeVerified = false;
  await updateAIScore(user);

  return res.status(200).json(new ApiResponse("LeetCode profile disconnected successfully", { user }));
});

const disconnectLinkedinController = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) throw new ApiError(404, "User not found");

  user.linkedinUrl = "";
  user.linkedinVerified = false;
  await updateAIScore(user);

  return res.status(200).json(new ApiResponse("LinkedIn profile disconnected successfully", { user }));
});

module.exports = {
  getCurrentUserController,
  updateProfileController,
  getAllUsersController,
  getSingleUserController,
  exploreUsersController,
  getUserReputationController,
  verifyGithubController,
  verifyLeetcodeController,
  verifyLinkedinController,
  disconnectGithubController,
  disconnectLeetcodeController,
  disconnectLinkedinController,
};
