const express = require("express");
const {
  getDashboard,
  getTopics,
  getInsights,
  openSession,
  interactWithSession,
  reportMistake,
} = require("../controllers/classroomController");

const router = express.Router();

router.get("/dashboard", getDashboard);
router.get("/topics", getTopics);
router.get("/insights", getInsights);
router.post("/session/open", openSession);
router.post("/session/:sessionId/interact", interactWithSession);
router.post("/report-mistake", reportMistake);

module.exports = router;
