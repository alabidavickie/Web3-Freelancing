import { useState, useCallback } from 'react'
import { useStarkzap } from './useStarkzap'
import { api } from '../lib/api'
import { CONTRACT_ADDRESSES } from '../lib/constants'

export type TxState = 'idle' | 'pending' | 'success' | 'error'

export interface TxResult {
  txHash: string
  demo: boolean
  explorerUrl: string
}

interface UseEscrowReturn {
  txState: TxState
  txError: string | null
  lastTx: TxResult | null
  createContract: (params: CreateContractParams) => Promise<string | null>
  approveMilestone: (contractId: string, milestoneId: string, amount: number) => Promise<boolean>
  raiseDispute: (contractId: string) => Promise<boolean>
  cancelContract: (contractId: string) => Promise<boolean>
  resetTx: () => void
}

export interface CreateContractParams {
  title: string
  freelancer: string
  token: 'USDC' | 'STRK' | 'ETH'
  milestones: Array<{ title: string; amount: number }>
}

/**
 * Escrow contract interactions via the backend relay.
 *
 * Flow for each action:
 *  1. Call /api/escrow/<action> with Privy JWT → get pre-built Starknet calls
 *  2. Call /api/signer/relay with those calls → backend executes + returns txHash
 *
 * DEMO MODE (no SIGNER_PRIVATE_KEY set): returns fake txHashes, full UI flow works.
 * LIVE MODE (signer configured + contract deployed): real on-chain execution.
 */
export function useEscrow(): UseEscrowReturn {
  const { getToken, starknetAddress } = useStarkzap()
  const [txState, setTxState] = useState<TxState>('idle')
  const [txError, setTxError] = useState<string | null>(null)
  const [lastTx, setLastTx] = useState<TxResult | null>(null)

  const run = useCallback(
    async (fn: (token: string) => Promise<TxResult>): Promise<TxResult | null> => {
      setTxState('pending')
      setTxError(null)
      setLastTx(null)
      try {
        const token = await getToken()
        if (!token) throw new Error('Not authenticated')
        const result = await fn(token)
        setLastTx(result)
        setTxState('success')
        return result
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Transaction failed'
        setTxError(msg)
        setTxState('error')
        return null
      }
    },
    [getToken],
  )

  // ── createContract ─────────────────────────────────────────────────────────
  const createContract = useCallback(
    async (params: CreateContractParams): Promise<string | null> => {
      const result = await run(async (token) => {
        // 1. Build calls from backend
        const { calls } = await api.buildCreateContract(token, {
          freelancer: params.freelancer || CONTRACT_ADDRESSES.escrow, // fallback for demo
          token: params.token,
          milestones: params.milestones,
        })

        // 2. Relay to Starknet
        return api.relayTransaction(token, calls)
      })

      return result?.txHash ?? null
    },
    [run],
  )

  // ── approveMilestone ───────────────────────────────────────────────────────
  const approveMilestone = useCallback(
    async (contractId: string, milestoneId: string, amount: number): Promise<boolean> => {
      const freelancerAddress = starknetAddress ?? CONTRACT_ADDRESSES.escrow

      const result = await run(async (token) => {
        const { calls } = await api.buildReleaseMilestone(token, {
          contractId,
          milestoneId,
          amount,
          freelancerAddress,
        })
        return api.relayTransaction(token, calls)
      })

      return result !== null
    },
    [run, starknetAddress],
  )

  // ── raiseDispute ───────────────────────────────────────────────────────────
  const raiseDispute = useCallback(
    async (contractId: string): Promise<boolean> => {
      const result = await run(async (token) => {
        const { calls } = await api.buildRaiseDispute(token, { contractId })
        return api.relayTransaction(token, calls)
      })

      return result !== null
    },
    [run],
  )

  // ── cancelContract ─────────────────────────────────────────────────────────
  const cancelContract = useCallback(
    async (contractId: string): Promise<boolean> => {
      const result = await run(async (token) => {
        const { calls } = await api.buildCancelContract(token, { contractId })
        return api.relayTransaction(token, calls)
      })
      return result !== null
    },
    [run],
  )

  const resetTx = useCallback(() => {
    setTxState('idle')
    setTxError(null)
    setLastTx(null)
  }, [])

  return { txState, txError, lastTx, createContract, approveMilestone, raiseDispute, cancelContract, resetTx }
}
