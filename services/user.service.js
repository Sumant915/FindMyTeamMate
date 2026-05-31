const userModel = require("../models/user.model");
const ApiError = require("../utils/apiError");

let getCurrentUserService = async (userId) => {
  let user = await userModel.findById(userId).select("-password -refreshToken");

  return user;
};

let updateProfileService = async (userId, data) => {
  let { bio, skills, role, availability, profilePic } = data;

  // Find and update user
  let updatedUser = await userModel
    .findByIdAndUpdate(
      userId,
      {
        bio,
        skills,
        role,
        availability,
        profilePic,
      },
      {
        new: true,
      },
    )
    .select("-password -refreshToken");

  if (!updatedUser) {
    throw new ApiError(404, "User not found");
  }

  return updatedUser;
};

let getAllUsersService = async () => {
  let users = await userModel.find().select("-password -refreshToken");

  return users;
};

let getSingleUserService = async (userId) => {
  const mongoose = require("mongoose");
  const ScoreModel = require("../models/score.model");
  let user;

  if (mongoose.Types.ObjectId.isValid(userId)) {
    user = await userModel.findById(userId).select("-password -refreshToken");
  }

  if (!user) {
    // Try to search by name slug (replacing underscore with space)
    const normalizedName = String(userId).replace(/_/g, " ");
    user = await userModel.findOne({
      $or: [
        { name: { $regex: new RegExp("^" + normalizedName + "$", "i") } },
        { email: String(userId).toLowerCase() }
      ]
    }).select("-password -refreshToken");
  }

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  // Convert to plain JS object so we can safely attach fields
  const userObj = user.toObject();

  // Retrieve platform Score document for this user
  const scoreDoc = await ScoreModel.findOne({ userId: user._id });
  if (scoreDoc) {
    userObj.score = scoreDoc.toObject();
  } else {
    // Return direct mapping to the User's actual database schema scores
    userObj.score = {
      totalScore: user.scores?.total || 0,
      githubData: { repos: 0, commits: 0, stars: 0, prs: 0 },
      leetcodeData: { solved: 0, hardSolved: 0, rating: 0 },
      cfData: { rating: user.scores?.cf || 0, rank: "" },
      deployedProjects: [],
      roleScores: {
        frontend: user.scores?.frontend || 0,
        backend: user.scores?.backend || 0,
        fullstack: user.scores?.fullstack || 0,
        dsa: user.scores?.dsa || 0,
        ai: user.scores?.ai || 0,
        design: user.scores?.design || 0,
      }
    };
  }

  return userObj;
};

let exploreUsersService = async (query) => {
  let filter = {};

  // Filter by skill (case-insensitive)
  if (query.skill) {
    filter.skills = {
      $regex: query.skill,
      $options: "i",
    };
  }

  // Filter by role (case-insensitive)
  if (query.role) {
    filter.role = {
      $regex: query.role,
      $options: "i",
    };
  }

  // Filter by availability (case-insensitive)
  if (query.availability) {
    filter.availability = {
      $regex: query.availability,
      $options: "i",
    };
  }

  let users = await userModel.find(filter);

  return users;
};

module.exports = {
  getCurrentUserService,
  updateProfileService,
  getAllUsersService,
  getSingleUserService,
  exploreUsersService,
};
