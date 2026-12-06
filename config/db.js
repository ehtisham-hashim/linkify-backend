import mongoose from "mongoose";

/**
 * Connects to MongoDB using the DB environment variable.
 */
const connectDB = async () => {
  const uri = process.env.DB;
  if (!uri) {
    throw new Error("DB environment variable is not configured");
  }

  const conn = await mongoose.connect(uri);
  console.log(`MongoDB connected: ${conn.connection.host}`);
};

export default connectDB;
