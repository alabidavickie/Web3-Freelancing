import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import StatusBadge from '../components/StatusBadge'
import { MilestoneList } from '../components/MilestoneTracker'
import { useEscrow } from '../hooks/useEscrow'
import { MOCK_CONTRACTS, MOCK_COMPLETED_CONTRACTS } from '../lib/constants'

const ALL_CONTRACTS = [...MOCK_CONTRACTS, ...MOCK_COMPLETED_CONTRACTS]

export default function ContractDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { approveMilestone, raiseDispute, txState, lastTx } = useEscrow()
  const [showDisputeConfirm, setShowDisputeConfirm] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')

  const contract = ALL_CONTRACTS.find((c) => c.id === id)

  if (!contract) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <div className="max-w-7xl mx-auto px-6 py-20 text-center">
          <h1 className="font-headline text-3xl font-bold text-on-surface mb-4">Contract not found</h1>
          <button onClick={() => navigate('/dashboard')} className="text-primary hover:underline text-sm">
            ← Back to dashboard
          </button>
        </div>
      </div>
    )
  }

  const paid = contract.milestones.filter((m) => m.status === 'paid').length
  const total = contract.milestones.length
  const pct = total > 0 ? Math.round((paid / total) * 100) : 0
  const releasedAmount = contract.milestones
    .filter((m) => m.status === 'paid')
    .reduce((s, m) => s + m.amount, 0)
  const remainingAmount = contract.amount - releasedAmount
  const reviewMilestone = contract.milestones.find((m) => m.status === 'review')

  const isLoading = txState === 'pending'

  const handleApprove = async () => {
    if (!reviewMilestone) return
    const ok = await approveMilestone(contract.id, reviewMilestone.id, reviewMilestone.amount)
    if (ok) {
      setSuccessMsg(`$${reviewMilestone.amount} released successfully!`)
      setTimeout(() => setSuccessMsg(''), 4000)
    }
  }

  const handleDispute = async () => {
    if (!showDisputeConfirm) { setShowDisputeConfirm(true); return }
    const ok = await raiseDispute(contract.id)
    if (ok) {
      setSuccessMsg('Dispute raised. Our team will review within 24h.')
      setShowDisputeConfirm(false)
      setTimeout(() => setSuccessMsg(''), 5000)
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar />

      {/* Success toast */}
      {successMsg && (
        <div className="fixed top-20 right-6 z-50 bg-surface-container-high border border-tertiary/30 px-6 py-4 rounded-xl shadow-2xl animate-fadeUp max-w-sm">
          <div className="flex items-start gap-3">
            <span className="material-symbols-filled text-tertiary text-xl flex-shrink-0 mt-0.5">check_circle</span>
            <div>
              <p className="text-on-surface font-bold text-sm mb-1">
                {successMsg}{lastTx?.demo ? ' (demo)' : ''}
              </p>
              {lastTx && (
                <a
                  href={lastTx.explorerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary text-xs font-mono hover:underline"
                >
                  {lastTx.txHash.slice(0, 18)}… ↗
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-6 py-10 animate-fadeUp">
        {/* Back link */}
        <button
          onClick={() => navigate('/dashboard')}
          className="inline-flex items-center gap-2 text-[#8B8A87] hover:text-primary transition-colors text-sm font-medium mb-8 group"
        >
          <span className="material-symbols-outlined text-base group-hover:-translate-x-1 transition-transform">
            arrow_back
          </span>
          Back to dashboard
        </button>

        {/* Header */}
        <div className="mb-10">
          <h1 className="font-headline text-4xl md:text-5xl font-bold tracking-tight text-on-surface mb-3">
            {contract.title}
          </h1>
          <div className="flex flex-wrap items-center gap-3 text-sm text-on-surface-variant">
            <span>Created {contract.createdAt}</span>
            <span className="text-outline">·</span>
            <span className="flex items-center gap-1.5">
              {contract.client}
              <span className="material-symbols-outlined text-xs">arrow_forward</span>
              {contract.freelancer}
            </span>
            <StatusBadge status={contract.status} pulse={contract.status === 'active'} />
          </div>
        </div>

        {/* Two column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-8">
          {/* Main column */}
          <div className="space-y-6">
            {/* Yield hero card */}
            <div className="relative group">
              <div className="absolute -inset-[1px] bg-gradient-to-r from-primary/40 via-primary/10 to-transparent rounded-[15px]" />
              <div className="relative bg-surface-container rounded-[14px] p-8 flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-black tracking-widest text-primary uppercase mb-2">
                    ★ Yield earned on escrow
                  </p>
                  <h2 className="font-headline text-4xl text-primary font-bold">
                    +${contract.yieldEarned.toFixed(2)}
                  </h2>
                  <p className="text-on-surface-variant text-sm mt-2">
                    ${contract.amount.toLocaleString()} deposited into Vesu · 4.2% APY · 19 days accrued
                  </p>
                </div>
                <div className="text-right hidden sm:block">
                  <p className="text-on-surface font-semibold text-lg">Vesu</p>
                  <p className="text-tertiary font-medium flex items-center justify-end gap-1 text-sm">
                    <span className="material-symbols-outlined text-sm">trending_up</span>
                    4.2% APY
                  </p>
                </div>
              </div>
            </div>

            {/* Milestones */}
            <div className="bg-surface-container rounded-[14px] overflow-hidden">
              <div className="px-8 py-6 border-b border-white/5 flex justify-between items-center">
                <h3 className="text-sm font-black uppercase tracking-widest text-outline">Milestones</h3>
                <span className="text-xs font-bold text-outline">
                  {paid} of {total} completed
                </span>
              </div>
              <MilestoneList milestones={contract.milestones} />
            </div>

            {/* Approve action */}
            {reviewMilestone && (
              <div className="bg-surface-container-low rounded-[14px] p-8 flex flex-col items-center justify-center text-center space-y-3">
                <button
                  onClick={handleApprove}
                  disabled={isLoading}
                  className="w-full max-w-md bg-tertiary text-[#003920] font-bold py-4 rounded-[10px] flex items-center justify-center gap-2 text-lg hover:brightness-110 transition-all shadow-xl shadow-tertiary/10 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isLoading ? (
                    <>
                      <span className="w-5 h-5 border-2 border-[#003920]/30 border-t-[#003920] rounded-full animate-spin" />
                      Releasing payment…
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined">check_circle</span>
                      Approve & release ${reviewMilestone.amount.toLocaleString()}
                    </>
                  )}
                </button>
                <p className="text-[11px] font-bold text-tertiary uppercase tracking-[0.15em] flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-xs">auto_awesome</span>
                  Withdraws from Vesu + transfers to freelancer · $0.00 gas
                </p>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <aside className="space-y-6">
            {/* Contract details */}
            <div className="bg-surface-container p-6 rounded-[14px] space-y-6">
              <div>
                <p className="text-[10px] font-black tracking-widest text-outline uppercase mb-4">
                  Financial overview
                </p>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-on-surface-variant">Total value</span>
                    <span className="font-headline font-bold text-primary">${contract.amount.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-on-surface-variant">Released</span>
                    <span className="font-headline font-bold text-tertiary">${releasedAmount.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-on-surface-variant">Remaining</span>
                    <span className="font-headline font-bold">${remainingAmount.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-on-surface-variant">Yield earned</span>
                    <span className="font-headline font-bold text-primary">+${contract.yieldEarned.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-on-surface-variant">Token</span>
                    <div className="flex items-center gap-1.5">
                      <div className="w-4 h-4 rounded-full bg-blue-500 flex items-center justify-center text-[8px] font-bold text-white">S</div>
                      <span className="font-bold text-sm">{contract.token}</span>
                    </div>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-on-surface-variant">Network</span>
                    <span className="font-bold text-sm">Starknet</span>
                  </div>
                </div>
              </div>

              {/* Parties */}
              <div className="pt-6 border-t border-white/5">
                <p className="text-[10px] font-black tracking-widest text-outline uppercase mb-4">Participants</p>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-surface-container-high flex items-center justify-center text-xs font-bold text-on-surface-variant">
                      D
                    </div>
                    <div>
                      <p className="text-xs font-bold text-on-surface">{contract.client}</p>
                      <p className="text-[10px] text-on-surface-variant">Client (Buyer)</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold text-primary">
                      {contract.freelancer.slice(1, 2).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-on-surface">{contract.freelancer}</p>
                      <p className="text-[10px] text-on-surface-variant">Freelancer (Seller)</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Timeline */}
              <div className="pt-6 border-t border-white/5">
                <p className="text-[10px] font-black tracking-widest text-outline uppercase mb-4">Timeline</p>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">Created</span>
                    <span className="font-medium">{contract.createdAt}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">Last activity</span>
                    <span className="font-medium">Today</span>
                  </div>
                  <div className="flex justify-between items-center mt-3">
                    <span className="text-on-surface-variant text-[10px] uppercase tracking-widest font-black">Progress</span>
                    <span className="text-xs font-bold text-primary">{pct}%</span>
                  </div>
                  <div className="w-full bg-surface-container-highest h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-primary h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Dispute button */}
            {showDisputeConfirm ? (
              <div className="bg-error/5 border border-error/20 rounded-[10px] p-4 space-y-3">
                <p className="text-sm text-error font-medium">
                  Are you sure? A dispute will freeze the contract and notify both parties.
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={handleDispute}
                    disabled={isLoading}
                    className="flex-1 py-2 text-sm font-bold text-error border border-error/30 rounded-lg hover:bg-error/10 transition-colors disabled:opacity-60"
                  >
                    {isLoading ? 'Filing…' : 'Confirm dispute'}
                  </button>
                  <button
                    onClick={() => setShowDisputeConfirm(false)}
                    className="flex-1 py-2 text-sm font-medium text-on-surface-variant border border-white/10 rounded-lg hover:bg-white/5 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={handleDispute}
                className="w-full flex items-center justify-center gap-2 py-4 text-sm font-bold text-error border border-error/10 rounded-[10px] hover:bg-error/5 transition-colors"
              >
                <span className="material-symbols-outlined text-base">report</span>
                Raise dispute
              </button>
            )}
          </aside>
        </div>
      </main>

      <footer className="mt-20 border-t border-white/5 bg-[#0C0F14]">
        <div className="flex flex-col md:flex-row justify-between items-center px-8 py-12 max-w-7xl mx-auto gap-8">
          <p className="text-[10px] uppercase tracking-wider text-[#8B8A87] font-sans">
            Built on Starknet · Powered by Starkzap SDK
          </p>
          <div className="flex flex-wrap justify-center gap-6 text-[#5A5957] text-[10px] uppercase tracking-wider font-sans">
            <a href="#" className="hover:text-[#F0ECE4] transition-colors">Gasless via AVNU</a>
            <a href="#" className="hover:text-[#F0ECE4] transition-colors">Yield via Vesu</a>
            <a href="#" className="hover:text-[#F0ECE4] transition-colors">Auth via Privy</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
