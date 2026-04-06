import { callEdgeFunction } from './supabase'

// ─── Shared Types ─────────────────────────────────────────────────────────────

/** A single Starknet call as returned by the backend build routes. */
export interface StarknetCall {
  contractAddress: string
  entrypoint: string
  calldata: string[]
}

/** Response shape from /api/signer/relay */
export interface RelayResult {
  txHash: string
  demo: boolean
  explorerUrl: string
}

// ─── Auth ─────────────────────────────────────────────────────────────────────
export interface UserProfile {
  userId: string
  displayName: string
  email: string | null
  twitter?: string | null
  evmAddress?: string | null
  starknet?: { address: string | null; deployed: boolean }
  createdAt: number
}

export const api = {
  /** Get full user profile including Starknet address */
  getMe: (token: string) =>
    callEdgeFunction<UserProfile>('auth-me', { token }),

  /** Derive / ensure Starknet address for the authed user */
  getStarknetAddress: (token: string) =>
    callEdgeFunction<{
      starknetAddress: string
      publicKey: string
      evmAddress: string
      deployed: boolean
    }>('auth-me', { method: 'POST', token, body: { action: 'sync' } }),

  /** Get token balance for an address */
  getBalance: (address: string, token = 'USDC') =>
    callEdgeFunction<{ formatted: string; raw: string }>(
      'escrow-read',
      { method: 'POST', body: { action: 'balance', address, token } }
    ),

  /** Build calldata for creating a new escrow contract */
  buildCreateContract: (
    token: string,
    body: { freelancer: string; token?: string; milestones: { title: string; amount: number }[] },
  ) => callEdgeFunction<{ calls: StarknetCall[]; totalAmount: number }>('escrow-manager', {
    method: 'POST',
    token,
    body: { action: 'create', ...body },
  }),

  /** Build calldata for releasing a milestone */
  buildReleaseMilestone: (
    token: string,
    body: { contractId: string; milestoneId: string; amount: number; freelancerAddress: string },
  ) => callEdgeFunction<{ calls: StarknetCall[] }>('escrow-manager', {
    method: 'POST',
    token,
    body: { action: 'release', ...body },
  }),

  /** Build calldata for raising a dispute */
  buildRaiseDispute: (
    token: string,
    body: { contractId: string; reason?: string },
  ) => callEdgeFunction<{ calls: StarknetCall[] }>('escrow-manager', {
    method: 'POST',
    token,
    body: { action: 'dispute', ...body },
  }),

  /** Build calldata for cancelling a contract (client only, before any submission) */
  buildCancelContract: (
    token: string,
    body: { contractId: string },
  ) => callEdgeFunction<{ calls: StarknetCall[] }>('escrow-manager', {
    method: 'POST',
    token,
    body: { action: 'cancel', ...body },
  }),

  /** Read live contract state from Starknet */
  getEscrowContract: (contractId: string) =>
    callEdgeFunction<any>('escrow-read', { method: 'POST', body: { action: 'get', contractId } }),

  /**
   * Submit pre-built Starknet calls to the backend relay.
   * In DEMO MODE (no signer key configured): returns a fake txHash.
   * In LIVE MODE: executes via the funded backend Starknet account.
   */
  relayTransaction: (token: string, calls: StarknetCall[]) =>
    callEdgeFunction<RelayResult>('signer-relay', {
      method: 'POST',
      token,
      body: { action: 'relay', calls },
    }),

  /** Check if backend signer is configured */
  signerStatus: () =>
    callEdgeFunction<{ configured: boolean; mode: 'demo' | 'live'; address?: string }>('signer-relay', {
      method: 'POST',
      body: { action: 'status' }
    }),

  /** Health check */
  health: () => callEdgeFunction<{ status: string; network: string }>('auth-me', { 
    method: 'POST',
    body: { action: 'health' }
  }),
}

