import crypto from "crypto";
import Joi from "joi";
import bcrypt from "bcrypt";
import User from "../models/user.model.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import generateToken from "../utils/generateToken.js";
import { sendEmail } from "../services/email.service.js";

const sha256 = (value) => crypto.createHash("sha256").update(value).digest("hex");

const registerSchema = Joi.object({
  username: Joi.string()
    .trim()
    .lowercase()
    .pattern(/^[a-z0-9._]+$/)
    .min(3)
    .max(30)
    .required()
    .messages({
      "string.pattern.base": "Username can only contain letters, numbers, dots, and underscores",
    }),
  email: Joi.string().trim().lowercase().email().required(),
  password: Joi.string().min(8).max(64).required(),
}).options({ stripUnknown: true });

const loginSchema = Joi.object({
  identifier: Joi.string().trim().lowercase().required(),
  password: Joi.string().min(8).max(64).required(),
}).options({ stripUnknown: true });

const requestResetSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required(),
}).options({ stripUnknown: true });

const resetPasswordSchema = Joi.object({
  resetToken: Joi.string().trim().required(),
  newPassword: Joi.string().min(8).max(64).required(),
}).options({ stripUnknown: true });

// POST /api/v1/users/register
export const registerUser = asyncHandler(async (req, res) => {
  const { error, value } = registerSchema.validate(req.body || {});
  if (error) throw new ApiError(400, error.details[0].message);

  const { username, email, password } = value;

  const existing = await User.findOne({ $or: [{ username }, { email }] })
    .select("username email")
    .lean();

  if (existing) {
    const msg =
      existing.username === username
        ? "Username is already taken"
        : "Email is already registered";
    throw new ApiError(409, msg);
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const newUser = await User.create({ username, email, password: hashedPassword });

  const token = generateToken({ _id: newUser._id, username: newUser.username });

  return res.status(201).json(
    new ApiResponse(
      201,
      {
        token,
        user: { _id: newUser._id, username: newUser.username, email: newUser.email },
      },
      "Account created successfully",
    ),
  );
});

// POST /api/v1/users/login
export const loginUser = asyncHandler(async (req, res) => {
  const { error, value } = loginSchema.validate(req.body || {});
  if (error) throw new ApiError(400, error.details[0].message);

  const { identifier, password } = value;
  const user = await User.findOne({
    $or: [{ username: identifier }, { email: identifier }],
  }).select("+password");

  if (!user) throw new ApiError(401, "Invalid credentials");

  const validPassword = await bcrypt.compare(password, user.password);
  if (!validPassword) throw new ApiError(401, "Invalid credentials");

  if (user.accountStatus !== "active") {
    throw new ApiError(403, `Account is ${user.accountStatus}. Contact support.`);
  }

  const token = generateToken({ _id: user._id, username: user.username });
  return res.status(200).json(new ApiResponse(200, { token }, "Login successful"));
});

// GET /api/v1/users/me
export const getCurrentUser = asyncHandler(async (req, res) => {
  return res
    .status(200)
    .json(new ApiResponse(200, req.user, "Current user fetched successfully"));
});

// POST /api/v1/users/request-password-reset
export const requestPasswordReset = asyncHandler(async (req, res) => {
  const { error, value } = requestResetSchema.validate(req.body || {});
  if (error) throw new ApiError(400, error.details[0].message);

  const user = await User.findOne({ email: value.email });

  // Anti-enumeration: always return 200 even if the email is not registered
  if (user && user.accountStatus === "active") {
    const rawToken = crypto.randomBytes(32).toString("hex");
    user.resetTokenHash = sha256(rawToken);
    user.resetTokenExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${process.env.FRONTEND_URL || "http://localhost:5173"}/reset-password?token=${rawToken}`;

    await sendEmail({
      to: user.email,
      subject: "Reset your Linkify password (expires in 15 minutes)",
      text: `Click this link to reset your password: ${resetUrl}`,
      html: `<p>Click below to reset your Linkify password (valid for 15 minutes):</p>
             <p><a href="${resetUrl}">Reset Password</a></p>`,
    });
  }

  return res.status(200).json(
    new ApiResponse(
      200,
      null,
      "If an account with that email exists, a password reset link has been sent.",
    ),
  );
});

// POST /api/v1/users/reset-password
export const resetPassword = asyncHandler(async (req, res) => {
  const { error, value } = resetPasswordSchema.validate(req.body || {});
  if (error) throw new ApiError(400, error.details[0].message);

  const tokenHash = sha256(value.resetToken);
  const user = await User.findOne({
    resetTokenHash: tokenHash,
    resetTokenExpires: { $gt: new Date() },
  }).select("+resetTokenHash +resetTokenExpires");

  if (!user) {
    throw new ApiError(400, "Invalid or expired password reset token");
  }

  user.password = await bcrypt.hash(value.newPassword, 10);
  user.resetTokenHash = undefined;
  user.resetTokenExpires = undefined;
  await user.save();

  return res
    .status(200)
    .json(new ApiResponse(200, null, "Password reset successfully"));
});
