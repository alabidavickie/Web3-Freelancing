import type { Request, Response, NextFunction } from 'express'
import { privy } from '../lib/privy.js'

export interface AuthedRequest extends Request {
  privyUserId?: string
  privyClaims?: Awaited<ReturnType<typeof privy.verifyAuthToken>>
}

/**
 * Middleware: verifies the Privy auth token sent in Authorization: Bearer <token>
 * Attaches verified claims to req.privyClaims
 */
export async function requirePrivyAuth(
  req: AuthedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authHeader = req.headers.authorization
  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing authorization header' })
    return
  }

  const token = authHeader.slice(7)
  try {
    const claims = await privy.verifyAuthToken(token)
    req.privyClaims = claims
    req.privyUserId = claims.userId
    next()
  } catch (err) {
    res.status(401).json({ error: 'Invalid or expired auth token' })
  }
}
