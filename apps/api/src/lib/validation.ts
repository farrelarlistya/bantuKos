import type { FastifyReply } from "fastify";
import type { ZodType, ZodTypeDef } from "zod";

export function parseBody<T>(
  schema: ZodType<T, ZodTypeDef, unknown>,
  raw: unknown,
  reply: FastifyReply
): T | null {
  const parsed = schema.safeParse(raw);
  if (parsed.success) {
    return parsed.data;
  }

  const fieldErrors: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    const key = issue.path.join(".") || "_form";
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }

  const firstMessage =
    parsed.error.issues[0]?.message ||
    "Periksa kembali isian formulir Anda lalu coba simpan ulang.";

  reply.status(400).send({
    error: firstMessage,
    fieldErrors,
  });
  return null;
}
