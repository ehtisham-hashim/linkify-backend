import jwt from "jsonwebtoken";
import User from "../models/user.model.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

/**
 * Verifies Bearer/cookie JWT, hydrates live user, and enforces active accountStatus.
 */
export const verifyJWT = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token =
    req.cookies?.token ||
    (authHeader?.startsWith("Bearer ") ? authHeader.split(" ")[1] : null);

  if (!token) throw new ApiError(401, "Authorization token required");

  // Expected JWT errors are mapped to 401 by the global errorHandler;
  // unexpected bugs (e.g. ReferenceError) surface as 500 instead of being masked.
  const decoded = jwt.verify(token, process.env.JWT_KEY);
  const user = await User.findById(decoded._id);
  if (!user) throw new ApiError(401, "User no longer exists");

  if (user.accountStatus !== "active") {
    throw new ApiError(403, `Account is ${user.accountStatus}`);
  }

  req.user = user;
  next();
});
