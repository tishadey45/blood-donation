import { afterEach, describe, expect, it, vi } from 'vitest';
import type { NextFunction, Request, Response } from 'express';
import { createRateLimiter } from '../src/middleware/rate-limit.js';
import { HttpError } from '../src/lib/http-error.js';

function createRequest(ip: string): Request {
  return { ip } as unknown as Request;
}

function createResponse(): { res: Response; setHeader: ReturnType<typeof vi.fn> } {
  const setHeader = vi.fn();
  return {
    res: { setHeader } as unknown as Response,
    setHeader,
  };
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('createRateLimiter', () => {
  it('allows requests up to the limit, returns 429 RATE_LIMITED with Retry-After, and resets after the window', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));

    const limiter = createRateLimiter({
      windowMs: 60_000,
      max: 2,
      keyGenerator: (req) => req.ip ?? 'unknown',
      message: 'Too many callback requests',
    });
    const req = createRequest('127.0.0.1');
    const { res, setHeader } = createResponse();
    const next = vi.fn();

    limiter(req, res, next);
    limiter(req, res, next);
    expect(next).toHaveBeenCalledTimes(2);
    expect(next.mock.calls[0]).toEqual([]);
    expect(next.mock.calls[1]).toEqual([]);

    limiter(req, res, next);
    expect(next).toHaveBeenCalledTimes(3);
    const error = next.mock.calls[2][0] as HttpError;
    expect(error).toBeInstanceOf(HttpError);
    expect(error.statusCode).toBe(429);
    expect(error.code).toBe('RATE_LIMITED');
    expect(error.message).toBe('Too many callback requests');
    expect(setHeader).toHaveBeenCalledWith('Retry-After', '60');

    vi.advanceTimersByTime(60_001);
    limiter(req, res, next);
    expect(next).toHaveBeenCalledTimes(4);
    expect(next.mock.calls[3]).toEqual([]);
  });

  it('tracks limits independently per key', () => {
    const limiter = createRateLimiter({
      windowMs: 60_000,
      max: 1,
      keyGenerator: (req) => req.ip ?? 'unknown',
    });
    const { res } = createResponse();
    const next = vi.fn();

    limiter(createRequest('127.0.0.1'), res, next);
    limiter(createRequest('127.0.0.1'), res, next);
    expect(next.mock.calls[1][0]).toBeInstanceOf(HttpError);

    limiter(createRequest('127.0.0.2'), res, next);
    expect(next.mock.calls[2]).toEqual([]);
  });
});
