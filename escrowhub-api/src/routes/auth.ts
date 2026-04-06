/**
 * /api/auth routes
 *
 * POST /api/auth/verify  — verify a Privy auth token and return the user profile
 * GET  /api/auth/me      — return the authed user's profile + Starknet address
 */

import { Router } from 'express'
import type { Response } from 'express'
import { requirePrivyAuth, type AuthedRequest } from '../middleware/auth.js'
import { privy } from '../lib/privy.js'
import { deriveStarknetAddress, isDeployed } from '../lib/starknet.js'

const router = Router()

// ─── POST /api/auth/verify ────────────────────────────────────────────────────
router.post('/verify', requirePrivyAuth, async (req: AuthedRequest, res: Response) => {
  res.json({
    valid: true,
    userId: req.privyUserId,
    claims: req.privyClaims,
  })
})

// ─── GET /api/auth/me ─────────────────────────────────────────────────────────
router.get('/me', requirePrivyAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = await privy.getUser(req.privyUserId!)

    const embeddedWallet = user.linkedAccounts.find(
      (a) => a.type === 'wallet' && (a as any).walletClientType === 'privy',
    ) as { address: string; publicKey?: string } | undefined

    let starknetInfo: {
      address: string | null
      deployed: boolean
    } = { address: null, deployed: false }

    if (embeddedWallet?.publicKey) {
      const addr = deriveStarknetAddress(embeddedWallet.publicKey)
      starknetInfo = {
        address: addr,
        deployed: await isDeployed(addr),
      }
    }

    // Extract readable profile fields
    const googleAccount = user.linkedAccounts.find((a) => a.type === 'google_oauth') as
      | { name?: string; email?: string; subject?: string }
      | undefined

    const twitterAccount = user.linkedAccounts.find((a) => a.type === 'twitter_oauth') as
      | { username?: string; name?: string }
      | undefined

    res.json({
      userId: user.id,
      displayName: googleAccount?.name ?? twitterAccount?.name ?? 'Anonymous',
      email: googleAccount?.email ?? null,
      twitter: twitterAccount?.username ? `@${twitterAccount.username}` : null,
      evmAddress: embeddedWallet?.address ?? null,
      starknet: starknetInfo,
      createdAt: user.createdAt,
    })
  } catch (err) {
    console.error('[auth/me]', err)
    res.status(500).json({ error: 'Failed to fetch user profile' })
  }
})

export default router
