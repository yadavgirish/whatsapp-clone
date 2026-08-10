import response from "../utils/responseHandler.js";
import Conversation from "../models/Conversation.js";
import { uploadFileToCloudinary } from "../config/cloudinary.js";
import Message from "../models/Message.js";
import mongoose from "mongoose";

// Send message
const sendMessage = async (req, res) => {
  try {
    const { receiverId, content, messageStatus } = req.body;
    const file = req.file;
    const userId = req.user.userId;

    if (!receiverId || !mongoose.Types.ObjectId.isValid(receiverId)) {
      return response(res, 400, "Invalid receiverId");
    }

    if (userId.toString() === receiverId.toString()) {
      return response(res, 400, "You cannot message yourself");
    }

    // check if participants exists or not
    const participants = [userId, receiverId].sort();

    let conversation = await Conversation.findOne({
      participants,
    });

    if (!conversation) {
      conversation = new Conversation({
        participants,
      });
      await conversation.save();
    }

    let imageOrVideoUrl = null;
    let contentType = null;

    if (file) {
      if (
        !file.mimetype.startsWith("video") &&
        !file.mimetype.startsWith("image")
      ) {
        return response(res, 400, "Invalid file type");
      }

      const uploadToCloudinary = await uploadFileToCloudinary(file);
      if (!uploadToCloudinary?.secure_url) {
        return response(res, 400, "Failed to upload media");
      }

      imageOrVideoUrl = uploadToCloudinary.secure_url;

      if (file.mimetype.startsWith("video")) {
        contentType = "video";
      } else {
        contentType = "image";
      }
    } else if (content?.trim()) {
      contentType = "text";
    } else {
      return response(res, 400, "Invalid message");
    }

    let message = new Message({
      conversation: conversation._id,
      sender: userId,
      receiver: receiverId,
      content,
      contentType,
      imageOrVideoUrl,
      messageStatus,
    });

    await message.save();

    if (message?.content) {
      conversation.lastMessage = message?._id;
    }
    conversation.unreadCount += 1;

    await conversation.save();

    const populatedMessage = await Message.findById(message._id).populate({
      path: "sender receiver",
      select: "userName profilePicture",
    });

    // Emit socket
    if (req.io && req.socketUserMap) {
      const receiverId = req.socketUserMap.get(receiverId);
      if (receiverId) {
        req.io.to(receiverId).emit("receive_message", populatedMessage);
        message.messageStatus = "delivered";
        await message.save();
      }
    }

    return response(res, 200, "Message sent successfully", populatedMessage);
  } catch (error) {
    console.log(error);
    response(res, 500, "Internal server error");
  }
};

// Get all conversation
const getAllConversation = async (req, res) => {
  try {
    const userId = req.user.userId;

    let conversation = await Conversation.find({
      participants: userId,
    })
      .populate("participants", "userName profilePicture isOnline lastSeen")
      .populate({
        path: "lastMessage",
        populate: {
          path: "sender receiver",
          select: "userName profilePicture",
        },
      })
      .sort({ updatedAt: -1 });

    return response(
      res,
      200,
      "Conversation retrived successfully",
      conversation,
    );
  } catch (error) {
    console.log(error);
    response(res, 500, "Internal server error");
  }
};

// Get Messages
const getMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user.userId;

    let conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return response(res, 404, "Conversation not found");
    }

    const isParticipant = conversation.participants.some(
      (participantId) => participantId.toString() === userId,
    );

    if (!isParticipant) {
      return response(res, 403, "Not authorized to view this conversation");
    }
    await Message.updateMany(
      {
        conversation: conversationId,
        receiver: userId,
        messageStatus: { $in: ["sent", "delivered"] },
      },
      {
        $set: {
          messageStatus: "read",
        },
      },
    );

    const messages = await Message.find({
      conversation: conversationId,
    })
      .populate("sender", "userName profilePicture")
      .populate("receiver", "userName profilePicture");

    conversation.unreadCount = 0;
    await conversation.save();

    return response(res, 200, "Message retrived successfully", messages);
  } catch (error) {
    console.log(error);
    response(res, 500, "Internal server error");
  }
};

// Mark as read
const markAsRead = async (req, res) => {
  try {
    const { messageIds } = req.body;
    const userId = req.user.userId;

    const messages = await Message.find({
      _id: { $in: messageIds },
      receiver: userId,
    });

    if (!messages) {
      return response(res, 404, "Message not found ");
    }

    await Message.updateMany(
      {
        _id: { $in: messageIds },
        receiver: userId,
      },
      {
        $set: {
          messageStatus: "read",
        },
      },
    );

    // Emit socket
    if (req.io && req.socketUserMap) {
      for (const message of messages) {
        const senderSocketId = req.socketUserMap.get(message.sender.toString());
        if (senderSocketId) {
          const updatedMessage = {
            _id: message._id,
            messageStatus: "read",
          };
          req.io.to(senderSocketId).emit("message_read", updatedMessage);
        }
      }
    }

    return response(res, 200, "Marked as read");
  } catch (error) {
    console.log(error);
    response(res, 500, "Internal server error");
  }
};

// Delete Message
const deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = req.user.userId;

    const message = await Message.findById(messageId);
    if (!message) {
      return response(res, 404, "Message not found");
    }

    if (message.sender.toString() !== userId) {
      return response(res, 403, "Not authorized to delete this message");
    }

    await message.deleteOne();

    // Emit socket event
    if (req.io && req.socketUserMap) {
      const receiverId = req.socketUserMap.get(message.receiver.toString());
      if (receiverId) {
        req.io.to(receiverId).emit("message_deleted", messageId);
      }
    }

    return response(res, 200, "Message deleted successfully");
  } catch (error) {
    console.log(error);
    response(res, 500, "Internal server error");
  }
};

export {
  sendMessage,
  getAllConversation,
  getMessages,
  markAsRead,
  deleteMessage,
};
