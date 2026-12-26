import type { Server } from "socket.io";

declare global {
  var socketServer: Server | undefined;
  var notificationWorkerToken: string | undefined;
}

export function broadcastDashboardUpdate(): void {
  globalThis.socketServer?.emit("dashboard:update");
}
