import mongoose from "mongoose";
import validator from "validator";

const userSchema = new mongoose.Schema(
  {
    phoneNumber: {
      type: Number,
      unique: true,
      sparse: true,
    },
    countryCode: {
      type: Number,
      sparse: true,
    },
    userName: {
      type: String,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      validate: {
        validator: function (value) {
          return validator.isEmail(value);
        },
        message: "Invalid email",
      },
    },
    emailOtp: {
      type: String,
    },
    emailOtpExpiry: {
      type: Date,
    },
    profilePicture: {
      type: String,
    },
    about: {
      type: String,
    },
    lastSeen: {
      type: Date,
    },
    isOnline: {
      type: Boolean,
      default: false
    },
    isVerified: {
      type: Boolean,
    },
    agreed: {
      type: Boolean,
    },
  },
  { timestamps: true },
);

const User = mongoose.model("User", userSchema);
export default User;
