const express = require("express");
const authMiddleware = require("../middleware/auth.middleware");
const { discoverMatchesController } = require("../controllers/discoverMatches.controller");

const router = express.Router();

// GET /api/discover-matches
router.get("/", authMiddleware, discoverMatchesController);

module.exports = router;
