import { Server } from "socket.io";
import User from "../models/User.js";
import Message from "../models/Message.js";

// All online users
const onlineUsers = new Map();

// All typing users
const typingUsers = new Map();

const initializeSocket = (server) => {
  const io = new Server(server, {
    origin: process.env.FRONTEND_URL,
    method: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    credentials: true
  });

  io.on("connection", (socket) => {
    console.log(`user connected: ${socket.id}`);
    let userId = null;

    // user connection
    socket.on("user_connection", async (connectingUserId) => {
      userId = connectingUserId;
      onlineUsers.set(userId, socket.id);

      await User.findByIdAndUpdate(userId, {
        isOnline: true,
        lastSeen: new Date(),
      });

      io.emit("user_status", { userId, isOnline: true });
    });

    // get requested user status
    socket.on("get_user_status", async (requestUserId, callback) => {
      const isOnline = onlineUsers.has(requestUserId);
      callback({
        userId: requestUserId,
        isOnline,
        lastSeen: isOnline ? new Date() : null,
      });
    });

    // forward message
    socket.on("send_message", (message) => {
      try {
        const receiverSocketId = onlineUsers.get(message.receiver?._id);
        if (receiverSocketId) {
          io.to(receiverSocketId).emit("receive_message", message);
        }
      } catch (error) {
        console.error(error);
        socket.emit("message_error", { error: "Failed to send message" });
      }
    });

    // message status update
    socket.on("message_read", async ({ messageIds, senderId }) => {
      try {
        await Message.updateMany(
          { _id: { $in: messageIds } },
          { $set: { messageStatus: "read" } },
        );

        const senderSocketId = onlineUsers.get(senderId);
        if (senderSocketId) {
          messageIds.forEach((messageId) => {
            io.to(senderSocketId).emit("message_status", {
              messageId,
              messageStatus: "read",
            });
          });
        }
      } catch (error) {
        console.log(error);
      }
    });

    // handle auto tying start and stop
    socket.on("typing_start", ({ conversationId, receiverId }) => {
      try {
        if (!userId || !conversationId || !receiverId) return;
        if (!typingUsers.has(userId)) typingUsers.set(userId, {});

        const receiverSocketId = onlineUsers.get(receiverId);
        if (!receiverSocketId) return;

        const userTyping = typingUsers.get(userId);
        userTyping[conversationId] = true;

        if (userTyping[`${conversationId}_timeout`]) {
          clearTimeout(userTyping[`${conversationId}_timeout`]);
        }

        userTyping[`${conversationId}_timeout`] = setTimeout(() => {
          userTyping[conversationId] = false;
          io.to(receiverSocketId).emit("user_typing", {
            userId,
            conversationId,
            isTyping: false,
          });
        }, 3000);

        io.to(receiverSocketId).emit("user_typing", {
          userId,
          conversationId,
          isTyping: true,
        });
      } catch (error) {
        console.error(error);
      }
    });

    // stop typing
    socket.on("typing_stop", ({ conversationId, receiverId }) => {
      try {
        if (!userId || !conversationId || !receiverId) return;
        const receiverSocketId = onlineUsers.get(receiverId);
        if (!receiverSocketId) return;
        if (typingUsers.has(userId)) {
          const userTyping = typingUsers.get(userId);
          userTyping[conversationId] = false;
          if (userTyping[`${conversationId}_timeout`]) {
            clearTimeout(userTyping[`${conversationId}_timeout`]);
            delete userTyping[`${conversationId}_timeout`];
          }
        }

        io.to(receiverSocketId).emit("user_typing", {
          userId,
          conversationId,
          isTyping: false,
        });
      } catch (error) {
        console.log(error);
      }
    });

    // add reaction
    socket.on("add_reaction", async ({ messageId, emoji, reactionUserId }) => {
      try {
        const message = await Message.findById(messageId);
        if (!message) return;

        const existingIndex = message.reactions.findIndex(
          (r) => r.user.toString() === reactionUserId,
        );

        if (existingIndex > -1) {
          const existing = message.reactions[existingIndex];
          if (existing.emoji === emoji) {
            message.reactions.splice(existingIndex, 1);
          } else {
            message.reactions[existingIndex].emoji = emoji;
          }
        } else {
          message.reactions.push({ user: reactionUserId, emoji });
        }

        await message.save();

        const populatedMessage = await Message.findById(messageId)
          .populate("sender", "userName profilePicture")
          .populate("receiver", "userName profilePicture")
          .populate("reactions.user", "userName");

        const reactionUpdated = {
          messageId,
          reactions: populatedMessage.reactions,
        };

        const senderSocketId = onlineUsers.get(
          populatedMessage.sender._id.toString(),
        );
        const receiverSocketId = onlineUsers.get(
          populatedMessage.receiver._id.toString(),
        );

        if (senderSocketId) {
          io.to(senderSocketId).emit("reaction_update", reactionUpdated);
        }
        if (receiverSocketId) {
          io.to(receiverSocketId).emit("reaction_update", reactionUpdated);
        }
      } catch (error) {
        console.error(error);
      }
    });

    // handle user disconnected
    const handleDisconnected = async () => {
      if (!userId) return;
      try {
        onlineUsers.delete(userId);

        if (typingUsers.has(userId)) {
          const userTyping = typingUsers.get(userId);
          Object.keys(userTyping).forEach((key) => {
            if (key.endsWith("_timeout")) clearTimeout(userTyping[key]);
          });

          typingUsers.delete(userId);
        }

        await User.findByIdAndUpdate(userId, {
          isOnline: false,
          lastSeen: new Date(),
        });

        io.emit("user_status", {
          userId,
          isOnline: false,
          lastSeen: new Date(),
        });

        socket.leave(userId);
        console.log(`user ${userId} disconnected`);
      } catch (error) {
        console.error(error);
      }
    };

    socket.on("disconnect", handleDisconnected);
  });

  io.socketUserMap = onlineUsers;
  return io;
};


export default initializeSocket