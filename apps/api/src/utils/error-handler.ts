import { FastifyError, FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { ZodError } from "zod";

export async function errorHandler(
  error: FastifyError | Error,
  request: FastifyRequest,
  reply: FastifyReply,
) {
  if (error instanceof ZodError) {
    return reply.code(400).send({
      error: "Validation error",
      details: error.errors,
    });
  }

  if ("statusCode" in error) {
    return reply.code(error.statusCode).send({
      error: error.message,
    });
  }

  request.log.error(error);
  return reply.code(500).send({
    error: "Internal server error",
  });
}
