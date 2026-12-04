
import express from "express";
import rateLimit from "express-rate-limit";

import {
  signup,
  verifyOTP,
  resendOTP,
  createPassword,
  login,
  getMe,
  logout
} from "../controllers/authController.js";

import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please try again later."
  }
});

router.post("/signup", authLimiter, signup);
router.post("/verify-otp", authLimiter, verifyOTP);
router.post("/resend-otp", authLimiter, resendOTP);
router.post("/create-password", authLimiter, createPassword);
router.post("/login", authLimiter, login);

router.get("/me", authMiddleware, getMe);
router.post("/logout", authMiddleware, logout);

export default router;
