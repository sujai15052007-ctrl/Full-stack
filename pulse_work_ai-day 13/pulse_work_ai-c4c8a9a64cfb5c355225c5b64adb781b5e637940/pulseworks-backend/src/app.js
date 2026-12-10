import cors from "cors";
import express from "express";
import helmet from "helmet";
import { createOriginValidator } from "./cors.js";
import { HttpError, errorHandler, notFoundHandler } from "./middleware/errors.js";
import { requireAuth } from "./middleware/auth.js";
import authRouter from "./routes/auth.js";
import tasksRouter from "./routes/tasks.js";
import usersRouter from "./routes/users.js";
import aiRouter from "./routes/ai.js";
import messagesRouter from "./routes/messages.js";
import activityRouter from "./routes/activity.js";

const app = express();
const isOriginAllowed = createOriginValidator();

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (isOriginAllowed(origin)) {
      callback(null, true);
      return;
    }
    callback(new HttpError(403, "Origin not allowed"));
  },
  methods: ["GET", "POST", "PATCH", "DELETE"],
  allowedHeaders: ["Content-Type"],
  credentials: true,
}));
app.use(express.json({ limit: "16kb", strict: true }));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});
app.use("/api/auth", authRouter);
app.use("/api/tasks", requireAuth, tasksRouter);
app.use("/api/users", usersRouter);
app.use("/api/messages", messagesRouter);
app.use("/api/activity", activityRouter);
app.use("/api/ai", requireAuth, aiRouter);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
