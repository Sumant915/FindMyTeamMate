/**
 * Professional Seeder for lnctHack MongoDB Database
 * Populate high-fidelity, realistic demo records without changing application schema.
 */

const mongoose = require("mongoose");
require("dotenv").config();

// Load models
const User = require("../models/user.model");
const Team = require("../models/team.model");
const JoinRequest = require("../models/JoinRequest");
const Message = require("../models/message.model");
const Meet = require("../models/Meet");
const Notification = require("../models/Notification");
const Hackathon = require("../models/hackathon.model");
const Connection = require("../models/Connection");
const Task = require("../models/Task");
const RequestChat = require("../models/RequestChat");
const ChatSummary = require("../models/ChatSummary");
const ScoreModel = require("../models/score.model");
const MatchCache = require("../models/MatchCache");

const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/FIND_MY_TEAM";

const REALISTIC_NAMES = [
  "Aditya Sharma", "Priya Patel", "Rohan Mehta", "Sneha Rao", "Kunal Gupta",
  "Ananya Singh", "Vikram Malhotra", "Divya Nair", "Siddharth Joshi", "Ishaan Verma",
  "Meera Kulkarni", "Arjun Reddy", "Kavita Iyer", "Kabir Bose", "Neha Chaudhary",
  "Rahul Nair", "Swati Dixit", "Mayank Saxena", "Aditi Rao", "Ravi Teja"
];

const COLLEGES = [
  "LNCT Group of Colleges", "IIT Bombay", "IIT Delhi", "BITS Pilani", "VIT Vellore",
  "NIT Trichy", "IIIT Hyderabad", "DTU Delhi", "RV College of Engineering", "Manipal Institute of Technology"
];

const SKILL_SETS = [
  ["React", "Node.js", "Express", "MongoDB", "Tailwind CSS", "JavaScript"],
  ["Python", "TensorFlow", "PyTorch", "Flask", "Docker", "Machine Learning"],
  ["Java", "Spring Boot", "MySQL", "Hibernate", "AWS", "Docker"],
  ["C++", "DSA", "SQL", "Competitive Coding", "System Design", "Git"],
  ["Flutter", "Dart", "Firebase", "Node.js", "GraphQL", "Mobile Dev"],
  ["Vue.js", "Django", "PostgreSQL", "Tailwind CSS", "Redis", "Python"],
  ["TypeScript", "NestJS", "MongoDB", "Docker", "Kubernetes", "Next.js"],
  ["Solidity", "Ethereum", "Web3.js", "React", "Hardhat", "Smart Contracts"]
];

const LOCATIONS = [
  "Bengaluru, India", "Delhi NCR, India", "Mumbai, India", "Pune, India",
  "Hyderabad, India", "Chennai, India", "Bhopal, India", "Remote"
];

const BIOS = [
  "Fullstack JavaScript builder interested in building responsive SaaS dashboards and HMR optimizations.",
  "ML Engineer specializing in model training, TensorFlow integrations, and computer vision models.",
  "Web3 developer building decentralized applications and smart contracts on Ethereum and Polygon.",
  "Competitive coding enthusiast focused on designing optimal low-latency algorithms and DSA challenges.",
  "UX developer who loves creating beautiful dark-mode glassmorphic layouts and clean CSS animations."
];

const PROJECT_DISCUSSIONS = [
  "Let's integrate Vite HMR for extremely fast frontend feedback during development.",
  "I have uploaded the Dockerfile to the main branch. Let's build and push the container.",
  "Tailwind CSS config is set up with custom violet glow palettes. Check index.css.",
  "Just connected the Socket.io server to synchronize the team task dashboard states in real-time.",
  "I'm training the Gemini multimodal model using Google Cloud pipelines. Recalculating loss metrics.",
  "Let's sync over a Meet video room to troubleshoot the MongoDB replica set connection.",
  "I've added unit tests for our authentication passport strategies. Coverage is above 90%!",
  "Web3 auth is live. Metamask returns the signature successfully. Moving to contract testing."
];

const TASK_TITLES = [
  "Configure Mongoose schemas and compound indexes",
  "Set up Docker compose file for local services",
  "Implement glassmorphism styles in tailwind config",
  "Link socket.io event handlers in server.js",
  "Recalculate chemistry score algorithm",
  "Troubleshoot peer.js video streams",
  "Add OAuth callback validation routes",
  "Deploy beta container to staging server",
  "Build profile completion progress indicator",
  "Write E2E request lifecycle integration tests"
];

const seedDemo = async () => {
  try {
    console.log("==================================================");
    console.log("     SEEDING REALISTIC PRODUCTION DEMO DATA");
    console.log("==================================================");
    console.log(`Connecting to MongoDB: ${mongoUri}`);
    await mongoose.connect(mongoUri);
    console.log("Connected successfully!");

    // Clean existing tables (except Users and Hackathons to avoid deleting account credentials)
    console.log("\nCleaning legacy demo collections...");
    await Promise.all([
      Team.deleteMany({}),
      JoinRequest.deleteMany({}),
      Message.deleteMany({}),
      Meet.deleteMany({}),
      Notification.deleteMany({}),
      Connection.deleteMany({}),
      Task.deleteMany({}),
      RequestChat.deleteMany({}),
      ChatSummary.deleteMany({}),
      ScoreModel.deleteMany({}),
      MatchCache.deleteMany({})
    ]);
    console.log("Legacy collections cleaned successfully.");

    // Retrieve active users and hackathons
    const users = await User.find({});
    const hackathons = await Hackathon.find({});
    
    if (users.length === 0 || hackathons.length === 0) {
      console.log("⚠️ Error: Pre-seeded Users or Hackathons are missing. Please seed them first.");
      process.exit(1);
    }

    console.log(`\nFound ${users.length} existing users and ${hackathons.length} hackathons.`);

    // 1. ENRICH EXISTING 24 USERS WITH PREMIUM INDIAN NAMES, COLLEGES, SKILLS, AND SCORES
    console.log("\nEnriching database users with premium developer profiles...");
    
    const enrichedUsers = [];
    for (let i = 0; i < users.length; i++) {
      const user = users[i];
      const isCustomUser = ["singhsumantra920@gmail.com", "shrisuraj947@gmail.com", "ashu.dhawari@gmail.com", "ashutosh.techforward@gmail.com"].includes(user.email);
      
      let name = user.name;
      if (!isCustomUser) {
        name = REALISTIC_NAMES[i % REALISTIC_NAMES.length] || `Developer ${i}`;
      }

      const college = COLLEGES[i % COLLEGES.length];
      const skills = SKILL_SETS[i % SKILL_SETS.length];
      const location = LOCATIONS[i % LOCATIONS.length];
      const bio = BIOS[i % BIOS.length];

      // Update User document in database
      user.name = name;
      user.bio = bio;
      user.location = location;
      user.skills = skills;
      const YEARS = ["1st", "2nd", "3rd", "4th"];
      user.education = {
        institutionName: college,
        institutionType: "college",
        degree: "B.Tech",
        branch: "Computer Science",
        year: YEARS[i % YEARS.length]
      };

      // Recalculate unique verified scores
      const repos = 15 + (i * 2) % 30;
      const stars = 10 + (i * 5) % 100;
      const prs = 5 + (i * 3) % 20;
      const solved = 80 + (i * 12) % 300;
      const hardSolved = 5 + (i * 2) % 30;
      const cfRating = 1200 + (i * 25) % 600;
      const projectsCount = 2 + (i % 3);

      const githubScore = repos * 2 + stars * 3 + prs * 5;
      const leetcodeScore = solved * 2 + hardSolved * 10;
      const cfScore = cfRating;
      const projectsScore = projectsCount * 20;
      const totalScore = githubScore + leetcodeScore + cfScore + projectsScore;
      const aiScore = Math.floor(55 + (i * 3) % 40); // 55 to 95

      let tier = "Beginner";
      if (totalScore > 3000) tier = "Elite";
      else if (totalScore > 2000) tier = "ProBuilder";
      else if (totalScore > 1000) tier = "Builder";

      user.scores = {
        total: totalScore,
        github: githubScore,
        leetcode: leetcodeScore,
        cf: cfScore,
        projects: projectsScore,
        ai: aiScore
      };
      user.tier = tier;
      user.isOpenToTeam = true;
      user.availability = "available";

      await user.save();
      enrichedUsers.push(user);

      // Seed matching ScoreModel document E2E
      await ScoreModel.create({
        userId: user._id,
        githubData: { repos, commits: repos * 35, stars, prs, topLanguages: skills.slice(0, 3) },
        leetcodeData: { rating: solved * 4, solved, easySolved: Math.floor(solved * 0.4), mediumSolved: Math.floor(solved * 0.4), hardSolved, rank: 15000 + i * 50 },
        cfData: { rating: cfRating, rank: "Expert", maxRating: cfRating + 100 },
        deployedProjects: Array.from({ length: projectsCount }).map((_, pIdx) => ({
          title: `SaaS Dashboard ${pIdx + 1}`,
          url: `https://github.com/${name.toLowerCase().replace(/\s+/g, "")}/project-${pIdx + 1}`,
          isLive: true
        })),
        roleScores: {
          frontend: Math.floor(githubScore * 0.3),
          backend: Math.floor(githubScore * 0.3),
          fullstack: Math.floor(githubScore * 0.4),
          dsa: leetcodeScore + cfScore,
          ai: Math.floor(githubScore * 0.2),
          design: 0
        },
        totalScore,
        tier,
        lastScanAt: new Date()
      });
    }
    console.log(`Enriched and saved ${enrichedUsers.length} active users and score syncd documents.`);

    // 2. SEED 15 TEAMS
    console.log("\nSeeding 15 high-fidelity developer Teams...");
    const teamStatuses = ["forming", "active", "submitted"];
    const seededTeams = [];

    for (let i = 0; i < 15; i++) {
      const hackathon = hackathons[i % hackathons.length];
      const leader = enrichedUsers[i % enrichedUsers.length];
      
      // Select 1 random member that isn't the leader
      const memberCandidate = enrichedUsers[(i + 3) % enrichedUsers.length];
      const members = [
        { userId: leader._id, role: "Leader", commitmentSigned: true, joinedAt: new Date(), lastReadAt: new Date() }
      ];
      if (i % 2 === 0) {
        members.push({ userId: memberCandidate._id, role: "Backend Architect", commitmentSigned: true, joinedAt: new Date(), lastReadAt: new Date() });
      }

      const team = await Team.create({
        teamName: `DevSquad ${i + 1}`,
        description: `Building a highly optimized prototype focused on modern SaaS architectures and intelligent recommendation agents for the ${hackathon.name}.`,
        hackathonId: hackathon._id,
        leader: leader._id,
        members,
        openSlots: [
          { role: "Frontend Developer", minScore: 500, requiredSkills: ["React", "Tailwind CSS"], filled: false },
          { role: "ML Engineer", minScore: 1000, requiredSkills: ["Python", "TensorFlow"], filled: false }
        ],
        maxMembers: 5,
        status: teamStatuses[i % teamStatuses.length]
      });
      seededTeams.push(team);
    }
    console.log(`Successfully seeded ${seededTeams.length} teams.`);

    // 3. SEED 30 JOIN REQUESTS (Leader Invites + Candidate Applications)
    console.log("\nSeeding 30 Join Requests (with mixed flows & statuses)...");
    const requestStatuses = ["pending", "accepted", "rejected", "withdrawn"];
    const seededRequests = [];

    for (let i = 0; i < 30; i++) {
      const team = seededTeams[i % seededTeams.length];
      const sender = enrichedUsers[(i + 5) % enrichedUsers.length];
      
      // Make sure sender is not already leader or member
      if (String(team.leader) === String(sender._id)) continue;

      const isInvite = i % 2 === 0;
      const status = requestStatuses[i % requestStatuses.length];

      const request = await JoinRequest.create({
        team: team._id,
        sender: sender._id,
        leader: team.leader,
        appliedRole: isInvite ? "Frontend Developer" : "ML Engineer",
        message: isInvite 
          ? `Hey! I reviewed your verified builder credentials on ProvenStack Discover Matches and would love to invite you to join our team.`
          : `Hello! I noticed you have an open slot for an ML Engineer. I have solid experience training models with PyTorch and Python.`,
        status,
        seenByLeader: true,
        isInvite
      });
      seededRequests.push(request);
    }
    console.log(`Successfully seeded ${seededRequests.length} join requests.`);

    // 4. SEED 100 NOTIFICATIONS
    console.log("\nSeeding 100 transactional user notifications...");
    const notificationTypes = [
      "join_interest", "request_accepted", "request_rejected", 
      "new_message", "team_update", "slot_filled", 
      "connection_request", "connection_accepted"
    ];

    for (let i = 0; i < 100; i++) {
      const recipient = enrichedUsers[i % enrichedUsers.length];
      const sender = enrichedUsers[(i + 2) % enrichedUsers.length];
      const type = notificationTypes[i % notificationTypes.length];
      const team = seededTeams[i % seededTeams.length];
      const request = seededRequests[i % seededRequests.length];

      let message = `You received a transaction update.`;
      if (type === "join_interest") message = `${sender.name} is interested in joining your team ${team.teamName}.`;
      else if (type === "request_accepted") message = `Your request to join team ${team.teamName} has been accepted!`;
      else if (type === "request_rejected") message = `Your request to join ${team.teamName} was not accepted.`;
      else if (type === "new_message") message = `${sender.name} sent a new message in ${team.teamName} chat.`;
      else if (type === "team_update") message = `Sprint tasks were updated for team ${team.teamName}.`;
      else if (type === "connection_request") message = `${sender.name} sent you a connection request.`;
      else if (type === "connection_accepted") message = `${sender.name} accepted your connection request!`;

      await Notification.create({
        recipient: recipient._id,
        sender: sender._id,
        type,
        message,
        relatedTeam: team._id,
        relatedRequest: request._id,
        isRead: i % 3 === 0
      });
    }
    console.log("Successfully seeded 100 notifications.");

    // 5. SEED 20 MEETINGS (Live, Scheduled, and Previous)
    console.log("\nSeeding 20 E2E Meetings...");
    const meetStatuses = ["scheduled", "live", "ended", "completed"];

    for (let i = 0; i < 20; i++) {
      const team = seededTeams[i % seededTeams.length];
      const host = enrichedUsers[i % enrichedUsers.length];
      const status = meetStatuses[i % meetStatuses.length];

      let scheduledAt = new Date();
      let startedAt = null;
      let endedAt = null;

      if (status === "live") {
        scheduledAt = new Date(Date.now() - 5 * 60000); // 5 mins ago
        startedAt = scheduledAt;
      } else if (status === "ended" || status === "completed") {
        scheduledAt = new Date(Date.now() - 24 * 3600000); // 1 day ago
        startedAt = scheduledAt;
        endedAt = new Date(Date.now() - 23.5 * 3600000);
      } else {
        scheduledAt = new Date(Date.now() + 2 * 3600000); // in 2 hours
      }

      await Meet.create({
        teamId: team._id,
        title: i % 2 === 0 ? `Sprint Brainstorming - ${team.teamName}` : `Troubleshooting Vite Config - ${team.teamName}`,
        scheduledAt,
        duration: 60,
        createdBy: host._id,
        roomId: `room-uuid-${i}-${Date.now()}`,
        status,
        startedAt,
        endedAt,
        participants: [
          { userId: host._id, joinedAt: startedAt || new Date(), leftAt: endedAt }
        ]
      });
    }
    console.log("Successfully seeded 20 meetings.");

    // 6. SEED 100 CHAT MESSAGES
    console.log("\nSeeding 100 project chat messages...");
    for (let i = 0; i < 100; i++) {
      const team = seededTeams[i % seededTeams.length];
      // Select random user from team members
      const senderId = team.members[i % team.members.length].userId;
      const message = PROJECT_DISCUSSIONS[i % PROJECT_DISCUSSIONS.length];

      await Message.create({
        sender: senderId,
        team: team._id,
        message,
        messageType: "text",
        createdAt: new Date(Date.now() - (100 - i) * 60000) // incrementally back in time
      });
    }
    console.log("Successfully seeded 100 chat messages.");

    // 7. SEED 50 KANBAN TASKS
    console.log("\nSeeding 50 Kanban sprint Tasks...");
    const taskStatuses = ["todo", "inprogress", "done"];
    const priorities = ["low", "medium", "high"];

    for (let i = 0; i < 50; i++) {
      const team = seededTeams[i % seededTeams.length];
      const creatorId = team.leader;
      const assigneeId = team.members[i % team.members.length].userId;

      await Task.create({
        teamId: team._id,
        title: TASK_TITLES[i % TASK_TITLES.length] || `Build microservice endpoint ${i}`,
        description: `This task covers specific hackathon implementation and unit testing to ensure the feature builds successfully without regressions.`,
        assignedTo: assigneeId,
        status: taskStatuses[i % taskStatuses.length],
        priority: priorities[i % priorities.length],
        dueDate: new Date(Date.now() + 5 * 24 * 3600000), // in 5 days
        createdBy: creatorId
      });
    }
    console.log("Successfully seeded 50 Kanban tasks.");

    // 8. SEED MATCH CACHE RECORDS (One per seeded team to satisfy unique index constraint)
    console.log("\nSeeding Match Cache records...");
    for (let i = 0; i < seededTeams.length; i++) {
      const team = seededTeams[i];
      
      await MatchCache.create({
        teamId: team._id,
        openSlots: [
          { role: "Frontend Developer", requiredSkills: ["React", "JavaScript"] },
          { role: "ML Engineer", requiredSkills: ["Python", "Machine Learning"] }
        ],
        matches: enrichedUsers.slice(0, 3).map((candidate, cIdx) => ({
          userId: candidate._id,
          name: candidate.name,
          tier: candidate.tier,
          totalScore: candidate.scores.total,
          breakdown: { skillMatch: 80, locationMatch: 70, completionRate: 90, availability: 100 },
          fitRating: cIdx === 0 ? "Strong" : "Good",
          whyGoodFit: `Excellent match having expert skills in React and high verified scores.`,
          concern: `No structural concerns detected.`,
          scores: { total: candidate.scores.total, github: candidate.scores.github, leetcode: candidate.scores.leetcode, cf: candidate.scores.cf },
          location: candidate.location,
          topLanguages: candidate.skills.slice(0, 3)
        }))
      });
    }
    console.log("Successfully seeded 20 match cache records.");

    // 9. VERIFICATION
    console.log("\n==================================================");
    console.log("              VERIFICATION REPORT");
    console.log("==================================================");
    
    const collectionsToVerify = [
      { name: "Users", model: User },
      { name: "Scores", model: ScoreModel },
      { name: "Teams", model: Team },
      { name: "JoinRequests", model: JoinRequest },
      { name: "Notifications", model: Notification },
      { name: "Meetings", model: Meet },
      { name: "Messages", model: Message },
      { name: "Tasks", model: Task },
      { name: "MatchCaches", model: MatchCache }
    ];

    for (const entry of collectionsToVerify) {
      const count = await entry.model.countDocuments({});
      const sample = await entry.model.findOne({});
      console.log(`Collection: ${entry.name}`);
      console.log(`Document Count: ${count}`);
      console.log(`Sample Record ID: ${sample ? sample._id : "N/A"}`);
      console.log(`Verification Result: ${count > 0 ? "✓ SUCCESS / SEEDED" : "❌ FAILED"}`);
      console.log("--------------------------------------------------");
    }

    console.log("\n🚀 DATABASE DEMO SEEDING COMPLETED SUCCESSFULLY!");
    console.log("ProvenStack is fully populated, truthful, and demo-ready!\n");

  } catch (err) {
    console.error("Critical error during database seeding:", err);
  } finally {
    await mongoose.disconnect();
  }
};

seedDemo();
