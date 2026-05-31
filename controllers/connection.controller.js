const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/apiError");
const ApiResponse = require("../utils/apiResponse");
const Connection = require("../models/Connection");
const User = require("../models/user.model");
const { createNotification } = require("../services/notificationService");

// 1. SEND CONNECTION REQUEST
// POST /api/connections/send
const sendConnection = asyncHandler(async (req, res) => {
  const { receiverId } = req.body;
  const senderId = req.user._id;

  if (!receiverId) {
    throw new ApiError(400, "receiverId is required");
  }

  if (String(senderId) === String(receiverId)) {
    throw new ApiError(400, "You cannot connect with yourself");
  }

  const receiver = await User.findById(receiverId);
  if (!receiver) {
    throw new ApiError(404, "Receiver user not found");
  }

  // Check if a connection or pending request already exists in either direction
  let connection = await Connection.findOne({
    $or: [
      { sender: senderId, receiver: receiverId },
      { sender: receiverId, receiver: senderId }
    ]
  });

  if (connection) {
    if (connection.status === "pending") {
      throw new ApiError(400, "A connection request is already pending between you.");
    }
    if (connection.status === "accepted") {
      throw new ApiError(400, "You are already connected with this user.");
    }
    // If rejected, let's reset it to pending and update the sender
    connection.sender = senderId;
    connection.receiver = receiverId;
    connection.status = "pending";
    await connection.save();
  } else {
    connection = await Connection.create({
      sender: senderId,
      receiver: receiverId,
      status: "pending"
    });
  }

  // Send a Notification to the receiver
  await createNotification({
    recipient: receiverId,
    sender: senderId,
    type: "connection_request",
    message: `${req.user.name} sent you a connection request.`,
    relatedRequest: connection._id,
  });

  return res
    .status(201)
    .json(new ApiResponse("Connection request sent successfully", connection));
});

// 2. ACCEPT CONNECTION REQUEST
// PATCH /api/connections/accept/:id
const acceptConnection = asyncHandler(async (req, res) => {
  const connectionId = req.params.id;
  const userId = req.user._id;

  const connection = await Connection.findById(connectionId);
  if (!connection) {
    throw new ApiError(404, "Connection request not found");
  }

  if (String(connection.receiver) !== String(userId)) {
    throw new ApiError(403, "You can only accept connection requests sent to you");
  }

  if (connection.status !== "pending") {
    throw new ApiError(400, `Connection request is already ${connection.status}`);
  }

  connection.status = "accepted";
  await connection.save();

  // Send confirmation notification to sender
  await createNotification({
    recipient: connection.sender,
    sender: userId,
    type: "connection_accepted",
    message: `${req.user.name} accepted your connection request!`,
  });

  return res
    .status(200)
    .json(new ApiResponse("Connection request accepted", connection));
});

// 3. REJECT CONNECTION REQUEST
// PATCH /api/connections/reject/:id
const rejectConnection = asyncHandler(async (req, res) => {
  const connectionId = req.params.id;
  const userId = req.user._id;

  const connection = await Connection.findById(connectionId);
  if (!connection) {
    throw new ApiError(404, "Connection request not found");
  }

  if (String(connection.receiver) !== String(userId)) {
    throw new ApiError(403, "You can only reject connection requests sent to you");
  }

  if (connection.status !== "pending") {
    throw new ApiError(400, `Connection request is already ${connection.status}`);
  }

  connection.status = "rejected";
  await connection.save();

  return res
    .status(200)
    .json(new ApiResponse("Connection request rejected", connection));
});

// 4. GET INCOMING CONNECTION REQUESTS
// GET /api/connections/incoming
const getIncomingConnections = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const connections = await Connection.find({
    receiver: userId,
    status: "pending"
  }).populate("sender", "name email avatar tier skills scores preferredRole");

  return res
    .status(200)
    .json(new ApiResponse("Incoming connections fetched successfully", connections));
});

// 5. GET CONNECTION STATUS BETWEEN CURRENT USER AND A TARGET USER
// GET /api/connections/status/:userId
const getConnectionStatus = asyncHandler(async (req, res) => {
  const currentUserId = req.user._id;
  const targetUserId = req.params.userId;

  const connection = await Connection.findOne({
    $or: [
      { sender: currentUserId, receiver: targetUserId },
      { sender: targetUserId, receiver: currentUserId }
    ]
  });

  if (!connection) {
    return res.status(200).json(new ApiResponse("No connection exists", { status: "none" }));
  }

  return res.status(200).json(
    new ApiResponse("Connection status fetched", {
      status: connection.status,
      sender: connection.sender,
      receiver: connection.receiver,
      connectionId: connection._id
    })
  );
});

module.exports = {
  sendConnection,
  acceptConnection,
  rejectConnection,
  getIncomingConnections,
  getConnectionStatus,
};
