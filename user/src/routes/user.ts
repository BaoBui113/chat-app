import express from "express";
import {
  getAllUsers,
  getDetailUser,
  loginUser,
  myProfile,
  verifyUser,
} from "../controllers/user.js";
import { authenticateToken } from "../middleware/auth.js";

const router = express.Router();
router.post("/login", loginUser);
router.post("/verify", verifyUser);
router.get("/me", authenticateToken, myProfile);
router.get("/", getAllUsers);
router.get("/:id", getDetailUser);

export default router;
