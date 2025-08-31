import dotenv from "dotenv";
import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
dotenv.config();
export interface AuthenticatedRequest extends Request {
  user?: { email: string; name: string; _id: string } | undefined;
}
export const authenticateToken = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const token = req.headers["authorization"]?.split(" ")[1];
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error("JWT_SECRET is not defined");
    if (!token) return res.sendStatus(401);
    jwt.verify(token, secret, (err, user) => {
      if (err) return res.sendStatus(403);
      req.user = user as AuthenticatedRequest["user"];
      next();
    });
  } catch (error) {
    console.error("Error authenticating token:", error);
    res.sendStatus(500);
  }
};
