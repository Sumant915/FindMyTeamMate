/**
 * Database E2E Relationship and Flow Verification Audit
 */

const mongoose = require("mongoose");
require("dotenv").config();

// Load Mongoose models
const User = require("../models/user.model");
const Team = require("../models/team.model");
const JoinRequest = require("../models/JoinRequest");
const Message = require("../models/message.model");
const Meet = require("../models/Meet");
const Notification = require("../models/Notification");
const Hackathon = require("../models/hackathon.model");
const Connection = require("../models/Connection");

const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/FIND_MY_TEAM";

const runAudit = async () => {
  try {
    console.log("==================================================");
    console.log("     COMPLETE DATABASE AUDIT & RELATIONSHIP CHECK");
    console.log("==================================================");
    console.log(`Connecting to MongoDB at: ${mongoUri}`);
    await mongoose.connect(mongoUri);
    console.log("Connected successfully!\n");

    const auditResults = {};
    const statusMap = {
      working: [],
      partial: [],
      broken: []
    };

    // Helper to perform checks
    const auditCollection = async ({ name, model, requiredFields, refChecks }) => {
      const count = await model.countDocuments({});
      const latest = await model.find({}).sort({ createdAt: -1 }).limit(5);
      
      const issues = [];
      const nullOrMissing = {};
      requiredFields.forEach(f => { nullOrMissing[f] = 0; });

      // Run fields & reference audits
      const allDocs = await model.find({});
      for (const doc of allDocs) {
        // Required fields check
        requiredFields.forEach(field => {
          const val = doc[field];
          if (val === undefined || val === null || val === "") {
            nullOrMissing[field]++;
          }
        });

        // Relationship checks
        if (refChecks && refChecks.length > 0) {
          for (const check of refChecks) {
            const val = doc[check.field];
            if (val) {
              if (Array.isArray(val)) {
                for (const item of val) {
                  const subId = check.subField ? item[check.subField] : item;
                  if (subId) {
                    const exists = await check.refModel.exists({ _id: subId });
                    if (!exists) {
                      issues.push(`Broken reference: Document ${doc._id} has reference to missing ${check.refName} ${subId} in list ${check.field}`);
                    }
                  }
                }
              } else {
                const exists = await check.refModel.exists({ _id: val });
                if (!exists) {
                  issues.push(`Broken reference: Document ${doc._id} points to missing ${check.refName} ID: ${val} in field ${check.field}`);
                }
              }
            }
          }
        }
      }

      // Check field summary
      requiredFields.forEach(field => {
        if (nullOrMissing[field] > 0) {
          issues.push(`Missing field: ${nullOrMissing[field]} document(s) are missing required field '${field}'`);
        }
      });

      // Assess health status
      let status = "working";
      if (issues.length > 0) {
        status = count > 0 && issues.length < count ? "partial" : "broken";
      }
      if (count === 0) {
        // If seeded hackathons/users are mandatory, and empty, flag as broken or partial
        status = name === "Users" || name === "Hackathons" ? "broken" : "working";
      }

      statusMap[status].push(name);

      auditResults[name] = {
        count,
        latest,
        issues,
        status
      };
    };

    // 1. Audit USERS
    await auditCollection({
      name: "Users",
      model: User,
      requiredFields: ["name", "email", "password"],
      refChecks: []
    });

    // 2. Audit HACKATHONS
    await auditCollection({
      name: "Hackathons",
      model: Hackathon,
      requiredFields: ["name", "organizer", "startDate"],
      refChecks: []
    });

    // 3. Audit TEAMS
    await auditCollection({
      name: "Teams",
      model: Team,
      requiredFields: ["teamName", "leader"],
      refChecks: [
        { field: "leader", refModel: User, refName: "User (Leader)" },
        { field: "members", subField: "userId", refModel: User, refName: "User (Member)" },
        { field: "hackathonId", refModel: Hackathon, refName: "Hackathon" }
      ]
    });

    // 4. Audit JOIN REQUESTS
    await auditCollection({
      name: "JoinRequests",
      model: JoinRequest,
      requiredFields: ["team", "sender", "leader", "appliedRole", "status"],
      refChecks: [
        { field: "team", refModel: Team, refName: "Team" },
        { field: "sender", refModel: User, refName: "User (Sender)" },
        { field: "leader", refModel: User, refName: "User (Leader)" }
      ]
    });

    // 5. Audit MESSAGES
    await auditCollection({
      name: "Messages",
      model: Message,
      requiredFields: ["sender", "team", "message"],
      refChecks: [
        { field: "sender", refModel: User, refName: "User (Sender)" },
        { field: "team", refModel: Team, refName: "Team" }
      ]
    });

    // 6. Audit MEETINGS
    await auditCollection({
      name: "Meetings",
      model: Meet,
      requiredFields: ["teamId", "createdBy", "status"],
      refChecks: [
        { field: "teamId", refModel: Team, refName: "Team" },
        { field: "createdBy", refModel: User, refName: "User (Creator)" }
      ]
    });

    // 7. Audit NOTIFICATIONS
    await auditCollection({
      name: "Notifications",
      model: Notification,
      requiredFields: ["recipient", "type", "message"],
      refChecks: [
        { field: "recipient", refModel: User, refName: "User (Recipient)" },
        { field: "sender", refModel: User, refName: "User (Sender)" },
        { field: "relatedTeam", refModel: Team, refName: "Team" },
        { field: "relatedRequest", refModel: JoinRequest, refName: "JoinRequest" }
      ]
    });

    // 8. Audit CONNECTIONS
    await auditCollection({
      name: "Connections",
      model: Connection,
      requiredFields: ["sender", "receiver", "status"],
      refChecks: [
        { field: "sender", refModel: User, refName: "User (Sender)" },
        { field: "receiver", refModel: User, refName: "User (Receiver)" }
      ]
    });

    // Render results
    console.log("==================================================");
    console.log("              DETAILED AUDIT REPORTS");
    console.log("==================================================");

    for (const [colName, result] of Object.entries(auditResults)) {
      console.log(`Collection: ${colName}`);
      console.log(`Document Count: ${result.count}`);
      console.log(`Status: ${result.status.toUpperCase()}`);
      
      if (result.count > 0 && result.latest.length > 0) {
        console.log("Sample Record (Latest):");
        console.dir(result.latest[0].toObject(), { depth: 2, colors: true });
      } else {
        console.log("Sample Record: [No records exist]");
      }

      console.log(`Issues Found: ${result.issues.length}`);
      if (result.issues.length > 0) {
        result.issues.forEach(issue => console.log(`  - ${issue}`));
      } else {
        console.log("  - None");
      }
      console.log("--------------------------------------------------\n");
    }

    console.log("==================================================");
    console.log("              USER FLOWS VERIFICATION");
    console.log("==================================================");

    const checkFlow = (name, assertion) => {
      console.log(`Flow: ${name}`);
      console.log(`Status: ${assertion ? "✓ SUCCESS / WORKING" : "⚠ NO RECORDS DETECTED"}`);
      console.log("--------------------------------------------------");
    };

    checkFlow("1. Register User", auditResults["Users"].count > 0);
    checkFlow("2. Create Team", auditResults["Teams"].count > 0);
    checkFlow("3. Send Join Request", auditResults["JoinRequests"].count > 0);

    const acceptedRequestExists = await JoinRequest.exists({ status: "accepted" });
    const teamWithMultipleMembers = await Team.exists({ "members.1": { $exists: true } });
    checkFlow("4. Accept Request", !!(acceptedRequestExists || teamWithMultipleMembers));

    checkFlow("5. Send Chat Message", auditResults["Messages"].count > 0);
    checkFlow("6. Start Meeting", auditResults["Meetings"].count > 0);
    checkFlow("7. Notification Creation", auditResults["Notifications"].count > 0);
    checkFlow("8. Send Connection Request", auditResults["Connections"].count > 0);

    console.log("\n==================================================");
    console.log("              FINAL PLATFORM STATUS");
    console.log("==================================================");
    console.log("✓ Working Collections:");
    if (statusMap.working.length > 0) {
      statusMap.working.forEach(c => console.log(`  - ${c}`));
    } else {
      console.log("  - None");
    }

    console.log("\n⚠ Partially Working Collections:");
    if (statusMap.partial.length > 0) {
      statusMap.partial.forEach(c => console.log(`  - ${c} (Has fields or reference issues)`));
    } else {
      console.log("  - None");
    }

    console.log("\n❌ Broken Collections:");
    if (statusMap.broken.length > 0) {
      statusMap.broken.forEach(c => console.log(`  - ${c} (Missing or empty core dataset)`));
    } else {
      console.log("  - None");
    }
    console.log("==================================================\n");

  } catch (err) {
    console.error("Audit failed critical execution error:", err);
  } finally {
    await mongoose.disconnect();
  }
};

runAudit();
