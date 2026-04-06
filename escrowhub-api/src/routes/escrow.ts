/**
 * /api/escrow routes
 *
 * GET  /api/escrow/:id         — read live contract state from Starknet
 * POST /api/escrow/create      — batched calldata: approve + create_contract
 * POST /api/escrow/release     — batched calldata: approve_milestone (releases to freelancer)
 * POST /api/escrow/dispute     — calldata: raise_dispute
 * POST /api/escrow/cancel      — calldata: cancel_contract (refunds client)
 *
 * NOTE: Vesu yield deposit/withdraw is handled inside the Cairo contract itself
 * (create_contract auto-deposits to Vesu, approve_milestone auto-withdraws).
 * The backend just builds the top-level escrow calls — no separate Vesu calls needed.
 */

import { Router } from 'express'
import type { Response } from 'express'
import { requirePrivyAuth, type AuthedRequest } from '../middleware/auth.js'
import { provider } from '../lib/starknet.js'
import { Contract, CallData, uint256, shortString } from 'starknet'

const router = Router()

// ─── Addresses ───────────────────────────────────────────────────────────────
const TOKEN_ADDRESSES: Record<string, string> = {
  USDC: '0x053c91253bc9682c04929ca02ed00b3e423f6710d2ee7e0d5ebb06f3ecf368a8',
  STRK: '0x04718f5a0fc34cc1af16a1cdee98ffb20c31f5cd61d6ab07201858f4287c938d',
  ETH:  '0x049d36570d4e46f48e99674bd3fcc84644ddd6b96f7c741b1562b82f9e004dc7',
}

const ESCROW_CONTRACT = process.env.ESCROW_CONTRACT_ADDRESS ?? '0x0'

// ─── Input validation helpers ─────────────────────────────────────────────────
const MAX_MILESTONES = 20
const MAX_AMOUNT = 1_000_000_000 // 1 billion (in token units, pre-decimals)

function isValidStarknetAddress(addr: string): boolean {
  return /^0x[0-9a-fA-F]{1,64}$/.test(addr)
}

function isValidMilestoneAmount(amount: number): boolean {
  return typeof amount === 'number' && amount > 0 && amount <= MAX_AMOUNT && isFinite(amount)
}

function isValidContractId(id: string): boolean {
  try {
    const n = BigInt(id)
    return n > 0n
  } catch {
    return false
  }
}

// ─── EscrowHub ABI (minimal — only what we need to read state) ────────────────
const ESCROW_ABI = [
  {
    name: 'get_contract',
    type: 'function',
    inputs: [{ name: 'contract_id', type: 'core::integer::u256' }],
    outputs: [{ type: 'escrow_hub::EscrowContract' }],
    state_mutability: 'view',
  },
  {
    name: 'get_milestone',
    type: 'function',
    inputs: [
      { name: 'contract_id', type: 'core::integer::u256' },
      { name: 'index', type: 'core::integer::u32' },
    ],
    outputs: [{ type: 'escrow_hub::Milestone' }],
    state_mutability: 'view',
  },
  {
    name: 'get_milestone_count',
    type: 'function',
    inputs: [{ name: 'contract_id', type: 'core::integer::u256' }],
    outputs: [{ type: 'core::integer::u32' }],
    state_mutability: 'view',
  },
  {
    name: 'get_contract_count',
    type: 'function',
    inputs: [],
    outputs: [{ type: 'core::integer::u256' }],
    state_mutability: 'view',
  },
] as const

const STATUS_LABELS: Record<number, string> = {
  0: 'active',
  1: 'completed',
  2: 'disputed',
  3: 'cancelled',
}

const MILESTONE_STATUS_LABELS: Record<number, string> = {
  0: 'pending',
  1: 'submitted',
  2: 'approved',
  3: 'disputed',
}

function tokenDecimals(tokenAddress: string): number {
  return tokenAddress === TOKEN_ADDRESSES.USDC ? 6 : 18
}

function formatAmount(raw: bigint, decimals: number): string {
  const divisor = BigInt(10 ** decimals)
  const whole = raw / divisor
  const frac = raw % divisor
  return `${whole}.${frac.toString().padStart(decimals, '0').slice(0, 2)}`
}

// ─── GET /api/escrow/:id ──────────────────────────────────────────────────────
router.get('/:id', async (req, res) => {
  const { id } = req.params

  if (!isValidContractId(id)) {
    res.status(400).json({ error: 'Invalid contract ID' })
    return
  }

  const contractId = BigInt(id)

  // If contract is not deployed yet → return helpful placeholder
  if (ESCROW_CONTRACT === '0x0') {
    res.json({
      id,
      deployed: false,
      note: 'EscrowHub contract not yet deployed. Set ESCROW_CONTRACT_ADDRESS in .env after deployment.',
    })
    return
  }

  try {
    const escrow = new Contract(ESCROW_ABI as any, ESCROW_CONTRACT, provider)

    const contractData = await escrow.get_contract(uint256.bnToUint256(contractId))
    const milestoneCount = Number(await escrow.get_milestone_count(uint256.bnToUint256(contractId)))

    const milestones = await Promise.all(
      Array.from({ length: milestoneCount }, (_, i) =>
        escrow.get_milestone(uint256.bnToUint256(contractId), i),
      ),
    )

    const tokenAddr: string = contractData.token.toString()
    const decimals = tokenDecimals(tokenAddr)

    const totalAmount = BigInt(contractData.total_amount.low) + BigInt(contractData.total_amount.high) * BigInt(2 ** 128)
    const releasedAmount = BigInt(contractData.released_amount.low) + BigInt(contractData.released_amount.high) * BigInt(2 ** 128)

    res.json({
      id,
      deployed: true,
      client: '0x' + BigInt(contractData.client).toString(16),
      freelancer: '0x' + BigInt(contractData.freelancer).toString(16),
      token: tokenAddr,
      totalAmount: formatAmount(totalAmount, decimals),
      releasedAmount: formatAmount(releasedAmount, decimals),
      remainingAmount: formatAmount(totalAmount - releasedAmount, decimals),
      status: STATUS_LABELS[Number(contractData.status)] ?? 'unknown',
      deposited: Boolean(contractData.deposited),
      createdAt: Number(contractData.created_at),
      milestones: milestones.map((m, i) => {
        const amt = BigInt(m.amount.low) + BigInt(m.amount.high) * BigInt(2 ** 128)
        return {
          index: i,
          description: shortString.decodeShortString(m.description.toString()),
          amount: formatAmount(amt, decimals),
          status: MILESTONE_STATUS_LABELS[Number(m.status)] ?? 'unknown',
          proofHash: m.proof_hash !== 0n ? '0x' + BigInt(m.proof_hash).toString(16) : null,
          submittedAt: Number(m.submitted_at) || null,
          releasedAt: Number(m.released_at) || null,
        }
      }),
    })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to read contract'
    console.error('[escrow/:id]', msg)
    res.status(500).json({ error: msg })
  }
})

// ─── POST /api/escrow/create ──────────────────────────────────────────────────
// Builds batched calls:
//   1. token.approve(escrow, totalAmount)
//   2. escrow.create_contract(freelancer, token, milestones_as_tuples)
//   3. escrow.deposit_funds(contractId)
//
// The milestones are encoded as an Array<(felt252, u256)> to match
// the Cairo contract's create_contract signature.
router.post('/create', requirePrivyAuth, async (req: AuthedRequest, res: Response) => {
  const { freelancer, token = 'USDC', milestones } = req.body as {
    freelancer: string
    token?: string
    milestones: Array<{ title: string; amount: number }>
  }

  if (!freelancer || !milestones?.length) {
    res.status(400).json({ error: 'freelancer and milestones are required' })
    return
  }

  // ── Input validation ─────────────────────────────────────────────────────
  if (!isValidStarknetAddress(freelancer)) {
    res.status(400).json({ error: 'Invalid freelancer address format. Must be 0x-prefixed hex.' })
    return
  }

  if (milestones.length > MAX_MILESTONES) {
    res.status(400).json({ error: `Too many milestones. Maximum is ${MAX_MILESTONES}.` })
    return
  }

  for (const m of milestones) {
    if (!m.title || typeof m.title !== 'string' || m.title.trim().length === 0) {
      res.status(400).json({ error: 'Each milestone must have a non-empty title' })
      return
    }
    if (!isValidMilestoneAmount(m.amount)) {
      res.status(400).json({ error: `Invalid milestone amount: ${m.amount}. Must be > 0 and <= ${MAX_AMOUNT}.` })
      return
    }
  }

  const tokenAddress = TOKEN_ADDRESSES[token.toUpperCase()] ?? TOKEN_ADDRESSES.USDC
  const decimals = tokenDecimals(tokenAddress)

  const milestoneAmounts = milestones.map((m) =>
    BigInt(Math.round(m.amount * (decimals === 6 ? 1_000_000 : 1e18))),
  )
  const totalRaw = milestoneAmounts.reduce((a, b) => a + b, 0n)

  // Encode milestone descriptions as felt252 short strings (max 31 chars each)
  const descriptions = milestones.map((m) => {
    const truncated = m.title.slice(0, 31)
    return shortString.encodeShortString(truncated)
  })

  // ── Build milestones as Array<(felt252, u256)> tuples ───────────────────
  // The Cairo contract expects: milestones: Array<(felt252, u256)>
  // Each tuple is (description_felt, amount_u256)
  // CallData.compile for tuples: flatten the array of [desc, amount_low, amount_high, ...]
  const milestoneTuples: any[] = []
  for (let i = 0; i < milestones.length; i++) {
    milestoneTuples.push({
      '0': descriptions[i],                           // felt252 description
      '1': uint256.bnToUint256(milestoneAmounts[i]),   // u256 amount
    })
  }

  const calls = [
    // 1. Approve the escrow contract to pull funds
    {
      contractAddress: tokenAddress,
      entrypoint: 'approve',
      calldata: CallData.compile({
        spender: ESCROW_CONTRACT,
        amount: uint256.bnToUint256(totalRaw),
      }),
    },
    // 2. Create the escrow contract on-chain (milestones as tuples)
    {
      contractAddress: ESCROW_CONTRACT,
      entrypoint: 'create_contract',
      calldata: CallData.compile({
        freelancer,
        token: tokenAddress,
        milestones: milestoneTuples,
      }),
    },
    // 3. Deposit funds (escrow will use the next contract_id)
    //    In live mode the relay reads the emitted contract_id from the receipt.
    //    In demo mode this is a best-effort placeholder — the tx is simulated.
    {
      contractAddress: ESCROW_CONTRACT,
      entrypoint: 'deposit_funds',
      calldata: CallData.compile({
        contract_id: uint256.bnToUint256(0n), // relay replaces with emitted id
      }),
    },
  ]

  const totalFormatted = formatAmount(totalRaw, decimals)

  res.json({
    calls,
    token: token.toUpperCase(),
    tokenAddress,
    totalAmount: totalFormatted,
    totalRaw: totalRaw.toString(),
    paymasterUrl: process.env.PAYMASTER_URL,
    feeMode: 'sponsored',
  })
})

// ─── POST /api/escrow/release ─────────────────────────────────────────────────
// Builds call: escrow.approve_milestone(contractId, milestoneIndex)
// The contract transfers funds to the freelancer internally.
router.post('/release', requirePrivyAuth, async (req: AuthedRequest, res: Response) => {
  const { contractId, milestoneId, amount, freelancerAddress } = req.body as {
    contractId: string
    milestoneId: string  // milestone index (0-based)
    amount: number
    freelancerAddress: string
  }

  if (!contractId || milestoneId === undefined || !amount) {
    res.status(400).json({ error: 'contractId, milestoneId, amount required' })
    return
  }

  if (!isValidContractId(contractId)) {
    res.status(400).json({ error: 'Invalid contract ID' })
    return
  }

  if (!isValidMilestoneAmount(amount)) {
    res.status(400).json({ error: 'Invalid amount' })
    return
  }

  const calls = [
    {
      contractAddress: ESCROW_CONTRACT,
      entrypoint: 'approve_milestone',
      calldata: CallData.compile({
        contract_id: uint256.bnToUint256(BigInt(contractId)),
        milestone_index: Number(milestoneId),
      }),
    },
  ]

  res.json({
    calls,
    contractId,
    milestoneIndex: milestoneId,
    amount,
    freelancerAddress: freelancerAddress ?? null,
    paymasterUrl: process.env.PAYMASTER_URL,
    feeMode: 'sponsored',
  })
})

// ─── POST /api/escrow/dispute ─────────────────────────────────────────────────
router.post('/dispute', requirePrivyAuth, async (req: AuthedRequest, res: Response) => {
  const { contractId, reason } = req.body as { contractId: string; reason?: string }

  if (!contractId) {
    res.status(400).json({ error: 'contractId required' })
    return
  }

  if (!isValidContractId(contractId)) {
    res.status(400).json({ error: 'Invalid contract ID' })
    return
  }

  const calls = [
    {
      contractAddress: ESCROW_CONTRACT,
      entrypoint: 'raise_dispute',
      calldata: CallData.compile({
        contract_id: uint256.bnToUint256(BigInt(contractId)),
      }),
    },
  ]

  res.json({
    calls,
    contractId,
    reason: reason ?? null,
    paymasterUrl: process.env.PAYMASTER_URL,
    feeMode: 'sponsored',
  })
})

// ─── POST /api/escrow/cancel ──────────────────────────────────────────────────
router.post('/cancel', requirePrivyAuth, async (req: AuthedRequest, res: Response) => {
  const { contractId } = req.body as { contractId: string }

  if (!contractId) {
    res.status(400).json({ error: 'contractId required' })
    return
  }

  if (!isValidContractId(contractId)) {
    res.status(400).json({ error: 'Invalid contract ID' })
    return
  }

  const calls = [
    {
      contractAddress: ESCROW_CONTRACT,
      entrypoint: 'cancel_contract',
      calldata: CallData.compile({
        contract_id: uint256.bnToUint256(BigInt(contractId)),
      }),
    },
  ]

  res.json({ calls, contractId, paymasterUrl: process.env.PAYMASTER_URL })
})

export default router
