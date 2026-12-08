import Fastify from "fastify";
import cors from "@fastify/cors";
import { registerAuthRoutes } from "./routes/auth.js";
import { registerCashRoutes } from "./routes/cash.js";
import { registerDashboardRoutes } from "./routes/dashboard.js";
import { registerKosRoutes } from "./routes/kos.js";
import { registerPaymentRoutes } from "./routes/payments.js";
import { registerRoomRoutes } from "./routes/rooms.js";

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
  await registerDashboardRoutes(app);
  await registerKosRoutes(app);
  await registerRoomRoutes(app);
  await registerPaymentRoutes(app);
  await registerCashRoutes(app);

  return app;
}
