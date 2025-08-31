import mongoose from "mongoose";

const connectDb = async () => {
  const url = process.env.MONGODB_URI;
  if (!url) {
    throw new Error("MONGODB_URI is not defined in environment variables");
  }
  try {
    await mongoose.connect(url, {
      dbName: "chatAppMicroservice",
    });
    console.log("MongoDB connected");
  } catch (error) {
    console.error("MongoDB connection error:", error);
  }
};

export default connectDb;
