
import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";

import User from "../models/User.js";

const OTP_EXPIRY_MINUTES = Number(process.env.OTP_EXPIRY_MINUTES) || 5;
const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

const hashOTP = (otp) =>
  crypto.createHash("sha256").update(otp).digest("hex");

const createOTP = () =>
  crypto.randomInt(100000, 1000000).toString();

const sendOTPEmail = async (email, otp) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    throw new Error("Email configuration is missing in .env");
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS.replace(/\s/g, "")
    }
  });

  await transporter.sendMail({
    from: `"Task Manager" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: "Your Task Manager Verification Code",
    text: `Your verification code is ${otp}. It expires in ${OTP_EXPIRY_MINUTES} minutes.`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:500px;margin:auto;padding:25px">
        <h2>Task Manager Email Verification</h2>
        <p>Your verification code is:</p>
        <h1 style="letter-spacing:8px;color:#6366f1">${otp}</h1>
        <p>This code expires in ${OTP_EXPIRY_MINUTES} minutes.</p>
        <p>If you did not request this code, you can ignore this email.</p>
      </div>
    `
  });
};

const createAuthToken = (userId) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is missing in .env");
  }

  return jwt.sign(
    { userId: userId.toString() },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
  );
};

const setAuthCookie = (res, token) => {
  res.cookie("taskmanager_token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 24 * 60 * 60 * 1000
  });
};

const safeUser = (user) => ({
  id: user._id,
  firstName: user.firstName,
  lastName: user.lastName,
  email: user.email,
  emailVerified: user.emailVerified
});

// SIGNUP
export const signup = async (req, res) => {
  try {
    const firstName = req.body.firstName?.trim();
    const lastName = req.body.lastName?.trim();
    const email = req.body.email?.trim().toLowerCase();

    if (!firstName || !lastName || !email) {
      return res.status(400).json({
        success: false,
        message: "First name, last name and email are required."
      });
    }

    if (firstName.length > 50 || lastName.length > 50) {
      return res.status(400).json({
        success: false,
        message: "Name must not exceed 50 characters."
      });
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address."
      });
    }

    let user = await User.findOne({ email }).select(
      "+otpHash +otpExpiresAt +otpAttempts +otpLastSentAt +passwordHash"
    );

    if (user?.emailVerified) {
      return res.status(409).json({
        success: false,
        message: "This email is already registered. Please login."
      });
    }

    if (
      user?.otpLastSentAt &&
      Date.now() - user.otpLastSentAt.getTime() < OTP_RESEND_COOLDOWN_MS
    ) {
      return res.status(429).json({
        success: false,
        message: "Please wait one minute before requesting another OTP."
      });
    }

    const otp = createOTP();

    if (!user) {
      user = new User({
        firstName,
        lastName,
        email,
        emailVerified: false
      });
    } else {
      user.firstName = firstName;
      user.lastName = lastName;
    }

    user.otpHash = hashOTP(otp);
    user.otpExpiresAt = new Date(
      Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000
    );
    user.otpAttempts = 0;
    user.otpLastSentAt = new Date();

    await user.save();

    try {
      await sendOTPEmail(email, otp);
    } catch (mailError) {
      console.error("OTP email error:", mailError.message);

      user.otpHash = undefined;
      user.otpExpiresAt = undefined;
      user.otpAttempts = 0;
      user.otpLastSentAt = undefined;
      await user.save();

      return res.status(500).json({
        success: false,
        message: "Could not send verification email. Please try again."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Verification OTP sent to your email."
    });
  } catch (error) {
    console.error("Signup error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Signup failed. Please try again."
    });
  }
};

// VERIFY OTP
export const verifyOTP = async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const otp = String(req.body.otp || "").trim();

    if (!email || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        success: false,
        message: "Enter your email and valid 6-digit OTP."
      });
    }

    const user = await User.findOne({ email }).select(
      "+otpHash +otpExpiresAt +otpAttempts"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Signup not found. Please sign up again."
      });
    }

    if (user.emailVerified) {
      return res.status(400).json({
        success: false,
        message: "Email is already verified."
      });
    }

    if (!user.otpHash || !user.otpExpiresAt) {
      return res.status(400).json({
        success: false,
        message: "Please request a new OTP."
      });
    }

    if (user.otpExpiresAt.getTime() < Date.now()) {
      user.otpHash = undefined;
      user.otpExpiresAt = undefined;
      user.otpAttempts = 0;
      await user.save();

      return res.status(400).json({
        success: false,
        message: "OTP has expired. Please request a new one."
      });
    }

    if ((user.otpAttempts || 0) >= MAX_OTP_ATTEMPTS) {
      user.otpHash = undefined;
      user.otpExpiresAt = undefined;
      user.otpAttempts = 0;
      await user.save();

      return res.status(429).json({
        success: false,
        message: "Too many incorrect attempts. Please request a new OTP."
      });
    }

    const submittedHash = hashOTP(otp);

    if (submittedHash !== user.otpHash) {
      user.otpAttempts = (user.otpAttempts || 0) + 1;
      await user.save();

      return res.status(400).json({
        success: false,
        message: "Incorrect OTP. Please try again."
      });
    }

    user.emailVerified = true;
    user.otpHash = undefined;
    user.otpExpiresAt = undefined;
    user.otpAttempts = 0;

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Email verified successfully."
    });
  } catch (error) {
    console.error("OTP verification error:", error.message);

    return res.status(500).json({
      success: false,
      message: "OTP verification failed."
    });
  }
};

// RESEND OTP
export const resendOTP = async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required."
      });
    }

    const user = await User.findOne({ email }).select(
      "+otpHash +otpExpiresAt +otpAttempts +otpLastSentAt"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Signup not found. Please sign up again."
      });
    }

    if (user.emailVerified) {
      return res.status(400).json({
        success: false,
        message: "Email is already verified."
      });
    }

    if (
      user.otpLastSentAt &&
      Date.now() - user.otpLastSentAt.getTime() < OTP_RESEND_COOLDOWN_MS
    ) {
      return res.status(429).json({
        success: false,
        message: "Please wait one minute before requesting another OTP."
      });
    }

    const otp = createOTP();

    user.otpHash = hashOTP(otp);
    user.otpExpiresAt = new Date(
      Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000
    );
    user.otpAttempts = 0;
    user.otpLastSentAt = new Date();

    await user.save();

    try {
      await sendOTPEmail(email, otp);
    } catch (mailError) {
      console.error("Resend OTP email error:", mailError.message);

      user.otpHash = undefined;
      user.otpExpiresAt = undefined;
      user.otpLastSentAt = undefined;
      user.otpAttempts = 0;
      await user.save();

      return res.status(500).json({
        success: false,
        message: "Could not resend OTP. Please try again."
      });
    }

    return res.status(200).json({
      success: true,
      message: "A new OTP has been sent to your email."
    });
  } catch (error) {
    console.error("Resend OTP error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not resend OTP."
    });
  }
};

// CREATE PASSWORD
export const createPassword = async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const password = req.body.password;

    if (!email || typeof password !== "string") {
      return res.status(400).json({
        success: false,
        message: "Email and password are required."
      });
    }

    if (password.length < 8 || password.length > 72) {
      return res.status(400).json({
        success: false,
        message: "Password must be between 8 and 72 characters."
      });
    }

    const user = await User.findOne({ email }).select("+passwordHash");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Account not found. Please sign up again."
      });
    }

    if (!user.emailVerified) {
      return res.status(403).json({
        success: false,
        message: "Please verify your email before creating a password."
      });
    }

    if (user.passwordHash) {
      return res.status(409).json({
        success: false,
        message: "Password has already been created. Please login."
      });
    }

    user.passwordHash = await bcrypt.hash(password, 12);
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Password created successfully. You can now login."
    });
  } catch (error) {
    console.error("Create password error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not create password."
    });
  }
};

// LOGIN
export const login = async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const password = req.body.password;

    if (!email || typeof password !== "string" || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required."
      });
    }

    const user = await User.findOne({ email }).select("+passwordHash");

    if (!user || !user.passwordHash) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    if (!user.emailVerified) {
      return res.status(403).json({
        success: false,
        message: "Please verify your email first."
      });
    }

    const passwordMatches = await bcrypt.compare(
      password,
      user.passwordHash
    );

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    const token = createAuthToken(user._id);
    setAuthCookie(res, token);

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      user: safeUser(user)
    });
  } catch (error) {
    console.error("Login error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Login failed. Please try again."
    });
  }
};

// GET CURRENT USER
export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User account not found."
      });
    }

    return res.status(200).json({
      success: true,
      user: safeUser(user)
    });
  } catch (error) {
    console.error("Get profile error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not load user profile."
    });
  }
};

// LOGOUT
export const logout = async (req, res) => {
  res.clearCookie("taskmanager_token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/"
  });

  return res.status(200).json({
    success: true,
    message: "Logged out successfully."
  });
};
