import Fastify from "fastify";
import sensible from "@fastify/sensible";
import { parseWhatsAppCommand } from "./commands/parser.ts";

export async function buildServer() {
  const app = Fastify({ logger: true });
  await app.register(sensible);

  app.get("/health", async () => ({ ok: true }));

  app.post<{ Body: { text?: string; actor?: "aasim" | "peenaz" | "unknown" } }>("/webhooks/whatsapp/parse", async (request, reply) => {
    if (!request.body?.text) {
      return reply.badRequest("text is required");
    }
    return parseWhatsAppCommand(request.body.text, request.body.actor);
  });

  return app;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const port = Number(process.env.PORT ?? "3000");
  const app = await buildServer();
  await app.listen({ port, host: "0.0.0.0" });
}
