import express from "express";
import {
  getCurrentUser,
  loginUser,
  registerUser,
} from "../controllers/user.controller.js";
import { verifyJWT } from "../middleware/auth.middleware.js";

const router = express.Router();

// Public auth routes
router.post("/register", registerUser);
router.post("/login", loginUser);

// Protected user route
router.get("/me", verifyJWT, getCurrentUser);

export default router;
