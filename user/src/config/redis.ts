import { createClient } from "redis";

export const redisClient = () => {
  const url = process.env.REDIS_URL;
  if (!url) {
    throw new Error("REDIS_URL is not defined");
  }
  try {
    const client = createClient({
      url,
    });
    client.connect();
    console.log("Connected to Redis");
    return client;
  } catch (error) {
    console.error("Error connecting to Redis:", error);
  }
};
