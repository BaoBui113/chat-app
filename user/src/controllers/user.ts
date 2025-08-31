import dotenv from "dotenv";
import type { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { publicQueue } from "../config/rabbitmq.js";
import { redisClient } from "../config/redis.js";
import type { AuthenticatedRequest } from "../middleware/auth.js";
import User from "../model/User.js";
dotenv.config();
export const loginUser = async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    const rateLimitKey = `otp:ratelimit:${email}`;
    const client = redisClient();
    const rateLimit = client ? await client.get(rateLimitKey) : undefined;
    if (rateLimit) {
      res.status(429).json({ message: "Too many requests" });
      return;
    }
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpKey = `otp:${email}`;
    await client?.set(otpKey, otp, { EX: 300 });
    await client?.set(rateLimitKey, "true", { EX: 60 });
    const message = {
      to: email,
      subject: "Your OTP Code",
      body: `Your OTP code is ${otp}. It is valid for 5 minutes.`,
    };
    publicQueue<{
      to: string;
      subject: string;
      body: string;
    }>("send-otp", message);
    res.status(200).json({ message: "OTP sent to email" });
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
};

export const verifyUser = async (req: Request, res: Response) => {
  try {
    const { email, otp } = req.body;
    const client = redisClient();
    if (!email || !otp) {
      return res.status(400).json({ message: "Email and OTP are required" });
    }
    const otpKey = `otp:${email}`;
    const storedOtp = await client?.get(otpKey);
    if (storedOtp !== otp || !storedOtp) {
      return res.status(400).json({ message: "Invalid OTP" });
    }
    await client?.del(otpKey);
    let user = await User.findOne({ email });
    if (!user) {
      const name = email.slice(0, email.indexOf("@"));
      user = new User({ email, name });
      await user.save();
    }
    const token = generateToken({
      email: user.email,
      name: user.name,
      _id: user._id.toString(),
    });
    res.status(200).json({
      message: "OTP verified successfully",
      data: {
        email: user.email,
        name: user.name,
        _id: user._id.toString(),
        token,
      },
    });
  } catch (error) {
    console.log("In ra error", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};
export const generateToken = (user: {
  email: string;
  name: string;
  _id: string;
}) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not defined");
  const token = jwt.sign(
    { email: user.email, name: user.name, _id: user._id },
    secret,
    {
      expiresIn: "1d",
    }
  );
  return token;
};
export const myProfile = (req: AuthenticatedRequest, res: Response) => {
  res.status(200).json({ user: req.user });
};

export const getAllUsers = async (req: Request, res: Response) => {
  try {
    const users = await User.find();
    res.status(200).json({ users });
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getDetailUser = async (req: Request, res: Response) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.status(200).json({ user });
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
};
