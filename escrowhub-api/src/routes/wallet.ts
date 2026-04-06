/**
 * /api/wallet routes
 *
 * POST /api/wallet/starknet  — derive or deploy a Starknet address for the authed user
 * GET  /api/wallet/balance   — get token balances for an address
 */

import { Router } from 'express'
import type { Response } from 'express'
import { requirePrivyAuth, type AuthedRequest } from '../middleware/auth.js'
import { privy } from '../lib/privy.js'
import {
  deriveStarknetAddress,
  isDeployed,
  getBalance,
  provider,
  ARGENT_CLASS_HASH,
} from '../lib/starknet.js'
import { Account, CallData, hash } from 'starknet'

const router = Router()

// ─── POST /api/wallet/starknet ────────────────────────────────────────────────
// Returns (or creates) the Starknet address for the signed-in user.
// Body: { publicKey?: string }  — if omitted, we fetch it from Privy
router.post('/starknet', requirePrivyAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const userId = req.privyUserId!

    // Get user from Privy to extract their embedded wallet public key
    const user = await privy.getUser(userId)

    // Find the embedded (Privy-managed) wallet
    const embeddedWallet = user.linkedAccounts.find(
      (a) => a.type === 'wallet' && a.walletClientType === 'privy',
    ) as { address: string; publicKey?: string } | undefined

    if (!embeddedWallet) {
      res.status(400).json({
        error: 'No embedded wallet found. The user must sign in via Privy first.',
      })
      return
    }

    // Use the public key to derive a deterministic Starknet address
    const publicKey = embeddedWallet.publicKey ?? embeddedWallet.address
    const starknetAddress = deriveStarknetAddress(publicKey)
    const deployed = await isDeployed(starknetAddress)

    res.json({
      starknetAddress,
      publicKey,
      evmAddress: embeddedWallet.address,
      deployed,
      classHash: ARGENT_CLASS_HASH,
      network: process.env.STARKNET_NETWORK ?? 'sepolia',
    })
  } catch (err) {
    console.error('[wallet/starknet]', err)
    res.status(500).json({ error: 'Failed to derive Starknet address' })
  }
})

// ─── POST /api/wallet/deploy ──────────────────────────────────────────────────
// Deploy the ArgentX account on-chain (via UDC).
// The account must be pre-funded with enough ETH for deployment fee,
// OR use AVNU paymaster (to be integrated in Week 3).
router.post('/deploy', requirePrivyAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const userId = req.privyUserId!
    const user = await privy.getUser(userId)

    const embeddedWallet = user.linkedAccounts.find(
      (a) => a.type === 'wallet' && a.walletClientType === 'privy',
    ) as { address: string; publicKey?: string } | undefined

    if (!embeddedWallet) {
      res.status(400).json({ error: 'No embedded wallet found' })
      return
    }

    const publicKey = embeddedWallet.publicKey ?? embeddedWallet.address
    const starknetAddress = deriveStarknetAddress(publicKey)
    const deployed = await isDeployed(starknetAddress)

    if (deployed) {
      res.json({ starknetAddress, deployed: true, message: 'Already deployed' })
      return
    }

    // Build deploy calldata
    const constructorCalldata = CallData.compile({
      owner: publicKey,
      guardian: '0x0',
    })

    const deployPayload = {
      classHash: ARGENT_CLASS_HASH,
      constructorCalldata,
      addressSalt: publicKey,
      contractAddress: starknetAddress,
    }

    // Deploy via backend signer if configured (live mode)
    const signerPk = process.env.SIGNER_PRIVATE_KEY
    const signerAddr = process.env.SIGNER_ACCOUNT_ADDRESS
    const liveMode = signerPk && signerAddr && signerPk !== 'your_starknet_private_key_here'

    if (liveMode) {
      try {
        const signerAccount = new Account(provider, signerAddr!, signerPk!)
        const { transaction_hash } = await signerAccount.deployContract({
          classHash: ARGENT_CLASS_HASH,
          constructorCalldata,
          salt: publicKey,
        })
        res.json({
          starknetAddress,
          deployed: false,
          deploying: true,
          txHash: transaction_hash,
          explorerUrl: `https://sepolia.starkscan.co/tx/${transaction_hash}`,
          message: 'Deployment submitted. Poll /api/wallet/starknet to check when deployed.',
        })
        return
      } catch (deployErr) {
        console.error('[wallet/deploy] live deploy failed:', deployErr)
        // Fall through to return payload for manual submission
      }
    }

    // Demo mode — return payload for frontend to display
    res.json({
      starknetAddress,
      deployed: false,
      deploying: false,
      deployPayload,
      paymasterUrl: process.env.PAYMASTER_URL,
      demo: !liveMode,
      message: liveMode
        ? 'Deploy failed — set SIGNER_PRIVATE_KEY correctly'
        : 'Demo mode — set SIGNER_PRIVATE_KEY + SIGNER_ACCOUNT_ADDRESS for live deployment',
    })
  } catch (err) {
    console.error('[wallet/deploy]', err)
    res.status(500).json({ error: 'Failed to prepare deployment' })
  }
})

// ─── GET /api/wallet/balance?address=0x...&token=USDC ────────────────────────
const TOKEN_ADDRESSES: Record<string, string> = {
  USDC: '0x053c91253bc9682c04929ca02ed00b3e423f6710d2ee7e0d5ebb06f3ecf368a8',
  STRK: '0x04718f5a0fc34cc1af16a1cdee98ffb20c31f5cd61d6ab07201858f4287c938d',
  ETH:  '0x049d36570d4e46f48e99674bd3fcc84644ddd6b96f7c741b1562b82f9e004dc7',
}

router.get('/balance', async (req, res) => {
  const { address, token = 'USDC' } = req.query as { address?: string; token?: string }

  if (!address) {
    res.status(400).json({ error: 'address query param required' })
    return
  }

  const tokenAddress = TOKEN_ADDRESSES[token.toUpperCase()]
  if (!tokenAddress) {
    res.status(400).json({ error: `Unknown token: ${token}. Use USDC, STRK, or ETH.` })
    return
  }

  try {
    const raw = await getBalance(address, tokenAddress)
    // USDC has 6 decimals, ETH/STRK have 18
    const decimals = token.toUpperCase() === 'USDC' ? 6 : 18
    const formatted = (Number(raw) / 10 ** decimals).toFixed(decimals === 6 ? 2 : 6)

    res.json({ address, token: token.toUpperCase(), raw, formatted, tokenAddress })
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch balance' })
  }
})

export default router
