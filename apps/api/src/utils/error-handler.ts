import type { FastifyError, FastifyReply, FastifyRequest } from "fastify";
import { ZodError } from "zod";

export async function errorHandler(
  error: FastifyError | Error,
  request: FastifyRequest,
  reply: FastifyReply,
) {
  if (error instanceof ZodError) {
    return reply.code(400).send({
      error: "Validation error",
      details: error.issues,
    });
  }

  if ("statusCode" in error && error.statusCode && error.statusCode < 500) {
    return reply.code(error.statusCode).send({ error: "Request rejected" });
  }

  request.log.error({ errorType: error.name }, "Request failed");
  return reply.code(500).send({
    error: "Internal server error",
  });
}
