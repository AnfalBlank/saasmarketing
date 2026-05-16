import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import type { Request, Response } from "express";

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let body: Record<string, unknown> = {
      statusCode: status,
      error: "internal_error",
      message: "Internal server error",
      path: req.url,
    };

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const resp = exception.getResponse();
      body =
        typeof resp === "string"
          ? { statusCode: status, message: resp, path: req.url }
          : { ...(resp as Record<string, unknown>), path: req.url };
    } else if (exception instanceof Error) {
      body.message = exception.message || "Internal server error";
      // Surface common DB errors so they're easier to debug from the client.
      const name = exception.name ?? "";
      if (name.includes("LibsqlError") || name.includes("SqliteError")) {
        body.error = "database_error";
      }
    }

    // Always log unexpected errors with full stack
    if (status >= 500) {
      this.logger.error(
        `${req.method} ${req.url} → ${status} :: ${body.message}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    res.status(status).json(body);
  }
}
