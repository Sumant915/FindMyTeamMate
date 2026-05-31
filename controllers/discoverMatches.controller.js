const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/apiError");
const ApiResponse = require("../utils/apiResponse");
const User = require("../models/user.model");
const Connection = require("../models/Connection");

// --- HELPER DYNAMIC DERIVATIONS ---
const getPreferredRole = (user) => {
  if (user.preferredRole) return user.preferredRole;
  
  const bioText = (user.bio || "").toLowerCase();
  const skillsList = (user.skills || []).map(s => s.toLowerCase());

  if (skillsList.some(s => s.includes("react") || s.includes("frontend") || s.includes("vue") || s.includes("angular") || s.includes("css") || s.includes("tailwind") || s.includes("ui/ux") || s.includes("design"))) {
    return "Frontend Developer";
  }
  if (skillsList.some(s => s.includes("node") || s.includes("express") || s.includes("django") || s.includes("flask") || s.includes("python") || s.includes("go") || s.includes("java") || s.includes("backend") || s.includes("database") || s.includes("mongodb") || s.includes("sql"))) {
    return "Backend Developer";
  }
  if (skillsList.some(s => s.includes("ml") || s.includes("ai") || s.includes("python") || s.includes("pytorch") || s.includes("tensorflow") || s.includes("data") || s.includes("model"))) {
    return "AI/ML Engineer";
  }
  if (bioText.includes("front") || bioText.includes("ui")) {
    return "Frontend Developer";
  }
  if (bioText.includes("back") || bioText.includes("db") || bioText.includes("api")) {
    return "Backend Developer";
  }
  return "Fullstack Developer";
};

const getInterests = (user) => {
  const skillsList = (user.skills || []).map(s => s.toLowerCase());
  const bioText = (user.bio || "").toLowerCase();
  const interests = [];

  if (skillsList.some(s => s.includes("react") || s.includes("node") || s.includes("web") || s.includes("html"))) {
    interests.push("Web Development");
  }
  if (skillsList.some(s => s.includes("ml") || s.includes("ai") || s.includes("data") || s.includes("python"))) {
    interests.push("Artificial Intelligence");
  }
  if (skillsList.some(s => s.includes("blockchain") || s.includes("solidity") || s.includes("web3") || s.includes("eth"))) {
    interests.push("Web3 & Blockchain");
  }
  if (skillsList.some(s => s.includes("swift") || s.includes("kotlin") || s.includes("flutter") || s.includes("react native") || s.includes("mobile") || s.includes("android") || s.includes("ios"))) {
    interests.push("Mobile App Development");
  }
  if (skillsList.some(s => s.includes("dsa") || s.includes("leetcode") || s.includes("competitive") || s.includes("cf") || s.includes("c++"))) {
    interests.push("Competitive Coding");
  }

  if (interests.length === 0) {
    interests.push("Hackathons", "Software Engineering");
  }
  return interests;
};

const getCommunity = (user) => {
  if (user.community) return user.community;
  if (user.location) return `${user.location} Devs`;
  if (user.education?.institutionName) {
    return `${user.education.institutionName} Club`;
  }
  return "ProvenStack Global Builders";
};

// --- DYNAMIC DATA-DRIVEN MATCH COMPUTATION ---
const calculateMatchScore = (userA, userB) => {
  let score = 30; // base score for discovery
  let commonSkills = [];
  let collegeMatch = false;
  let complementaryRoles = false;

  // 1. Skills overlap (up to 30 pts)
  const skillsA = userA.skills || [];
  const skillsB = userB.skills || [];
  if (skillsA.length > 0 && skillsB.length > 0) {
    commonSkills = skillsA.filter(s => skillsB.some(sb => sb.toLowerCase().trim() === s.toLowerCase().trim()));
    score += Math.min(commonSkills.length * 10, 30);
  }

  // 2. Same College / Institution (up to 20 pts)
  const collegeA = userA.education?.institutionName?.toLowerCase().trim();
  const collegeB = userB.education?.institutionName?.toLowerCase().trim();
  if (collegeA && collegeB && collegeA !== "" && collegeA !== "provenstack university" && collegeA === collegeB) {
    collegeMatch = true;
    score += 20;
  }

  // 3. Same Location / Community (up to 20 pts)
  const locA = userA.location?.toLowerCase().trim();
  const locB = userB.location?.toLowerCase().trim();
  if (locA && locB && locA !== "" && locA === locB) {
    score += 20;
  }

  // 4. Complementary Roles (up to 10 pts)
  const roleA = getPreferredRole(userA);
  const roleB = getPreferredRole(userB);
  complementaryRoles = roleA !== roleB;
  if (complementaryRoles) {
    score += 10;
  }

  // 5. AI Score compatibility (up to 20 pts)
  const aiB = userB.scores?.ai || 0;
  if (aiB > 0) {
    score += 20;
  }

  return {
    score: Math.min(score, 100),
    commonSkills,
    collegeMatch,
    complementaryRoles
  };
};

const generateWhyReasoning = (userA, userB, commonSkills, collegeMatch, complementaryRoles) => {
  const reasons = [];
  const roleB = getPreferredRole(userB);

  if (collegeMatch && userB.education?.institutionName) {
    reasons.push(`Studying at the same institution: ${userB.education.institutionName}`);
  }
  if (complementaryRoles) {
    reasons.push(`Offers complementary ${roleB} skills to form a balanced team`);
  }
  if (commonSkills.length > 0) {
    reasons.push(`Shared expertise in ${commonSkills.slice(0, 2).join(', ')}`);
  }
  if (userB.scores?.ai > 0) {
    reasons.push(`High verified AI credibility score: ${userB.scores.ai}`);
  }
  if (userB.location && userA.location && userA.location.toLowerCase().trim() === userB.location.toLowerCase().trim()) {
    reasons.push(`Co-located in the same region: ${userB.location}`);
  }

  if (reasons.length === 0) {
    reasons.push("Complete profile to unlock AI compatibility reasoning");
  }

  return reasons.slice(0, 4);
};

// --- CONTROLLER EXPORT ---
const discoverMatchesController = asyncHandler(async (req, res) => {
  const currentUser = req.user;
  if (!currentUser) {
    throw new ApiError(401, "Unauthorized");
  }

  // Fetch all users in system (except current user) who are open to matching
  const allCandidates = await User.find({
    _id: { $ne: currentUser._id },
    isOpenToTeam: true,
    isBlacklisted: { $ne: true }
  });

  // Filter out development mock and test account templates to maintain professional presentation
  const dummyNames = ["test student", "test user", "candidate one", "candidate two", "qa tester"];
  const realCandidates = allCandidates.filter(candidate => {
    const nameLower = (candidate.name || "").toLowerCase();
    const emailLower = (candidate.email || "").toLowerCase();
    return !dummyNames.some(dummy => nameLower.includes(dummy) || emailLower.includes(dummy.replace(/\s+/g, "")));
  });

  // Fetch all connection records involving the current user
  const connections = await Connection.find({
    $or: [
      { sender: currentUser._id },
      { receiver: currentUser._id }
    ]
  });

  // Create a connection status mapping table
  const connectionMap = {};
  connections.forEach(conn => {
    const isSender = String(conn.sender) === String(currentUser._id);
    const otherId = isSender ? String(conn.receiver) : String(conn.sender);
    connectionMap[otherId] = {
      status: conn.status,
      isSender,
      connectionId: conn._id
    };
  });

  // Calculate scores and map candidates EXACTLY matching their MongoDB records
  const enrichedCandidates = realCandidates.map(candidate => {
    // Determine dynamic preferred roles and details directly from real fields
    const preferredRole = getPreferredRole(candidate);
    const interests = getInterests(candidate);
    const community = getCommunity(candidate);

    // Calculate match metrics purely based on real database records
    const { score, commonSkills, collegeMatch, complementaryRoles } = calculateMatchScore(currentUser, candidate);
    const whyReasoning = generateWhyReasoning(currentUser, candidate, commonSkills, collegeMatch, complementaryRoles);

    // Retrieve connection status details
    const connInfo = connectionMap[String(candidate._id)] || { status: "none" };

    return {
      _id: candidate._id,
      name: candidate.name,
      username: candidate.username || candidate.name?.toLowerCase().replace(/\s+/g, "_"),
      avatar: candidate.avatar || "",
      education: {
        institutionName: candidate.education?.institutionName || "",
        institutionType: candidate.education?.institutionType || "college",
        degree: candidate.education?.degree || "",
        branch: candidate.education?.branch || "",
        year: candidate.education?.year || ""
      },
      skills: candidate.skills || [],
      location: candidate.location || "",
      scores: {
        total: candidate.scores?.total || 0,
        github: candidate.scores?.github || 0,
        leetcode: candidate.scores?.leetcode || 0,
        cf: candidate.scores?.cf || 0,
        projects: candidate.scores?.projects || 0,
        ai: candidate.scores?.ai || 0
      },
      tier: candidate.tier || "Beginner",
      availability: candidate.availability || "available",
      preferredRole,
      interests,
      community,
      matchScore: score,
      whyReasoning,
      connectionStatus: connInfo.status,
      connectionId: connInfo.connectionId || null,
      isConnectionSender: connInfo.isSender || false,
      githubUsername: candidate.githubUsername || "",
      githubVerified: candidate.githubVerified || false,
      leetcodeUsername: candidate.leetcodeUsername || "",
      leetcodeVerified: candidate.leetcodeVerified || false,
      linkedinUrl: candidate.linkedinUrl || "",
      linkedinVerified: candidate.linkedinVerified || false
    };
  });

  // 1. RECOMMENDED MATCHES (Highest matchScore descending)
  const recommended = [...enrichedCandidates]
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 6);

  // 2. SAME COLLEGE MATCHES
  const myCollege = currentUser.education?.institutionName?.toLowerCase().trim();
  const sameCollege = enrichedCandidates.filter(candidate => {
    const candidateCollege = candidate.education?.institutionName?.toLowerCase().trim();
    return myCollege && candidateCollege && myCollege !== "" && myCollege !== "provenstack university" && myCollege === candidateCollege;
  }).slice(0, 6);

  // 3. SAME COMMUNITY MATCHES
  const myLoc = currentUser.location?.toLowerCase().trim();
  const sameCommunity = enrichedCandidates.filter(candidate => {
    const candidateLoc = candidate.location?.toLowerCase().trim();
    return myLoc && candidateLoc && myLoc !== "" && myLoc === candidateLoc;
  }).slice(0, 6);

  // 4. RECENTLY ACTIVE BUILDERS
  const recentlyActive = [...enrichedCandidates]
    .sort((a, b) => (b.scores?.projects || 0) - (a.scores?.projects || 0))
    .slice(0, 6);

  return res.status(200).json(new ApiResponse("Discover matches fetched successfully", {
    recommended,
    sameCollege,
    sameCommunity,
    recentlyActive
  }));
});

module.exports = {
  discoverMatchesController
};
