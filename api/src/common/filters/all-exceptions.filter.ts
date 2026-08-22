import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Request, Response } from 'express';

/** One error shape for the whole API, so the frontend has a single thing to parse. */
interface ErrorEnvelope {
  statusCode: number;
  /** Stable machine-readable code, e.g. 'NOT_FOUND'. Safe to branch on. */
  error: string;
  /** Human-readable. May be an array for validation failures. */
  message: string | string[];
  path: string;
  timestamp: string;
}

/**
 * Global exception filter.
 *
 * Beyond formatting, this exists to stop Prisma errors reaching the client
 * raw — their messages quote table names, column names and constraint
 * definitions, which is both a schema leak and useless to a reader. Known
 * Prisma codes are translated to proper HTTP responses; anything unrecognised
 * becomes a generic 500 and the real detail goes to the server log only.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('ExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const { status, error, message } = this.translate(exception);

    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(
        `${request.method} ${request.url} -> ${status}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    const envelope: ErrorEnvelope = {
      statusCode: status,
      error,
      message,
      path: request.url,
      timestamp: new Date().toISOString(),
    };

    response.status(status).json(envelope);
  }

  private translate(exception: unknown): {
    status: number;
    error: string;
    message: string | string[];
  } {
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      // ValidationPipe puts its field errors in `message` as an array — keep
      // that intact so forms can map errors back to inputs.
      const message =
        typeof body === 'string'
          ? body
          : ((body as { message?: string | string[] }).message ?? exception.message);
      return { status, error: this.codeFor(status), message };
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      switch (exception.code) {
        case 'P2002':
          return {
            status: HttpStatus.CONFLICT,
            error: 'CONFLICT',
            message: 'A record with these values already exists.',
          };
        case 'P2025':
          return {
            status: HttpStatus.NOT_FOUND,
            error: 'NOT_FOUND',
            message: 'The requested record does not exist.',
          };
        case 'P2003':
          return {
            status: HttpStatus.BAD_REQUEST,
            error: 'BAD_REQUEST',
            message: 'Referenced record does not exist.',
          };
      }
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      error: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred.',
    };
  }

  private codeFor(status: number): string {
    return (
      {
        400: 'BAD_REQUEST',
        401: 'UNAUTHORIZED',
        403: 'FORBIDDEN',
        404: 'NOT_FOUND',
        409: 'CONFLICT',
        422: 'UNPROCESSABLE',
        429: 'RATE_LIMITED',
      }[status] ?? 'ERROR'
    );
  }
}
