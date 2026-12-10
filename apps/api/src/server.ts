import Fastify from "fastify";
import cors from "@fastify/cors";
import { registerAdminRoutes } from "./routes/admin.js";
import { registerAuthRoutes } from "./routes/auth.js";
import { registerBonusRoutes } from "./routes/bonuses.js";
import { registerCashRoutes } from "./routes/cash.js";
import { registerDashboardRoutes } from "./routes/dashboard.js";
import { registerDevRoutes } from "./routes/dev.js";
import { registerKosRoutes } from "./routes/kos.js";
import { registerLandingRoutes } from "./routes/landing.js";
import { registerPaymentRoutes } from "./routes/payments.js";
import { registerRoomRoutes } from "./routes/rooms.js";
import { registerSubscriptionRoutes } from "./routes/subscriptions.js";

export async function buildServer() {
  const app = Fastify({
    logger: true,
  });

  await app.register(cors, {
    origin: true,
    credentials: true,
  });

  app.setErrorHandler((error, _request, reply) => {
    app.log.error(error);
    const statusCode =
      typeof (error as { statusCode?: unknown }).statusCode === "number"
        ? ((error as { statusCode: number }).statusCode)
        : 500;
    if (statusCode >= 500) {
      return reply.status(500).send({
        error: "Terjadi gangguan sementara pada sistem. Silakan coba muat ulang beberapa saat lagi.",
      });
    }
    const message = error instanceof Error ? error.message : "";
    return reply.status(statusCode).send({
      error: message || "Permintaan belum dapat diproses. Silakan periksa kembali isian Anda.",
    });
  });

  await registerAuthRoutes(app);
  await registerAdminRoutes(app);
  await registerDashboardRoutes(app);
  await registerKosRoutes(app);
  await registerRoomRoutes(app);
  await registerPaymentRoutes(app);
  await registerCashRoutes(app);
  await registerSubscriptionRoutes(app);
  await registerBonusRoutes(app);
  await registerLandingRoutes(app);
  await registerDevRoutes(app);

  return app;
}
