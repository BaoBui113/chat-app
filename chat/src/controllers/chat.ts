import axios from "axios";
import type { Response } from "express";
import type { AuthenticatedRequest } from "../middleware/auth.js";
import Chat from "../models/Chat.js";
import Message from "../models/Message.js";

export const createNewChat = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  try {
    const userId = req.user?._id;
    const { otherUserId } = req.body;
    if (!otherUserId) {
      return res.sendStatus(400);
    }
    const existingChat = await Chat.findOne({
      users: { $all: [userId, otherUserId], $size: 2 },
    });
    if (existingChat) {
      return res.json({
        message: "Chat already exists",
        chatId: existingChat._id,
      });
    }

    const chat = new Chat({ users: [userId, otherUserId] });
    await chat.save();
    res.status(201).json(chat);
  } catch (error) {
    console.error("Error creating chat:", error);
    res.sendStatus(500);
  }
};

export const getAllChats = async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user?._id;
  if (!userId) {
    return res.sendStatus(401);
  }
  const chats = await Chat.find({ users: userId }).sort({ updatedAt: -1 });
  const chatWithUserData = await Promise.all(
    chats.map(async (chat) => {
      const otherUserId = chat.users.find((id) => id.toString() !== userId);
      const unSeenCount = await Message.countDocuments({
        chat: chat._id,
        sender: {
          $ne: userId,
        },
        seen: false,
      });
      console.log("otherUserId", otherUserId);

      try {
        const { data } = await axios.get(
          `http://18.143.174.13:5000/api/users/${otherUserId}`
        );
        return {
          user: data,
          chat: {
            ...chat.toObject(),
            unSeenCount,
            lastMessage: chat.lastMessage || null,
          },
        };
      } catch (error) {
        console.log(error);
        return {
          user: null,
          chat: {
            ...chat.toObject(),
            unSeenCount,
            lastMessage: chat.lastMessage || null,
          },
        };
      }
    })
  );
  res.json(chatWithUserData);
};

export const sendMessage = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const senderId = req.user?._id;
    const { chatId, content } = req.body;
    if (!senderId || !chatId || !content) {
      return res.sendStatus(400);
    }
    const chat = await Chat.findById(chatId);
    if (!chat) {
      return res.sendStatus(404);
    }
    const isUserInChat = chat.users.some((userId) => {
      return userId.toString() === senderId.toString();
    });
    if (!isUserInChat) {
      return res.status(403).send("User is not in the chat");
    }
    const otherUserId = chat.users.find((id) => id.toString() !== senderId);
    if (!otherUserId) {
      return res.sendStatus(404);
    }
    const message = new Message({
      chat: chatId,
      sender: senderId,
      content,
      seen: false,
      seenAt: undefined,
    });
    await message.save();
    await Chat.findByIdAndUpdate(
      chatId,
      {
        lastMessage: {
          sender: senderId,
          content,
        },
      },
      {
        new: true,
      }
    );
    res.status(201).json(message);
  } catch (error) {
    console.error("Error sending message:", error);
    res.sendStatus(500);
  }
};

export const getMessagesByChat = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  try {
    const chatId = req.params.chatId;
    const senderId = req.user?._id;
    if (!senderId) {
      return res.sendStatus(401);
    }
    if (!chatId) {
      return res.sendStatus(400);
    }
    const chat = await Chat.findById(chatId);
    if (!chat) {
      return res.sendStatus(404);
    }
    const isUserInChat = chat.users.some((userId) => {
      return userId.toString() === senderId.toString();
    });
    if (!isUserInChat) {
      return res.status(403).send("User is not in the chat");
    }
    const messagesToMarkSeen = await Message.find({
      chat: chatId,
      seen: false,
      sender: {
        $ne: senderId,
      },
    });
    console.log("messagesToMarkSeen", messagesToMarkSeen);

    if (messagesToMarkSeen.length > 0) {
      await Message.updateMany(
        {
          chat: chatId,
          seen: false,
          sender: {
            $ne: senderId,
          },
        },
        {
          seen: true,
          seenAt: new Date(),
        }
      );
    }
    const messages = await Message.find({ chat: chatId }).sort({
      createdAt: 1,
    });
    const otherUserId = chat.users.find((id) => id.toString() !== senderId);
    if (!otherUserId) {
      return res.status(404).json({ error: "Other user not found" });
    }
    try {
      const { data } = await axios.get(
        `http://18.143.174.13:5000/api/users/${otherUserId}`
      );
      res.json({
        messages,
        otherUser: data,
      });
    } catch (error) {
      console.error("Error fetching other user data:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  } catch (error) {
    console.error("Error fetching messages:", error);
    res.sendStatus(500);
  }
};
