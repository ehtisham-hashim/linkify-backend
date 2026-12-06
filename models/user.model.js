import mongoose, { Schema } from "mongoose";

const userSchema = new Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      minlength: 3,
      maxlength: 30,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
    profileName: { type: String, trim: true, maxlength: 60 },
    bio: { type: String, trim: true, maxlength: 150 },
    accountStatus: {
      type: String,
      enum: ["active", "disabled", "banned"],
      default: "active",
    },
    isVerified: { type: Boolean, default: false },
    isPrivate: { type: Boolean, default: false },
    gender: {
      type: String,
      enum: ["male", "female", "non-binary", "prefer not to say"],
    },
    phoneNumber: { type: String, trim: true },

    // Password reset (SHA-256 hash only — wired in Step 3)
    resetTokenHash: { type: String, select: false },
    resetTokenExpires: { type: Date, select: false },

    // Social graph references (wired in Step 5)
    followers: [{ type: Schema.Types.ObjectId, ref: "User" }],
    following: [{ type: Schema.Types.ObjectId, ref: "User" }],
    followRequests: [{ type: Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true },
);

const User = mongoose.model("User", userSchema);
export default User;
