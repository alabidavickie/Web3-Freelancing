import { useEffect, useState, useCallback } from 'react'
import { usePrivy, useWallets } from '@privy-io/react-auth'
import { api, type UserProfile, type StarknetCall, type RelayResult } from '../lib/api'

export type AuthState = 'idle' | 'loading' | 'authenticated' | 'error'

export interface StarkzapWallet {
  evmAddress: string
  starknetAddress: string | null
  starknetDeployed: boolean
  displayAddress: string   // truncated Starknet address for UI
  provider: string         // 'Google' | 'X (Twitter)' | 'email'
}

/**
 * Unified auth + Starknet wallet hook.
 *
 * Flow:
 *  1. usePrivy() handles sign-in (Google / email)
 *  2. After auth, getAccessToken() fetches a JWT
 *  3. JWT is sent to /api/auth/me → backend verifies with Privy Server SDK
 *  4. Backend derives Starknet address from the user's embedded wallet public key
 *  5. Starknet address is stored in state and shown in the navbar
 *
 * execute(calls):
 *  1. Gets fresh Privy JWT
 *  2. POSTs to /api/signer/relay with JWT + calls
 *  3. Backend verifies JWT, executes via hot wallet (demo or live)
 *  4. Returns { txHash, demo, explorerUrl }
 */
export function useStarkzap() {
  const { ready, authenticated, user, login, logout, getAccessToken } = usePrivy()
  const { wallets } = useWallets()

  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loadingProfile, setLoadingProfile] = useState(false)
  const [profileError, setProfileError] = useState<string | null>(null)

  // After sign-in, fetch the full profile (including Starknet address) from backend
  useEffect(() => {
    if (!authenticated) {
      setProfile(null)
      setProfileError(null)
      return
    }

    let cancelled = false

    async function fetchProfile() {
      setLoadingProfile(true)
      setProfileError(null)
      try {
        const token = await getAccessToken()
        if (!token) throw new Error('No auth token')
        const data = await api.getMe(token)
        if (!cancelled) setProfile(data)
      } catch (err) {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : 'Failed to load profile'
          setProfileError(msg)
          console.warn('[useStarkzap] profile fetch failed:', msg)
        }
      } finally {
        if (!cancelled) setLoadingProfile(false)
      }
    }

    fetchProfile()
    return () => { cancelled = true }
  }, [authenticated, getAccessToken])

  // Build the wallet object from Privy embedded wallet + backend Starknet address
  const embeddedWallet = wallets.find((w) => w.walletClientType === 'privy')
  const evmAddress = embeddedWallet?.address ?? profile?.evmAddress ?? null
  const starknetAddress = profile?.starknet?.address ?? null
  const starknetDeployed = profile?.starknet?.deployed ?? false

  // Auth provider label
  const authProvider =
    profile?.twitter ? 'X (Twitter)' :
    profile?.email   ? 'email' :
    user?.google     ? 'Google' : 'Privy'

  // Display name for dashboard greeting
  const displayName =
    profile?.displayName?.split(' ')[0] ??
    user?.google?.name?.split(' ')[0] ??
    user?.twitter?.username ??
    'there'

  // Truncated address shown in navbar (prefer Starknet, fall back to EVM)
  const displayAddress = starknetAddress
    ? `${starknetAddress.slice(0, 6)}…${starknetAddress.slice(-4)}`
    : evmAddress
    ? `${evmAddress.slice(0, 6)}…${evmAddress.slice(-4)}`
    : null

  const wallet: StarkzapWallet | null =
    authenticated && displayAddress
      ? {
          evmAddress: evmAddress!,
          starknetAddress,
          starknetDeployed,
          displayAddress,
          provider: authProvider,
        }
      : null

  const authState: AuthState = !ready
    ? 'loading'
    : authenticated
    ? 'authenticated'
    : 'idle'

  /**
   * Execute a batch of Starknet calls via the backend relay.
   * Works in demo mode (no gas needed) and live mode (funded backend account).
   *
   * @param calls - Array of Starknet calls (contractAddress, entrypoint, calldata)
   * @returns RelayResult with txHash and explorerUrl
   * @throws if not authenticated or relay fails
   */
  const execute = useCallback(
    async (calls: StarknetCall[]): Promise<RelayResult> => {
      if (!authenticated) throw new Error('Not authenticated')
      const token = await getAccessToken()
      if (!token) throw new Error('Could not get auth token')
      return api.relayTransaction(token, calls)
    },
    [authenticated, getAccessToken],
  )

  return {
    // State
    ready,
    authState,
    isAuthenticated: authenticated,
    isLoadingProfile: loadingProfile,
    profileError,

    // User
    user,
    profile,
    displayName,
    authProvider,

    // Wallet
    wallet,
    evmAddress,
    starknetAddress,
    starknetDeployed,

    // Actions
    signIn: login,
    signOut: logout,
    getToken: getAccessToken,

    /**
     * Execute Starknet calls via the backend relay.
     * Call this from useEscrow or page components to submit transactions.
     */
    execute,
  }
}
