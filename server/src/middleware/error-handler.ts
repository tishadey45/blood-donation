import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { HttpError, type ErrorDetail } from '../lib/http-error.js';
import { logger } from '../lib/logger.js';
import { sendError } from '../lib/response.js';

interface BodyParserError extends Error {
  status?: number;
  type?: string;
}

function isBodyParserError(error: unknown): error is BodyParserError {
  return error instanceof Error && ('type' in error || 'status' in error) && 'body' in error;
}

function isPayloadTooLarge(error: unknown): boolean {
  return isBodyParserError(error) && (error.type === 'entity.too.large' || error.status === 413);
}

function isMalformedJson(error: unknown): boolean {
  return (
    error instanceof SyntaxError &&
    isBodyParserError(error) &&
    error.status === 400 &&
    typeof error.type === 'string' &&
    error.type.includes('entity.parse.failed')
  );
}

function zodDetails(error: z.ZodError): ErrorDetail[] {
  return error.issues.map((issue) => ({
    field: issue.path.join('.') || '(root)',
    issue: issue.message,
  }));
}

export function notFoundHandler(req: Request, res: Response): void {
  sendError(res, 404, { code: 'NOT_FOUND', message: 'Resource not found' }, req.requestId ?? 'unknown');
}

export function errorHandler(err: unknown, req: Request, res: Response, next: NextFunction): void {
  if (res.headersSent) {
    next(err);
    return;
  }

  const requestId = req.requestId ?? 'unknown';
  const log = req.log ?? logger;

  if (err instanceof HttpError) {
    const level = err.statusCode >= 500 ? 'error' : 'warn';
    log[level]({ code: err.code, statusCode: err.statusCode }, 'request failed');

    sendError(
      res,
      err.statusCode,
      { code: err.code, message: err.message, ...(err.details ? { details: err.details } : {}) },
      requestId,
    );
    return;
  }

  if (err instanceof z.ZodError) {
    log.warn({ code: 'VALIDATION_ERROR', statusCode: 400 }, 'request validation failed');
    sendError(
      res,
      400,
      { code: 'VALIDATION_ERROR', message: 'Request validation failed', details: zodDetails(err) },
      requestId,
    );
    return;
  }

  if (isPayloadTooLarge(err)) {
    log.warn({ code: 'PAYLOAD_TOO_LARGE', statusCode: 413 }, 'request rejected');
    sendError(res, 413, { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large' }, requestId);
    return;
  }

  if (isMalformedJson(err)) {
    log.warn({ code: 'VALIDATION_ERROR', statusCode: 400 }, 'malformed request body');
    sendError(res, 400, { code: 'VALIDATION_ERROR', message: 'Malformed JSON body' }, requestId);
    return;
  }

  log.error({ err }, 'unhandled error');
  sendError(res, 500, { code: 'INTERNAL_ERROR', message: 'Internal server error' }, requestId);
}
