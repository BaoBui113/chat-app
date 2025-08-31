import amqp from "amqplib";
import dotenv from "dotenv";
import nodemailer from "nodemailer";
dotenv.config();

export const startSendOtpConsumer = async () => {
  try {
    const connection = await amqp.connect({
      protocol: "amqp",
      hostname: process.env.RABBITMQ_HOST || "localhost",
      port: Number(process.env.RABBITMQ_PORT) || 5672,
      username: process.env.RABBITMQ_USER || "guest",
      password: process.env.RABBITMQ_PASS || "guest",
    });
    const channel = await connection.createChannel();
    const queueName = "send-otp";
    await channel.assertQueue(queueName, { durable: true });
    console.log("Mail consumer is waiting for messages in queue:", queueName);
    channel.consume(queueName, async (msg) => {
      if (msg) {
        try {
          const { to, subject, body } = msg.content.toString()
            ? JSON.parse(msg.content.toString())
            : {};
          const transporter = nodemailer.createTransport({
            host: "smtp.gmail.com",
            port: 465,
            auth: {
              user: process.env.GMAIL_USER,
              pass: process.env.GMAIL_PASS,
            },
          });
          await transporter.sendMail({
            from: "Chat app",
            to,
            subject,
            text: body,
          });
          console.log(`OTP mail sent to ${to}`);
          channel.ack(msg);
        } catch (error) {
          console.error("Error sending email:", error);
        }
      }
    });
  } catch (error) {
    console.error("Error starting mail consumer:", error);
  }
};
