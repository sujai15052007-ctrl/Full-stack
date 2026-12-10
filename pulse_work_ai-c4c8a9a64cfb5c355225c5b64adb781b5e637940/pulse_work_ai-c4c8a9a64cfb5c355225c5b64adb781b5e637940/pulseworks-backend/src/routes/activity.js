import { Router } from "express";
import Activity from "../models/Activity.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.get("/", requireAuth, async (_req, res) => {
  const activities = await Activity.find()
    .populate("actor", "name initials color")
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  res.json({ data: activities });
});

export default router;
