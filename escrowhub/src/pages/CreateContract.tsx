import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { useEscrow } from '../hooks/useEscrow'
import { useStarkzap } from '../hooks/useStarkzap'

interface MilestoneRow {
  id: string
  title: string
  amount: string
}

const DEFAULT_MILESTONES: MilestoneRow[] = [
  { id: '1', title: 'Design Discovery & Wireframing', amount: '500' },
  { id: '2', title: 'UI/UX Prototype Delivery', amount: '750' },
  { id: '3', title: 'Final Assets & Documentation', amount: '750' },
]

export default function CreateContract() {
  const navigate = useNavigate()
  const { isAuthenticated, signIn } = useStarkzap()
  const { createContract, txState, txError, lastTx } = useEscrow()

  const [projectName, setProjectName] = useState('')
  const [freelancer, setFreelancer] = useState('')
  const [token, setToken] = useState<'USDC' | 'STRK' | 'ETH'>('USDC')
  const [milestones, setMilestones] = useState<MilestoneRow[]>(DEFAULT_MILESTONES)

  const total = milestones.reduce((sum, m) => sum + (parseFloat(m.amount) || 0), 0)
  const isLoading = txState === 'pending'
  const isSuccess = txState === 'success'

  const addMilestone = () => {
    setMilestones((prev) => [
      ...prev,
      { id: Date.now().toString(), title: '', amount: '' },
    ])
  }

  const removeMilestone = (id: string) => {
    setMilestones((prev) => prev.filter((m) => m.id !== id))
  }

  const updateMilestone = (id: string, field: 'title' | 'amount', value: string) => {
    setMilestones((prev) => prev.map((m) => (m.id === id ? { ...m, [field]: value } : m)))
  }

  const handleSubmit = async () => {
    if (!isAuthenticated) { signIn(); return }
    const txHash = await createContract({
      title: projectName || 'Untitled project',
      freelancer,
      token,
      milestones: milestones.map((m) => ({ title: m.title, amount: parseFloat(m.amount) || 0 })),
    })
    if (txHash) {
      // Navigate after a short delay so the user can see the success state
      setTimeout(() => navigate('/dashboard'), 2000)
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar />

      {/* Success toast */}
      {isSuccess && lastTx && (
        <div className="fixed top-20 right-6 z-50 bg-surface-container-high border border-tertiary/30 px-6 py-4 rounded-xl shadow-2xl animate-fadeUp max-w-sm">
          <div className="flex items-start gap-3">
            <span className="material-symbols-filled text-tertiary text-xl flex-shrink-0 mt-0.5">check_circle</span>
            <div>
              <p className="text-on-surface font-bold text-sm mb-1">
                Contract created!{lastTx.demo ? ' (demo)' : ''}
              </p>
              <a
                href={lastTx.explorerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary text-xs font-mono hover:underline"
              >
                {lastTx.txHash.slice(0, 18)}…
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Error toast */}
      {txError && (
        <div className="fixed top-20 right-6 z-50 bg-surface-container-high border border-error/30 px-6 py-4 rounded-xl shadow-2xl animate-fadeUp max-w-sm">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-error text-xl flex-shrink-0">error</span>
            <p className="text-on-surface text-sm">{txError}</p>
          </div>
        </div>
      )}

      <main className="max-w-4xl mx-auto px-6 py-12 mb-24 animate-fadeUp">
        {/* Back */}
        <button
          onClick={() => navigate('/dashboard')}
          className="inline-flex items-center gap-2 text-sm font-medium text-outline hover:text-primary transition-colors mb-10 group"
        >
          <span className="material-symbols-outlined text-base group-hover:-translate-x-1 transition-transform">
            arrow_back
          </span>
          Back to dashboard
        </button>

        {/* Header */}
        <header className="mb-12">
          <h1 className="font-headline text-4xl md:text-5xl font-bold text-on-surface mb-4 tracking-tight">
            New contract
          </h1>
          <p className="text-on-surface-variant text-lg max-w-2xl leading-relaxed">
            Define your project, set milestones, and deposit — all in one gasless step.
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Form */}
          <div className="lg:col-span-8 space-y-8">
            {/* Project Identity */}
            <section className="bg-surface-container-low rounded-2xl p-8 border border-white/5">
              <h2 className="text-[10px] font-black uppercase tracking-widest text-outline mb-6">
                Contract Identity
              </h2>
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-on-surface-variant mb-2">
                    Project name
                  </label>
                  <input
                    type="text"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    placeholder="e.g., Website redesign"
                    className="w-full bg-surface-container-lowest text-on-surface px-4 py-3.5 rounded-xl border border-white/5 focus:border-primary/30 focus:ring-1 focus:ring-primary/30 placeholder:text-outline/50 transition-all outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-on-surface-variant mb-2">
                      Freelancer address
                    </label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 material-symbols-outlined text-outline/50 text-lg">
                        person_search
                      </span>
                      <input
                        type="text"
                        value={freelancer}
                        onChange={(e) => setFreelancer(e.target.value)}
                        placeholder="@username or 0x address"
                        className="w-full bg-surface-container-lowest text-on-surface pl-11 pr-4 py-3.5 rounded-xl border border-white/5 focus:border-primary/30 focus:ring-1 focus:ring-primary/30 placeholder:text-outline/50 transition-all outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-on-surface-variant mb-2">
                      Payment token
                    </label>
                    <div className="relative">
                      <select
                        value={token}
                        onChange={(e) => setToken(e.target.value as 'USDC' | 'STRK' | 'ETH')}
                        className="w-full appearance-none bg-surface-container-lowest text-on-surface px-4 py-3.5 rounded-xl border border-white/5 focus:border-primary/30 focus:ring-1 focus:ring-primary/30 cursor-pointer outline-none transition-all"
                      >
                        <option value="USDC">USDC (Starknet)</option>
                        <option value="STRK">STRK (Native)</option>
                        <option value="ETH">ETH (L2)</option>
                      </select>
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 material-symbols-outlined text-outline/50 pointer-events-none">
                        keyboard_arrow_down
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Milestones */}
            <section className="bg-surface-container-low rounded-2xl p-8 border border-white/5">
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-[10px] font-black uppercase tracking-widest text-outline">
                  Milestones
                </h2>
                <span className="text-[10px] bg-tertiary/10 text-tertiary px-2 py-0.5 rounded-full font-black uppercase tracking-wide">
                  Smart release enabled
                </span>
              </div>

              <div className="space-y-4">
                {milestones.map((m, i) => (
                  <div key={m.id} className="flex items-center gap-4 group">
                    {/* Number circle */}
                    <div className="flex-shrink-0 w-8 h-8 rounded-full border border-primary/40 flex items-center justify-center text-primary font-bold text-xs">
                      {i + 1}
                    </div>

                    {/* Inputs */}
                    <div className="flex-grow grid grid-cols-12 gap-3 bg-surface-container-lowest p-3 rounded-xl">
                      <div className="col-span-8">
                        <input
                          type="text"
                          value={m.title}
                          onChange={(e) => updateMilestone(m.id, 'title', e.target.value)}
                          placeholder="Milestone description"
                          className="w-full bg-transparent border-none text-on-surface text-sm outline-none placeholder:text-outline/40"
                        />
                      </div>
                      <div className="col-span-4 flex items-center gap-2">
                        <span className="text-outline/50 font-medium text-sm">$</span>
                        <input
                          type="number"
                          value={m.amount}
                          onChange={(e) => updateMilestone(m.id, 'amount', e.target.value)}
                          placeholder="0"
                          className="w-full bg-transparent border-none text-on-surface text-sm font-bold serif-numbers text-right outline-none placeholder:text-outline/40"
                        />
                      </div>
                    </div>

                    {/* Delete */}
                    <button
                      onClick={() => removeMilestone(m.id)}
                      className="opacity-0 group-hover:opacity-100 text-outline/30 hover:text-error transition-all"
                    >
                      <span className="material-symbols-outlined">delete</span>
                    </button>
                  </div>
                ))}
              </div>

              {/* Add milestone */}
              <button
                onClick={addMilestone}
                className="w-full mt-6 py-4 border border-dashed border-primary/30 rounded-xl flex items-center justify-center gap-2 text-primary hover:bg-primary/5 transition-all group"
              >
                <span className="material-symbols-outlined text-lg group-hover:scale-110 transition-transform">
                  add_circle
                </span>
                <span className="font-bold text-sm">Add milestone</span>
              </button>
            </section>
          </div>

          {/* Summary sidebar */}
          <div className="lg:col-span-4 space-y-6">
            {/* Total card */}
            <div className="amber-gradient rounded-2xl p-6 shadow-2xl relative overflow-hidden group">
              <div className="absolute -right-8 -top-8 w-32 h-32 bg-white/10 rounded-full blur-3xl group-hover:scale-125 transition-transform" />
              <div className="relative z-10">
                <p className="text-[#553b00] text-[10px] font-black uppercase tracking-wider mb-2 opacity-80">
                  Final settlement
                </p>
                <h3 className="text-[#422d00] text-2xl font-headline font-bold mb-4">
                  Total{' '}
                  <span className="serif-numbers">
                    ${total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </h3>
                <div className="bg-white/10 backdrop-blur-sm rounded-lg px-3 py-2 inline-flex items-center gap-2">
                  <span className="material-symbols-filled text-[#44c182] text-sm">stars</span>
                  <span className="text-[#422d00] text-xs font-bold">Yield enabled</span>
                  <span className="text-[#44c182] text-xs font-bold serif-numbers">~4.2% APY</span>
                </div>
              </div>
            </div>

            {/* Info box */}
            <div className="bg-surface-container-low rounded-2xl p-6 border border-white/5">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <span className="material-symbols-outlined text-primary">info</span>
                </div>
                <div>
                  <h4 className="text-sm font-bold text-on-surface mb-1">Fee-less interaction</h4>
                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    This will approve {token}, create the escrow contract, and deposit funds into Vesu — all in one gasless click. Transaction sponsored by{' '}
                    <span className="text-primary font-bold">AVNU Paymaster</span>.
                  </p>
                </div>
              </div>
            </div>

            {/* Fee breakdown */}
            <div className="px-2 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-xs text-outline">Network fee</span>
                <span className="text-xs text-tertiary font-bold serif-numbers">$0.00</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-outline">Escrow fee (0.5%)</span>
                <span className="text-xs text-on-surface font-medium serif-numbers">
                  ${(total * 0.005).toFixed(2)}
                </span>
              </div>
              <div className="h-px bg-white/5" />
              <div className="flex justify-between items-center">
                <span className="text-sm font-bold text-on-surface">You deposit</span>
                <span className="text-sm font-bold text-primary serif-numbers">
                  ${(total + total * 0.005).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            {/* Submit */}
            <div className="pt-2">
              <button
                onClick={handleSubmit}
                disabled={isLoading || isSuccess || total === 0}
                className="amber-gradient w-full py-5 rounded-2xl font-bold text-[#422d00] text-lg shadow-xl hover:shadow-primary/20 hover:brightness-105 hover:-translate-y-0.5 active:scale-95 transition-all flex flex-col items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
              >
                {isLoading ? (
                  <>
                    <span className="flex items-center gap-2">
                      <span className="w-5 h-5 border-2 border-[#422d00]/30 border-t-[#422d00] rounded-full animate-spin" />
                      Creating contract…
                    </span>
                    <span className="text-[10px] font-label font-black uppercase tracking-widest opacity-70">
                      Gasless transaction in progress
                    </span>
                  </>
                ) : isSuccess ? (
                  <>
                    <span className="flex items-center gap-2">
                      <span className="material-symbols-filled text-xl">check_circle</span>
                      Contract created!
                    </span>
                    <span className="text-[10px] font-label font-black uppercase tracking-widest opacity-70">
                      Redirecting to dashboard…
                    </span>
                  </>
                ) : !isAuthenticated ? (
                  <>
                    <span className="flex items-center gap-2">
                      Sign in to continue
                      <span className="material-symbols-outlined text-xl">login</span>
                    </span>
                    <span className="text-[10px] font-label font-black uppercase tracking-widest opacity-80">
                      Google · email
                    </span>
                  </>
                ) : (
                  <>
                    <span className="flex items-center gap-2">
                      Create & deposit
                      <span className="material-symbols-outlined text-xl">arrow_forward</span>
                    </span>
                    <span className="text-[10px] font-label font-black uppercase tracking-widest opacity-80">
                      ✨ $0.00 gas
                    </span>
                  </>
                )}
              </button>
              <p className="text-center text-[10px] text-outline mt-4 leading-relaxed">
                Powered by Starkzap SDK on Starknet
              </p>
            </div>
          </div>
        </div>
      </main>

      <footer className="bg-[#0C0F14] border-t border-white/5">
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
