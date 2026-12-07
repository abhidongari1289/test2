import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Response } from 'express';

/**
 * Global exception filter (security rule 33, binding `errorFilter`).
 * - HttpExceptions (validation errors, 401, 409, ...) keep their status and safe message.
 * - Anything else (DB/library errors) is logged server-side with a trace id, and the client
 *   only gets a generic message plus that trace id: no SQL, stack traces or internal detail.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('ExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const message =
        typeof body === 'string' ? body : (body as { message?: string | string[] }).message ?? exception.message;
      res.status(status).json({ statusCode: status, message });
      return;
    }

    // Body-parser errors (malformed JSON, oversized body) are client mistakes, not 500s.
    const maybeStatus = (exception as { status?: number; statusCode?: number })?.status
      ?? (exception as { statusCode?: number })?.statusCode;
    if (typeof maybeStatus === 'number' && maybeStatus >= 400 && maybeStatus < 500) {
      res.status(maybeStatus).json({ statusCode: maybeStatus, message: 'Invalid request' });
      return;
    }

    const traceId = randomUUID();
    const name = exception instanceof Error ? exception.name : 'UnknownError';
    const stack = exception instanceof Error ? exception.stack : undefined;
    this.logger.error(`Unhandled ${name} (traceId=${traceId})`, stack);
    res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Something went wrong. Please try again.',
      traceId,
    });
  }
}
