export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'EMAIL_IN_USE'
  | 'INVALID_STATE_TRANSITION'
  | 'CONFLICT'
  | 'PAYLOAD_TOO_LARGE'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR'
  | 'SERVICE_UNAVAILABLE';

export interface ErrorDetail {
  field: string;
  issue: string;
}

export class HttpError extends Error {
  readonly statusCode: number;
  readonly code: ErrorCode;
  readonly details?: ErrorDetail[];

  constructor(statusCode: number, code: ErrorCode, message: string, details?: ErrorDetail[]) {
    super(message);
    this.name = 'HttpError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }

  static badRequest(message = 'Invalid request', details?: ErrorDetail[]): HttpError {
    return new HttpError(400, 'VALIDATION_ERROR', message, details);
  }

  static unauthenticated(message = 'Authentication required'): HttpError {
    return new HttpError(401, 'UNAUTHENTICATED', message);
  }

  static forbidden(message = 'Access denied'): HttpError {
    return new HttpError(403, 'FORBIDDEN', message);
  }

  static notFound(message = 'Resource not found'): HttpError {
    return new HttpError(404, 'NOT_FOUND', message);
  }

  static conflict(
    code: Extract<ErrorCode, 'EMAIL_IN_USE' | 'INVALID_STATE_TRANSITION' | 'CONFLICT'>,
    message: string,
  ): HttpError {
    return new HttpError(409, code, message);
  }

  static payloadTooLarge(message = 'Request body is too large'): HttpError {
    return new HttpError(413, 'PAYLOAD_TOO_LARGE', message);
  }

  static tooManyRequests(message = 'Too many requests'): HttpError {
    return new HttpError(429, 'RATE_LIMITED', message);
  }

  static serviceUnavailable(message = 'Service unavailable'): HttpError {
    return new HttpError(503, 'SERVICE_UNAVAILABLE', message);
  }
}
