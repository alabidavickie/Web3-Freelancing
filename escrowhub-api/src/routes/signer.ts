/**
 * /api/signer routes
 *
 * POST /api/signer/relay — verify Privy JWT, execute Starknet calls via backend
 *                          hot wallet, return txHash.
 *
 * DEMO MODE: if SIGNER_PRIVATE_KEY is not set in .env, the relay returns a
 * realistic-looking mock txHash so the UI flow can be demonstrated end-to-end
 * without a funded Starknet account.
 *
 * PRODUCTION: set SIGNER_PRIVATE_KEY + SIGNER_ACCOUNT_ADDRESS in .env and fund
 * the account with STRK on Sepolia for gas (or integrate AVNU paymaster).
 */

import { Router } from 'express'
import type { Response } from 'express'
import { Account, RpcProvider } from 'starknet'
import { requirePrivyAuth, type AuthedRequest } from '../middleware/auth.js'
import { relayLimiter } from '../middleware/rateLimiter.js'

const router = Router()

// ─── Starknet provider ────────────────────────────────────────────────────────
const provider = new RpcProvider({
  nodeUrl: process.env.STARKNET_RPC_URL!,
})

/** Returns a funded backend Account, or null if key not configured (demo mode). */
function getSignerAccount(): Account | null {
  const pk = process.env.SIGNER_PRIVATE_KEY
  const addr = process.env.SIGNER_ACCOUNT_ADDRESS
  if (!pk || !addr || pk === 'your_starknet_private_key_here') return null
  return new Account(provider, addr, pk)
}

// ─── POST /api/signer/relay ───────────────────────────────────────────────────
/**
 * Execute a batch of Starknet calls on behalf of the authed user.
 *
 * Body: { calls: Array<{ contractAddress, entrypoint, calldata }> }
 *
 * Rate limited: 10 requests per minute per user.
 * In DEMO MODE (no SIGNER_PRIVATE_KEY): returns a fake txHash immediately.
 * In LIVE MODE: submits via the backend hot wallet and returns the real txHash.
 */
router.post('/relay', relayLimiter, requirePrivyAuth, async (req: AuthedRequest, res: Response) => {
  const { calls } = req.body as {
    calls: Array<{
      contractAddress: string
      entrypoint: string
      calldata: string[]
    }>
  }

  if (!calls || !Array.isArray(calls) || calls.length === 0) {
    res.status(400).json({ error: 'calls array is required' })
    return
  }

  // Validate call structure
  const MAX_CALLS = 10
  if (calls.length > MAX_CALLS) {
    res.status(400).json({ error: `Too many calls. Maximum is ${MAX_CALLS} per relay.` })
    return
  }

  for (const call of calls) {
    if (!call.contractAddress || !call.entrypoint) {
      res.status(400).json({ error: 'Each call must have contractAddress and entrypoint' })
      return
    }
  }

  const account = getSignerAccount()

  // ── DEMO MODE ───────────────────────────────────────────────────────────────
  if (!account) {
    // Simulate a 1.2s network delay for realism
    await new Promise((r) => setTimeout(r, 1200))

    const demoHash =
      '0x0' + Array.from({ length: 63 }, () => Math.floor(Math.random() * 16).toString(16)).join('')

    console.log(`[signer/relay] DEMO MODE — returning mock txHash: ${demoHash.slice(0, 16)}…`)
    console.log(`[signer/relay] calls:`, calls.map((c) => `${c.entrypoint}@${c.contractAddress.slice(0, 10)}…`))

    res.json({
      txHash: demoHash,
      demo: true,
      note: 'Set SIGNER_PRIVATE_KEY + SIGNER_ACCOUNT_ADDRESS in .env for live execution',
      explorerUrl: `https://sepolia.starkscan.co/tx/${demoHash}`,
    })
    return
  }

  // ── LIVE MODE ───────────────────────────────────────────────────────────────
  try {
    console.log(`[signer/relay] Executing ${calls.length} call(s) via backend account ${account.address.slice(0, 10)}…`)

    const { transaction_hash } = await account.execute(calls)

    console.log(`[signer/relay] txHash: ${transaction_hash}`)

    res.json({
      txHash: transaction_hash,
      demo: false,
      explorerUrl: `https://sepolia.starkscan.co/tx/${transaction_hash}`,
    })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Relay execution failed'
    console.error('[signer/relay] error:', msg)
    res.status(500).json({ error: msg })
  }
})

// ─── GET /api/signer/status ───────────────────────────────────────────────────
/** Check if the signer account is configured and what its address is. */
router.get('/status', async (_req, res) => {
  const account = getSignerAccount()
  if (!account) {
    res.json({
      configured: false,
      mode: 'demo',
      message: 'Set SIGNER_PRIVATE_KEY + SIGNER_ACCOUNT_ADDRESS in .env for live execution',
    })
    return
  }

  try {
    const nonce = await account.getNonce()
    res.json({
      configured: true,
      mode: 'live',
      address: account.address,
      nonce,
    })
  } catch {
    res.json({ configured: true, mode: 'live', address: account.address, nonce: 'unknown' })
  }
})

export default router
