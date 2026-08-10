import express from 'express'
import { authMiddleware } from "../middleware/authMiddleware.js";
import { multerMiddleware } from '../config/cloudinary.js';
import { createStatus, getStatus, viewStatus, deleteStatus } from "../controllers/statusController.js"
const router = express.Router()

// protected routes
router.post("/", authMiddleware, multerMiddleware, createStatus)
router.get("/", authMiddleware, getStatus)

router.put("/:statusId/view", authMiddleware, viewStatus)
router.delete("/:statusId", authMiddleware, deleteStatus)


export default router