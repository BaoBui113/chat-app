import express from "express";
import {
  createNewChat,
  getAllChats,
  getMessagesByChat,
  sendMessage,
} from "../controllers/chat.js";
import { authenticateToken } from "../middleware/auth.js";
const router = express.Router();
router.post("/new", authenticateToken, createNewChat);
router.get("/", authenticateToken, getAllChats);
router.post("/message", authenticateToken, sendMessage);
router.get("/messages/:chatId", authenticateToken, getMessagesByChat);
export default router;
