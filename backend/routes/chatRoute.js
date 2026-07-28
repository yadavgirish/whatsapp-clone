import express from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { sendMessage, getAllConversation, getMessages, markAsRead, deleteMessage } from "../controllers/chatController.js";

const router = express();

// Protected routes
router.post("/send-message", authMiddleware, sendMessage);
router.get("/conversations", authMiddleware, getAllConversation)
router.get("/conversations/:conversationId/messages", authMiddleware, getMessages)

router.put("/messages/read", authMiddleware, markAsRead)


router.delete("/messages/:messageId", authMiddleware, deleteMessage)

export default router