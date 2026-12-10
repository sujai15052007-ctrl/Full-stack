import "dotenv/config";
import mongoose from "mongoose";
import { createServer } from "node:http";
import app from "./app.js";
import { attachRealtime } from "./realtime.js";

const port = Number(process.env.PORT ?? 3000);
const mongoUri = process.env.MONGODB_URI;

if (!process.env.JWT_SECRET || Buffer.byteLength(process.env.JWT_SECRET) < 32) {
  throw new Error("JWT_SECRET must be configured with at least 32 bytes");
}

if (!mongoUri) {
  throw new Error("MONGODB_URI must be configured");
}

await mongoose.connect(mongoUri);
const server = createServer(app);
const io = attachRealtime(server);
app.set("io", io);
server.listen(port, () => {
  console.log(`PulseWorks API listening on port ${port}`);
});

async function shutdown(signal) {
  console.log(`${signal} received; closing PulseWorks API`);
  await new Promise((resolve) => io.close(resolve));
  await mongoose.disconnect();
}

process.once("SIGINT", () => shutdown("SIGINT").catch((error) => {
  console.error(error);
  process.exitCode = 1;
}));
process.once("SIGTERM", () => shutdown("SIGTERM").catch((error) => {
  console.error(error);
  process.exitCode = 1;
}));
