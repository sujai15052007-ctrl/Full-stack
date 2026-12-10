import Activity from "../models/Activity.js";

export async function recordActivity(io, actorId, action, subject) {
  const activity = await Activity.create({ actor: actorId, action, subject });
  await activity.populate("actor", "name initials color");
  const result = activity.toObject();
  io?.to("workspace").emit("workspace_activity", result);
  return result;
}
