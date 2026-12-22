import type { Response } from 'express';
import type { ErrorCode, ErrorDetail } from './http-error.js';
import type { PaginationMeta } from './pagination.js';

export interface ErrorPayload {
  code: ErrorCode;
  message: string;
  details?: ErrorDetail[];
}

export function sendSuccess<T>(res: Response, data: T, statusCode = 200): void {
  res.status(statusCode).json({ data });
}

export function sendList<T>(res: Response, data: T[], meta: PaginationMeta, statusCode = 200): void {
  res.status(statusCode).json({ data, meta });
}

export function sendError(res: Response, statusCode: number, error: ErrorPayload, requestId: string): void {
  res.status(statusCode).json({ error, requestId });
}
