import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import connectDB from "./config/mongoDB.js";
import authRouter from "./routes/authRoute.js";
import chatRouter from "./routes/chatRoute.js";
import statusRouer from "./routes/statusRoute.js";
import { createServer } from "http";
import initializeSocket from "./services/socketService.js";

const app = express();
const PORT = process.env.PORT || 4000;

const corsObj = {
  origin: process.env.FRONTEND_URL,
  credentials: true,
};

// Database
connectDB();

// Middlewares
app.use(cors(corsObj));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Routes
app.use("/api/auth", authRouter);
app.use("/api/chat", chatRouter);
app.use("/api/status", statusRouer);

const httpServer = createServer(app);

const io = initializeSocket(httpServer);

app.use((req, res, next) => {
  req.io = io;
  req.socketUserMap = io.socketUserMap;
  next();
});

// Server
httpServer.listen(PORT, () => {
  console.log(`Server running on port: ${PORT}`);
});
