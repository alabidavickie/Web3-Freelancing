import { useStarkzap } from '../hooks/useStarkzap'

interface AuthButtonProps {
  variant?: 'nav' | 'hero'
}

export default function AuthButton({ variant = 'nav' }: AuthButtonProps) {
  const { ready, isAuthenticated, isLoadingProfile, wallet, starknetDeployed, signIn, signOut } =
    useStarkzap()

  // Privy SDK not yet initialised — show a skeleton so nothing is clickable prematurely
  if (!ready) {
    return (
      <div className="w-36 h-10 bg-white/5 rounded-lg animate-pulse" />
    )
  }

  // Signed in — authenticated but still loading the Starknet address from backend
  if (isAuthenticated && isLoadingProfile) {
    return (
      <div className="flex items-center gap-2 bg-surface-container-high px-4 py-2 rounded-lg">
        <span className="w-2 h-2 rounded-full bg-primary animate-pulse flex-shrink-0" />
        <span className="w-28 h-3 bg-white/10 rounded animate-pulse" />
      </div>
    )
  }

  // Signed in — show wallet address
  if (isAuthenticated && wallet) {
    return (
      <button
        onClick={signOut}
        className="group flex items-center gap-2 bg-surface-container-high hover:bg-surface-container-highest text-on-surface px-4 py-2 rounded-lg text-sm font-medium transition-all"
        title="Click to sign out"
      >
        {/* Status dot: green if Starknet deployed, amber if EVM-only */}
        <span
          className={`w-2 h-2 rounded-full flex-shrink-0 ${
            starknetDeployed ? 'bg-tertiary' : 'bg-primary animate-pulse'
          }`}
        />

        {/* Address */}
        <span className="font-mono text-xs transition-colors group-hover:text-primary">{wallet.displayAddress}</span>

        {/* Network badge */}
        <span className="hidden sm:block text-[9px] uppercase tracking-widest text-outline bg-white/5 px-1.5 py-0.5 rounded">
          {starknetDeployed ? 'Starknet' : 'Sepolia'}
        </span>

        {/* Sign-out icon — shows on hover */}
        <span className="material-symbols-outlined text-[14px] text-outline opacity-0 group-hover:opacity-100 transition-opacity">
          logout
        </span>
      </button>
    )
  }

  // Signed out — show sign-in button (ready is guaranteed true here)
  if (variant === 'nav') {
    return (
      <button
        onClick={signIn}
        className="amber-gradient text-[#422d00] font-semibold px-5 py-2.5 rounded-lg text-sm transition-all hover:brightness-105 hover:-translate-y-px active:scale-95"
      >
        Sign in
      </button>
    )
  }

  return (
    <button
      onClick={signIn}
      className="amber-gradient text-[#422d00] font-bold px-10 py-5 rounded-xl text-lg shadow-lg shadow-primary/10 transition-all hover:brightness-105 hover:-translate-y-0.5 active:scale-95"
    >
      Sign in with Google or Email
    </button>
  )
}

