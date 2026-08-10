import response from "../utils/responseHandler.js";
import { uploadFileToCloudinary } from "../config/cloudinary.js";
import Status from "../models/Status.js";

// Create status
const createStatus = async (req, res) => {
  try {
    const { content, contentType } = req.body;
    const file = req.file;
    const userId = req.user.userId;

    let mediaUrl = null;
    let finalContentType = contentType || "text";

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

      mediaUrl = uploadToCloudinary?.secure_url;

      if (file.mimetype.startsWith("video")) {
        finalContentType = "video";
      } else {
        finalContentType = "image";
      }
    } else if (content?.trim()) {
      finalContentType = "text";
    } else {
      return response(res, 400, "Invalid message");
    }

    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24);

    let status = new Status({
      user: userId,
      content,
      mediaUrl,
      contentType: finalContentType,
      expiresAt: expiresAt,
    });

    await status.save();

    const populatedStatus = await Status.findById(status._id)
      .populate("user", "userName profilePicture")
      .populate("viewers", "userName profilePicture");

    // Emit socket
    if (req.io && req.socketUserMap) {
      // Broadcast to all user except the creator
      for (const [connectedUserId, socketId] of req.socketUserMap) {
        if (connectedUserId !== userId) {
          req.io.to(socketId).emit("new_status", populatedStatus);
        }
      }
    }

    return response(res, 200, "Status created successfully", populatedStatus);
  } catch (error) {
    console.log(error);
    response(res, 500, "Internal server error");
  }
};

// Get status
const getStatus = async (req, res) => {
  try {
    const statuses = await Status.find({
      expiresAt: { $gt: Date.now() },
    })
      .populate("user", "userName profilePicture")
      .populate("viewers", "userName profilePicture");

    return response(res, "Status retrieved successfully", statuses);
  } catch (error) {
    console.log(error);
    response(res, 500, "Internal server error");
  }
};

// View status
const viewStatus = async (req, res) => {
  try {
    const { statusId } = req.params;
    const userId = req.user.userId;

    let status = await Status.findById(statusId);
    if (!status) return response(res, 404, "Status not found");

    if (!status.viewers.includes(userId)) {
      status.viewers.push(userId);
      await status.save();

      const updateStatus = await Status.findById(userId)
        .populate("user", "userName profilePicture")
        .populate("viewers", "userName profilePicture");

      // Emit socket
      if (req.io && req.socketUserMap) {
        const statusOwnerSocketId = req.socketUserMap.get(
          status.user._id.toString(),
        );
        if (statusOwnerSocketId) {
          const viewData = {
            statusId,
            viewerId: userId,
            totalViewers: updateStatus.viewers.length,
            viewers: updateStatus.viewers,
          };
        } else {
          console.log("Status owner not connected");
        }
        res.io.to(statusOwnerSocketId).emit("status_viewed", viewData);
      }
    } else {
      console.log("user already viewed the status");
    }

    return response(res, 200, "Status viewed successfully");
  } catch (error) {
    console.log(error);
    response(res, 500, "Internal server error");
  }
};

// Delete status
const deleteStatus = async (req, res) => {
  try {
    const { statusId } = req.params;
    const userId = req.user.userId;

    let status = await Status.findById(statusId);
    if (!status) return response(res, 404, "Status not found");

    if (userId.toString() !== status.user.toString()) {
      return response(res, 400, "Not authorized to delete status");
    }

    await status.deleteOne();

    // Emit socket
    if (req.io && req.socketUserMap) {
      for (const [connectedUserId, socketId] of req.socketUserMap) {
        if (connectedUserId !== userId) {
          req.io.to(socketId).emit("status_deleted", statusId);
        }
      }
    }

    return response(res, 200, "Status deleted successfully");
  } catch (error) {
    console.log(er);
    response(res, 500, "Internal server error");
  }
};

export { createStatus, getStatus, viewStatus, deleteStatus };
