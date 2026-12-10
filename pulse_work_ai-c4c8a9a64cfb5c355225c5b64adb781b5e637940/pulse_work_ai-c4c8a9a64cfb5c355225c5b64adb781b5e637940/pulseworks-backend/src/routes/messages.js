import { Router } from "express";
import Message from "../models/Message.js";
import User from "../models/User.js";
import { HttpError } from "../middleware/errors.js";
import { requireAuth } from "../middleware/auth.js";
import { idSchema } from "../validation.js";

const router = Router();
router.use(requireAuth);

router.get("/unread", async (req, res) => {
  const messages = await Message.find({ receiver: req.user._id, readAt: null })
    .populate("sender", "name initials color")
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();
  res.json({ data: messages });
});

router.patch("/read", async (req, res) => {
  await Message.updateMany(
    { receiver: req.user._id, readAt: null },
    { $set: { readAt: new Date() } },
  );
  res.status(204).end();
});

router.patch("/:userId/read", async (req, res) => {
  const senderId = idSchema.parse(req.params.userId);
  await Message.updateMany(
    { sender: senderId, receiver: req.user._id, readAt: null },
    { $set: { readAt: new Date() } },
  );
  res.status(204).end();
});

router.get("/", async (req, res) => {
  const otherUserId = idSchema.parse(req.query.with);
  if (!(await User.exists({ _id: otherUserId }))) throw new HttpError(404, "User not found");

  const messages = await Message.find({
    $or: [
      { sender: req.user._id, receiver: otherUserId },
      { sender: otherUserId, receiver: req.user._id },
    ],
  })
    .populate("sender", "name initials color")
    .populate("receiver", "name initials color")
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  res.json({ data: messages.reverse() });
});

export default router;
