const express = require("express");
const {
  streamController,
  getPeopleController,
  getConversationsController,
  createConversationController,
  addMembersController,
  getMessagesController,
  sendMessageController,
  markAsReadController,
} = require("../controllers/chat.controller");
const authMiddleware = require("../middlewares/auth.middleware");

const router = express.Router();

// chat is for admins and employees, the services check the membership
router.use(authMiddleware);

router.get("/stream", streamController);
router.get("/people", getPeopleController);

router.get("/", getConversationsController);
router.post("/", createConversationController);

router.patch("/:id/members", addMembersController);
router.patch("/:id/read", markAsReadController);

router.get("/:id/messages", getMessagesController);
router.post("/:id/messages", sendMessageController);

module.exports = router;
