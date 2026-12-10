import { Server } from "socket.io";
import Message from "./models/Message.js";
import User from "./models/User.js";
import { tokenCookieName, verifyAuthToken } from "./auth.js";
import { createOriginValidator } from "./cors.js";
import { recordActivity } from "./services/activity.js";
import { createActivitySchema, sendMessageSchema } from "./validation.js";

function getCookieValue(header, name) {
  return header?.split(";").map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`))
    ?.slice(name.length + 1);
}

function getAcknowledgementError(error) {
  if (error.name === "ZodError") return "Invalid realtime event";
  if (Number.isInteger(error.status) && error.status < 500) return error.message;
  console.error(error);
  return "Realtime request failed";
}

export function attachRealtime(server) {
  const isOriginAllowed = createOriginValidator();
  const io = new Server(server, {
    cors: {
      origin(origin, callback) {
        if (isOriginAllowed(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error("Origin not allowed"));
      },
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token = getCookieValue(socket.handshake.headers.cookie, tokenCookieName);
      if (!token) {
        next(new Error("Authentication required"));
        return;
      }
      const { userId } = verifyAuthToken(token);
      const user = await User.findById(userId).select("_id name initials color");
      if (!user) {
        next(new Error("Authentication required"));
        return;
      }
      socket.data.user = user;
      next();
    } catch (error) {
      next(error);
    }
  });

  io.on("connection", (socket) => {
    socket.join("workspace");
    socket.join(`user:${socket.data.user._id}`);

    socket.on("workspace_activity", async (payload, acknowledge = () => {}) => {
      try {
        const input = createActivitySchema.parse(payload);
        const activity = await recordActivity(io, socket.data.user._id, input.action, input.subject);
        acknowledge({ success: true, activity });
      } catch (error) {
        acknowledge({ success: false, message: getAcknowledgementError(error) });
      }
    });

    socket.on("send_message", async (payload, acknowledge = () => {}) => {
      try {
        const input = sendMessageSchema.parse(payload);
        if (String(socket.data.user._id) === input.receiverId) {
          acknowledge({ success: false, message: "You cannot message yourself" });
          return;
        }
        const receiverExists = await User.exists({ _id: input.receiverId });
        if (!receiverExists) {
          acknowledge({ success: false, message: "Recipient not found" });
          return;
        }

        const message = await Message.create({
          sender: socket.data.user._id,
          receiver: input.receiverId,
          content: input.content,
        });
        await message.populate([
          { path: "sender", select: "name initials color" },
          { path: "receiver", select: "name initials color" },
        ]);
        const result = message.toObject();
        io.to(`user:${input.receiverId}`).emit("message_notification", result);
        acknowledge({ success: true, message: result });
      } catch (error) {
        acknowledge({ success: false, message: getAcknowledgementError(error) });
      }
    });
  });

  return io;
}
