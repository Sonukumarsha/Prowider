import { connectToDatabase } from "@/lib/db";
import { Notification } from "@/lib/models";
import { broadcastDashboardUpdate } from "@/lib/realtime";

const MAX_BACKOFF_MS = 60 * 60 * 1000;

export async function deliverNotification(notificationId: string): Promise<void> {
  await connectToDatabase();
  const notification = await Notification.findOneAndUpdate(
    {
      _id: notificationId,
      status: { $in: ["pending", "failed"] },
      attempts: { $lt: 8 },
      nextAttemptAt: { $lte: new Date() },
    },
    {
      $set: { status: "processing" },
      $inc: { attempts: 1 },
    },
    { new: true },
  ).exec();
  if (!notification) return;

  try {
    const webhookUrl = process.env.NOTIFICATION_WEBHOOK_URL;
    if (!webhookUrl) {
      throw new Error("NOTIFICATION_WEBHOOK_URL is not configured.");
    }

    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(notification.payload),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      throw new Error(`Notification endpoint returned HTTP ${response.status}.`);
    }

    await Notification.updateOne(
      { _id: notification._id, status: "processing" },
      { $set: { status: "sent", sentAt: new Date(), lastError: null } },
    );
    broadcastDashboardUpdate();
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown delivery error.";
    const delay = Math.min(
      1000 * 2 ** Math.max(notification.attempts - 1, 0),
      MAX_BACKOFF_MS,
    );
    const exhausted = notification.attempts >= notification.maxAttempts;
    await Notification.updateOne(
      { _id: notification._id, status: "processing" },
      {
        $set: {
          status: "failed",
          lastError: message,
          nextAttemptAt: new Date(Date.now() + delay),
        },
      },
    );
    broadcastDashboardUpdate();
    console.error(`Notification ${notification._id} delivery failed: ${message}`);
    if (exhausted) {
      console.error(`Notification ${notification._id} exhausted its retry limit.`);
    }
  }
}

export async function deliverLeadNotifications(leadId: string): Promise<void> {
  await connectToDatabase();
  const notifications = await Notification.find({
    leadId,
    status: "pending",
  })
    .select("_id")
    .lean()
    .exec();
  await Promise.all(
    notifications.map(({ _id }) => deliverNotification(_id.toString())),
  );
}

export async function retryDueNotifications(limit = 100) {
  await connectToDatabase();
  const due = await Notification.find({
    status: { $in: ["pending", "failed"] },
    attempts: { $lt: 8 },
    nextAttemptAt: { $lte: new Date() },
  })
    .sort({ nextAttemptAt: 1 })
    .limit(Math.min(Math.max(limit, 1), 500))
    .select("_id")
    .lean()
    .exec();

  await Promise.all(due.map(({ _id }) => deliverNotification(_id.toString())));
  return {
    attempted: due.length,
    sent: await Notification.countDocuments({ status: "sent" }),
    failed: await Notification.countDocuments({ status: "failed" }),
  };
}
