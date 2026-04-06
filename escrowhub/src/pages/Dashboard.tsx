import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import StatCard from '../components/StatCard'
import ContractCard from '../components/ContractCard'
import { MOCK_CONTRACTS, MOCK_COMPLETED_CONTRACTS } from '../lib/constants'
import { useStarkzap } from '../hooks/useStarkzap'
import { useWalletBalance } from '../hooks/useWalletBalance'

export default function Dashboard() {
  const navigate = useNavigate()
  const { isAuthenticated, displayName, authProvider, starknetAddress, isLoadingProfile } = useStarkzap()
  const { balances, loading: balanceLoading } = useWalletBalance()

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="max-w-7xl mx-auto px-6 py-10 space-y-10 animate-fadeUp">
        {/* Header row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-headline text-3xl md:text-4xl font-bold text-on-surface tracking-tight">
              Dashboard
            </h1>
            <p className="text-on-surface-variant/70 text-sm mt-1">
              {!isAuthenticated
                ? 'Sign in to view your contracts'
                : isLoadingProfile
                ? 'Loading your account…'
                : `Welcome back, ${displayName} · signed in via ${authProvider}`}
            </p>
            {/* Starknet address pill */}
            {starknetAddress && (
              <div className="flex items-center gap-2 mt-2">
                <span className="w-1.5 h-1.5 rounded-full bg-tertiary" />
                <span className="text-[10px] font-mono text-outline">
                  {starknetAddress.slice(0, 10)}…{starknetAddress.slice(-6)}
                </span>
                <span className="text-[9px] uppercase tracking-widest text-tertiary font-black">
                  Starknet Sepolia
                </span>
              </div>
            )}
          </div>
          <button
            onClick={() => navigate('/contract/new')}
            className="amber-gradient text-[#422d00] font-bold px-6 py-3 rounded-xl transition-all hover:brightness-110 hover:-translate-y-0.5 active:scale-95 shadow-lg shadow-primary/10 flex flex-col items-center self-start sm:self-auto"
          >
            <span className="flex items-center gap-2">
              + New contract
            </span>
            <span className="text-[9px] uppercase tracking-widest font-black opacity-80 mt-0.5">
              ✨ $0.00 Gas
            </span>
          </button>
        </div>

        {/* Stats grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            label="USDC balance"
            value={balanceLoading ? '…' : `$${balances.USDC}`}
            valueColor="text-primary"
            subtitle={starknetAddress ? '3 active contracts' : 'Connect wallet to see balance'}
            subtitleColor="text-tertiary font-bold"
            icon="account_balance_wallet"
            iconColor="text-primary"
          />
          <StatCard
            label="STRK balance"
            value={balanceLoading ? '…' : `${balances.STRK} STRK`}
            valueColor="text-tertiary"
            subtitle="▲ 4.2% APY via Vesu"
            subtitleColor="text-on-surface-variant/60"
            icon="trending_up"
            iconColor="text-tertiary"
          />
          <StatCard
            label="ETH balance"
            value={balanceLoading ? '…' : `${balances.ETH} ETH`}
            valueColor="text-on-surface"
            subtitle="Starknet L2"
            subtitleColor="text-on-surface-variant/60"
            icon="verified_user"
            iconColor="text-secondary"
          />
          <StatCard
            label="Gas spent"
            value="$0.00"
            valueColor="text-[#4A90E2]"
            subtitle="All tx sponsored by AVNU"
            subtitleColor="text-on-surface-variant/60"
            icon="auto_awesome"
            iconColor="text-[#4A90E2]"
          />
        </section>

        {/* Active contracts */}
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <h2 className="font-headline text-xl font-bold text-on-surface">Active contracts</h2>
            <span className="bg-primary/10 text-primary text-[10px] font-black px-2 py-0.5 rounded-full border border-primary/20">
              {MOCK_CONTRACTS.length}
            </span>
          </div>

          <div className="bg-surface-container-low rounded-2xl overflow-hidden ghost-border">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/5">
                    {['Contract', 'Parties', 'Amount', 'Status', 'Milestones', 'Yield'].map((h) => (
                      <th
                        key={h}
                        className="px-6 py-4 text-[10px] uppercase tracking-widest text-on-surface-variant font-black whitespace-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.03]">
                  {MOCK_CONTRACTS.map((c) => (
                    <ContractCard key={c.id} contract={c} />
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Completed contracts */}
        <section className="space-y-4 opacity-55 hover:opacity-100 transition-opacity duration-300">
          <div className="flex items-center gap-3">
            <h2 className="font-headline text-xl font-bold text-on-surface">Completed</h2>
            <span className="bg-surface-container-high text-on-surface-variant text-[10px] font-black px-2 py-0.5 rounded-full border border-white/10">
              {MOCK_COMPLETED_CONTRACTS.length}
            </span>
          </div>

          <div className="bg-surface-container-low rounded-2xl overflow-hidden ghost-border">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/5">
                    {['Contract', 'Parties', 'Amount', 'Status', 'Milestones', 'Yield'].map((h) => (
                      <th
                        key={h}
                        className="px-6 py-4 text-[10px] uppercase tracking-widest text-on-surface-variant font-black whitespace-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.03]">
                  {MOCK_COMPLETED_CONTRACTS.map((c) => (
                    <ContractCard key={c.id} contract={c} dimmed />
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>

      <footer className="mt-20 border-t border-white/5 bg-[#0C0F14]">
        <div className="flex flex-col md:flex-row justify-between items-center px-8 py-12 max-w-7xl mx-auto gap-6">
          <p className="text-[10px] uppercase tracking-wider text-[#8B8A87] font-sans">
            Built on Starknet · Powered by Starkzap SDK
          </p>
          <div className="flex gap-8">
            {['Gasless via AVNU', 'Yield via Vesu', 'Auth via Privy'].map((t) => (
              <a key={t} href="#" className="text-[10px] uppercase tracking-wider text-[#5A5957] hover:text-[#F0ECE4] transition-colors font-sans">
                {t}
              </a>
            ))}
          </div>
        </div>
      </footer>
    </div>
  )
}
