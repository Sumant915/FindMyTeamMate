const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/auth.middleware");
const {
  sendConnection,
  acceptConnection,
  rejectConnection,
  getIncomingConnections,
  getConnectionStatus,
} = require("../controllers/connection.controller");

router.post("/send", authMiddleware, sendConnection);
router.get("/incoming", authMiddleware, getIncomingConnections);
router.get("/status/:userId", authMiddleware, getConnectionStatus);
router.patch("/accept/:id", authMiddleware, acceptConnection);
router.patch("/reject/:id", authMiddleware, rejectConnection);

module.exports = router;
