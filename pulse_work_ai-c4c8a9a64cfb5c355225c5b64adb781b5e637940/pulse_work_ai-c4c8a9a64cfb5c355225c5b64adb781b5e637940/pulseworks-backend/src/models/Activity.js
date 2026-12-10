import mongoose from "mongoose";

const activitySchema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    action: {
      type: String,
      enum: ["created", "updated", "completed", "reopened", "deleted", "duplicated"],
      required: true,
    },
    subject: { type: String, required: true, trim: true, maxlength: 100 },
  },
  { timestamps: true, versionKey: false },
);

export default mongoose.model("Activity", activitySchema);
