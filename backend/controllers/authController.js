import User from "../models/User.js";
import response from "../utils/responseHandler.js";
import generateToken from "../utils/generateToken.js";
import generateOtp from "../utils/otpGenerator.js";
import {
  sendOtpToPhoneNumber,
  verifyOtpOfPhoneNumber,
} from "../services/twilio.js";
import sendOtpToEmail from "../services/nodemailer.js";
import { uploadFileToCloudinary } from "../config/cloudinary.js";

// Send Otp
const sendOtp = async (req, res) => {
  const { email, phoneNumber, countryCode } = req.body;
  const otp = generateOtp();
  const expiry = new Date(Date.now() + 1000 * 60 * 5);
  let user;

  try {
    if (email) {
      user = await User.findOne({ email });
      if (!user) {
        user = new User({ email });
      }

      user.emailOtp = otp;
      user.emailOtpExpiry = expiry;
      await user.save();
      await sendOtpToEmail(email, otp);
      return response(res, 200, "Otp sent to your email", { user });
    }

    if (!phoneNumber || !countryCode) {
      return response(res, 400, "Phone number and country code is required");
    }

    const fullPhoneNumber = `+${countryCode}${phoneNumber}`;

    user = await User.findOne({ phoneNumber, countryCode });
    if (!user) {
      user = new User({ phoneNumber, countryCode });
    }

    await user.save();
    await sendOtpToPhoneNumber(fullPhoneNumber);
    return response(res, 200, "Otp sent to your phone number", { user });
  } catch (error) {
    console.log(error);
  }
};

// Verify Otp
const verifyOtp = async (req, res) => {
  const { email, phoneNumber, countryCode, otp } = req.body;
  if (!otp) {
    return response(res, 400, "Otp is required");
  }
  let user;

  try {
    if (email) {
      user = await User.findOne({ email });
      if (!user) {
        return response(res, 404, "User not found");
      }

      const now = new Date();
      if (
        !user.emailOtp ||
        String(user.emailOtp) !== String(otp) ||
        now > user.emailOtpExpiry
      ) {
        return response(res, 400, "Invalid or expired otp");
      }

      user.isVerified = true;
      user.emailOtp = null;
      user.emailOtpExpiry = null;
    } else {
      if (!phoneNumber || !countryCode) {
        return response(res, 400, "Phone number and country code is required");
      }
      user = await User.findOne({ phoneNumber, countryCode });
      if (!user) {
        return response(res, 404, "User not found");
      }
      const fullPhoneNumber = `+${countryCode}${phoneNumber}`;
      const twilioOtpVerify = await verifyOtpOfPhoneNumber(
        fullPhoneNumber,
        otp,
      );
      if (twilioOtpVerify.status !== "approved") {
        return response(res, 400, "Invalid otp");
      }

      user.isVerified = true;
    }

    await user.save();
    const token = generateToken(user._id);
    res.cookie("auth_token", token, {
      httpOnly: true,
      maxAge: 1000 * 60 * 60 * 24 * 365,
    });

    return response(res, 200, "Otp verified successfully", { user });
  } catch (error) {
    console.log(error);
    response(res, 500, "Internal server error");
  }
};

// Update profile
const updateProfile = async (req, res) => {
  const { userName, about, agreed, profilePicture } = req.body;
  const file = req.file;
  const userId = req.user.userId;
  let user;

  try {
    user = await User.findById(userId);
    if (!user) {
      return response(res, 404, "User not found");
    }

    if (file) {
      const cloudinaryResponse = await uploadFileToCloudinary(file);
      if (!cloudinaryResponse.secure_url) {
        return response(res, 400, "Failed to upload file");
      }
      user.profilePicture = cloudinaryResponse.secure_url;
    } else if (profilePicture !== undefined) {
      user.profilePicture = profilePicture;
    }

    if (userName !== undefined) {
      user.userName = userName;
    }

    if (about !== undefined) {
      user.about = about;
    }

    if (agreed !== undefined) {
      user.agreed = agreed;
    }

    await user.save()

    return response(res, 200, "Profile updated successfully", { user });
  } catch (error) {
    console.log(error);
    response(res, 500, "Internal server error");
  }
};

export { sendOtp, verifyOtp, updateProfile };
