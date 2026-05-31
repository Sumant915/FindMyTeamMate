const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/apiError");
const ApiResponse = require("../utils/apiResponse");
const JoinRequest = require("../models/JoinRequest");
const Team = require("../models/team.model");
const Message = require("../models/message.model");
const { createNotification } = require("../services/notificationService");
const { updateReputation } = require("../services/reputationService");
const {
  isSlotAvailable,
  fillSlot,
  incrementPending,
  decrementPending,
} = require("../services/slotService");

// POST /api/join-request/send
const sendJoinRequest = asyncHandler(async (req, res) => {
  const { teamId, appliedRole, message, isInvite, candidateId } = req.body;
  const userId = req.user._id;

  if (!teamId || !appliedRole) {
    throw new ApiError(400, "teamId and appliedRole are required");
  }

  // Check if user is blacklisted
  if (req.user.isBlacklisted) {
    throw new ApiError(403, "You are blacklisted and cannot send requests");
  }

  const team = await Team.findById(teamId);
  if (!team) {
    throw new ApiError(404, "Team not found");
  }

  // If it's an invite, ensure current user is team leader
  if (isInvite) {
    if (team.leader.toString() !== req.user._id.toString()) {
      throw new ApiError(403, "Only team leader can invite members");
    }
    if (!candidateId) {
      throw new ApiError(400, "candidateId is required for team invites");
    }
  }

  const targetUserId = isInvite ? candidateId : userId;

  // Check if target user is already a member
  const isMember = team.members.some(
    (m) => m.userId.toString() === targetUserId.toString()
  );
  if (isMember) {
    throw new ApiError(400, isInvite ? "Candidate is already a member of this team" : "You are already a member of this team");
  }

  // Check for existing pending request to this team
  const existingRequest = await JoinRequest.findOne({
    sender: targetUserId,
    team: teamId,
    status: "pending",
  });
  if (existingRequest) {
    throw new ApiError(400, isInvite ? "Candidate already has a pending request/invite for this team" : "You already have a pending request for this team");
  }

  // Check if target user has fewer than 3 total pending requests
  const pendingCount = await JoinRequest.countDocuments({
    sender: targetUserId,
    status: "pending",
  });
  if (pendingCount >= 3) {
    throw new ApiError(400, isInvite ? "Candidate cannot have more than 3 pending requests at a time" : "You cannot have more than 3 pending requests at a time");
  }

  // Check slot exists and is available
  const slot = team.openSlots.find((s) => s.role === appliedRole && !s.filled);
  if (!slot) {
    throw new ApiError(400, `No open slot found for role: ${appliedRole}`);
  }

  // Check slot pending count < 5
  if ((slot.pendingRequestsCount || 0) >= 5) {
    throw new ApiError(400, "This slot already has the maximum number of pending requests");
  }

  // Create join request
  const newRequest = await JoinRequest.create({
    team: teamId,
    sender: targetUserId,
    leader: team.leader,
    appliedRole,
    message: message || "",
    status: "pending",
    isInvite: !!isInvite,
  });

  // Increment pending count on slot
  await incrementPending(teamId, appliedRole);

  // Send notification
  if (isInvite) {
    await createNotification({
      recipient: candidateId,
      sender: req.user._id,
      type: "join_interest",
      message: `${req.user.name} invited you to join team ${team.teamName} as ${appliedRole}`,
      relatedRequest: newRequest._id,
      relatedTeam: teamId,
    });
  } else {
    await createNotification({
      recipient: team.leader,
      sender: userId,
      type: "join_interest",
      message: `${req.user.name} is interested in joining your team as ${appliedRole}`,
      relatedRequest: newRequest._id,
      relatedTeam: teamId,
    });
  }

  return res
    .status(201)
    .json(new ApiResponse(isInvite ? "Invitation sent successfully" : "Interest sent successfully", newRequest));
});

// GET /api/join-request/my-requests
const getMyRequests = asyncHandler(async (req, res) => {
  const requests = await JoinRequest.find({ sender: req.user._id })
    .populate("team", "teamName description")
    .populate("leader", "name email")
    .sort({ createdAt: -1 });

  return res
    .status(200)
    .json(new ApiResponse("My requests fetched successfully", requests));
});

// GET /api/join-request/incoming
const getIncomingRequests = asyncHandler(async (req, res) => {
  const filter = { leader: req.user._id };
  if (req.query.status) {
    filter.status = req.query.status;
  }

  const requests = await JoinRequest.find(filter)
    .populate("sender", "name email tier scores")
    .populate("team", "teamName description")
    .sort({ createdAt: -1 });

  // Mark all returned requests as seen by leader
  const requestIds = requests.map((r) => r._id);
  await JoinRequest.updateMany(
    { _id: { $in: requestIds }, seenByLeader: false },
    { seenByLeader: true }
  );

  return res
    .status(200)
    .json(new ApiResponse("Incoming requests fetched successfully", requests));
});

// PATCH /api/join-request/withdraw/:id
const withdrawRequest = asyncHandler(async (req, res) => {
  const request = await JoinRequest.findById(req.params.id);
  if (!request) {
    throw new ApiError(404, "Request not found");
  }

  if (request.sender.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "Only the sender can withdraw this request");
  }

  if (request.status !== "pending") {
    throw new ApiError(400, "Only pending requests can be withdrawn");
  }

  request.status = "withdrawn";
  await request.save();

  // Decrement pending count
  await decrementPending(request.team, request.appliedRole);

  return res
    .status(200)
    .json(new ApiResponse("Request withdrawn successfully", {}));
});

// GET /api/join-request/:id
const getRequestById = asyncHandler(async (req, res) => {
  const request = await JoinRequest.findById(req.params.id)
    .populate("team", "teamName description leader")
    .populate("sender", "name email tier scores")
    .populate("leader", "name email");

  if (!request) {
    throw new ApiError(404, "Request not found");
  }

  const userIdStr = req.user._id.toString();
  const isSender = request.sender._id.toString() === userIdStr;
  const isLeader = request.leader._id.toString() === userIdStr;

  if (!isSender && !isLeader) {
    throw new ApiError(403, "Not authorized to view this request");
  }

  return res
    .status(200)
    .json(new ApiResponse("Request fetched successfully", request));
});

// PATCH /api/join-request/accept/:id
const acceptRequest = asyncHandler(async (req, res) => {
  const request = await JoinRequest.findById(req.params.id);
  if (!request) {
    throw new ApiError(404, "Request not found");
  }

  if (request.status !== "pending") {
    throw new ApiError(400, "Only pending requests can be accepted");
  }

  const team = await Team.findById(request.team);
  if (!team) {
    throw new ApiError(404, "Team not found");
  }

  // Dynamic authorization depending on whether it is an invite or user request
  if (request.isInvite) {
    // The candidate must accept the invite
    if (request.sender.toString() !== req.user._id.toString()) {
      throw new ApiError(403, "Only the invited candidate can accept this request");
    }
  } else {
    // The team leader must accept the request
    if (team.leader.toString() !== req.user._id.toString()) {
      throw new ApiError(403, "Only team leader can accept requests");
    }
  }

  // Check slot is still available
  const slotAvailable = await isSlotAvailable(team, request.appliedRole);
  if (!slotAvailable) {
    throw new ApiError(400, "Slot is already filled");
  }

  // Check user not already in team
  const alreadyMember = team.members.some(
    (m) => m.userId.toString() === request.sender.toString()
  );
  if (alreadyMember) {
    throw new ApiError(400, "User is already a member of this team");
  }

  // Add sender to team members
  team.members.push({
    userId: request.sender,
    role: request.appliedRole,
    commitmentSigned: true,
    joinedAt: new Date(),
  });
  await team.save();

  // Fill the slot
  await fillSlot(team, request.appliedRole, request.sender);

  // Update request status
  request.status = "accepted";
  await request.save();

  // Auto-reject other pending requests from same sender for teams in same hackathon
  if (team.hackathonId) {
    const sameHackathonTeams = await Team.find({
      hackathonId: team.hackathonId,
      _id: { $ne: team._id },
    }).select("_id");

    const sameHackathonTeamIds = sameHackathonTeams.map((t) => t._id);

    await JoinRequest.updateMany(
      {
        sender: request.sender,
        team: { $in: sameHackathonTeamIds },
        status: "pending",
      },
      { status: "rejected" }
    );
  }

  // Update reputation
  await updateReputation(request.sender, "accepted_stay");

  // Send notification to the other party
  const recipientId = request.isInvite ? team.leader : request.sender;
  const notifyMessage = request.isInvite
    ? `${req.user.name} accepted your team invitation to join ${team.teamName}!`
    : `Your request to join ${team.teamName} as ${request.appliedRole} has been accepted!`;

  await createNotification({
    recipient: recipientId,
    sender: req.user._id,
    type: "request_accepted",
    message: notifyMessage,
    relatedTeam: request.team,
    relatedRequest: request._id,
  });

  // Emit socket event (if io is available)
  const io = req.app.get("io");
  if (io) {
    io.to(request.team.toString()).emit("member-joined", {
      teamId: request.team,
      userId: request.sender,
      role: request.appliedRole,
    });
  }

  // Create system message in team chat
  const senderUser = await require("../models/user.model").findById(request.sender).select("name");
  await Message.create({
    sender: request.sender,
    team: request.team,
    message: `${senderUser?.name || "A new member"} has joined as ${request.appliedRole}`,
    messageType: "system",
  });

  return res
    .status(200)
    .json(new ApiResponse("Member accepted and added to team", {}));
});

// PATCH /api/join-request/reject/:id
const rejectRequest = asyncHandler(async (req, res) => {
  const { rejectionReason } = req.body;

  const request = await JoinRequest.findById(req.params.id);
  if (!request) {
    throw new ApiError(404, "Request not found");
  }

  if (request.status !== "pending") {
    throw new ApiError(400, "Only pending requests can be rejected");
  }

  const team = await Team.findById(request.team);
  if (!team) {
    throw new ApiError(404, "Team not found");
  }

  // Dynamic authorization depending on whether it is an invite or user request
  if (request.isInvite) {
    // The candidate must reject the invite
    if (request.sender.toString() !== req.user._id.toString()) {
      throw new ApiError(403, "Only the invited candidate can reject this request");
    }
  } else {
    // The team leader must reject the request
    if (team.leader.toString() !== req.user._id.toString()) {
      throw new ApiError(403, "Only team leader can reject requests");
    }
  }

  // Update request
  request.status = "rejected";
  request.rejectionReason = rejectionReason || "";
  await request.save();

  // Decrement pending count
  await decrementPending(request.team, request.appliedRole);

  // Send notification to the other party
  const recipientId = request.isInvite ? team.leader : request.sender;
  const notifyMessage = request.isInvite
    ? `${req.user.name} declined your team invitation to join ${team.teamName}.`
    : `Your request to join ${team.teamName} was not accepted.${
        rejectionReason ? ` Reason: ${rejectionReason}` : ""
      }`;

  await createNotification({
    recipient: recipientId,
    sender: req.user._id,
    type: "request_rejected",
    message: notifyMessage,
    relatedTeam: request.team,
    relatedRequest: request._id,
  });

  return res
    .status(200)
    .json(new ApiResponse("Request rejected successfully", {}));
});

module.exports = {
  sendJoinRequest,
  getMyRequests,
  getIncomingRequests,
  withdrawRequest,
  getRequestById,
  acceptRequest,
  rejectRequest,
};
