import jwt from "jsonwebtoken";

/**
 * Signs a bounded JWT access token using JWT_KEY.
 */
const generateToken = (payload) => {
  const secret = process.env.JWT_KEY;
  if (!secret) {
    throw new Error("JWT_KEY environment variable is not configured");
  }

  return jwt.sign(payload, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || "2d",
  });
};

export default generateToken;
