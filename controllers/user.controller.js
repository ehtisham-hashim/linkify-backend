import Joi from "joi";
import bcrypt from "bcrypt";
import User from "../models/user.model.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import generateToken from "../utils/generateToken.js";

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
