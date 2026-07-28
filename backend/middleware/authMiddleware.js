import jwt from "jsonwebtoken";
import response from "../utils/responseHandler.js";
import User from "../models/User.js";

// Auth Middleware
const authMiddleware = (req, res, next) => {
  try {
    const token = req.cookies.auth_token;

    if (!token) return response(res, 400, "Not authorized please login");

    const decode = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decode;
    next();
  } catch (error) {
    console.log(error);
    response(res, 500, "Internal server error");
  }
};

// Check is user logged in
const checkAuthenticated = async (req, res) => {
  try {
    const userId = req.user.userId;
    if (!userId)
      return response(res, 400, "Unauthorized please login to access our app");
    let user = await User.findById(userId);
    if (!user) return response(res, 404, "User not found");
    return response(res, 200, "User retrived and allowed to use whatsapp", {
      user,
    });
  } catch (error) {
    console.log(error);
    response(res, 500, "Internal server error");
  }
};

// User logout
const logout = (req, res) => {
  try {
    res.clearCookie("auth_token");
    return response(res, 200, "User logout successfully");
  } catch (error) {
    console.log(error);
    response(res, 500, "Internal server error");
  }
};

export { authMiddleware, checkAuthenticated, logout };
