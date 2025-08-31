import dotenv from "dotenv";
import express from "express";
import { startSendOtpConsumer } from "./consumer.js";

dotenv.config();
const app = express();
startSendOtpConsumer();
const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
