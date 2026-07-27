import express from "express";
import {
  sendOtp,
  verifyOtp,
  updateProfile,
} from "../controllers/authController.js";
import {
  authMiddleware,
  checkAuthenticated,
  logout,
} from "../middleware/authMiddleware.js";
import { multerMiddleware } from "../config/cloudinary.js";

const router = express.Router();

// Routes
router.post("/send-otp", sendOtp);
router.post("/verify-otp", verifyOtp);
router.get("/logout", logout);

// Protected Routes
router.put("/update-profile", authMiddleware, multerMiddleware, updateProfile);
router.get("/check-auth", authMiddleware, checkAuthenticated)

export default router;
