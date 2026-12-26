import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import next from "next";
import { Server } from "socket.io";

const port = Number.parseInt(process.env.PORT || "3000", 10);
const hostname = process.env.HOSTNAME || "0.0.0.0";
const development = process.env.NODE_ENV !== "production";
const notificationWorkerToken = randomBytes(32).toString("hex");
const app = next({ dev: development, hostname, port });
const handle = app.getRequestHandler();

await app.prepare();
globalThis.notificationWorkerToken = notificationWorkerToken;

const httpServer = createServer((request, response) => {
  handle(request, response);
});
const io = new Server(httpServer, {
  path: "/socket.io",
  transports: ["websocket", "polling"],
});

globalThis.socketServer = io;

io.on("connection", (socket) => {
  socket.emit("dashboard:connected");
});

httpServer.listen(port, hostname, () => {
  const browserHost = hostname === "0.0.0.0" || hostname === "::" ? "localhost" : hostname;
  console.log(`Prowider listening on http://${browserHost}:${port}`);

  const mongoUri = process.env.MONGODB_URI;
  const hasMongoConfig = Boolean(mongoUri && !/[<>]/.test(mongoUri));

  if (hasMongoConfig) {
    const retryNotifications = async () => {
      try {
        const response = await fetch(
          `http://127.0.0.1:${port}/api/test-tools/notifications/retry`,
          {
            method: "POST",
            headers: { "x-notification-worker-token": notificationWorkerToken },
            signal: AbortSignal.timeout(15000),
          },
        );
        if (!response.ok) {
          console.error(`Notification retry worker returned HTTP ${response.status}.`);
        }
      } catch (error) {
        console.error("Notification retry worker failed:", error);
      }
    };

    void retryNotifications();
    const retryTimer = setInterval(() => void retryNotifications(), 30000);
    retryTimer.unref();
  } else {
    console.warn("Automatic notification retries are disabled until MONGODB_URI is configured.");
  }
});
