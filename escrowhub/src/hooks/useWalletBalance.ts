import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { useStarkzap } from './useStarkzap'

export interface BalanceMap {
  USDC: string
  STRK: string
  ETH: string
}

/**
 * Fetches live token balances for the authenticated user's Starknet address.
 * Polls every 30s while the component is mounted.
 * Falls back to '0.00' gracefully if the address is not yet deployed.
 */
export function useWalletBalance() {
  const { starknetAddress } = useStarkzap()
  const [balances, setBalances] = useState<BalanceMap>({ USDC: '0.00', STRK: '0.000000', ETH: '0.000000' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!starknetAddress) return

    let cancelled = false

    async function fetchBalances() {
      setLoading(true)
      setError(null)
      try {
        const [usdc, strk, eth] = await Promise.all([
          api.getBalance(starknetAddress!, 'USDC'),
          api.getBalance(starknetAddress!, 'STRK'),
          api.getBalance(starknetAddress!, 'ETH'),
        ])
        if (!cancelled) {
          setBalances({
            USDC: usdc.formatted,
            STRK: strk.formatted,
            ETH: eth.formatted,
          })
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to fetch balances')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchBalances()
    const interval = setInterval(fetchBalances, 30_000)
    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [starknetAddress])

  return { balances, loading, error }
}
