/**
 * Rate limiting middleware.
 *
 * Protects sensitive endpoints from abuse:
 * - /api/signer/relay  — 10 requests per minute per IP (prevents wallet drain)
 * - /api/auth/*        — 20 requests per minute per IP (prevents token fishing)
 * - Global             — 100 requests per minute per IP
 */

import rateLimit from 'express-rate-limit'

/**
 * Relay rate limiter: 10 requests per minute per IP.
 * This is the most critical limiter — protects the backend hot wallet
 * and paymaster allowance from being drained.
 */
export const relayLimiter = rateLimit({
  windowMs: 60 * 1000,       // 1 minute
  max: 10,                    // 10 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many relay requests. Please wait a minute before trying again.',
    retryAfter: 60,
  },
  keyGenerator: (req) => {
    // Use Privy user ID if available (from auth middleware) for per-user limiting,
    // otherwise fall back to IP address
    return (req as any).privyUserId ?? req.ip ?? 'unknown'
  },
})

/**
 * Auth rate limiter: 20 requests per minute per IP.
 * Prevents brute-force token verification attempts.
 */
export const authLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many auth requests. Please wait a minute before trying again.',
    retryAfter: 60,
  },
})

/**
 * Global API rate limiter: 100 requests per minute per IP.
 * Applied to all routes as a safety net.
 */
export const globalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many requests. Please slow down.',
    retryAfter: 60,
  },
})
