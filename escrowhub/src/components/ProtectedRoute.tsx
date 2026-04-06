import { Navigate } from 'react-router-dom'
import { usePrivy } from '@privy-io/react-auth'

interface ProtectedRouteProps {
  children: React.ReactNode
}

/**
 * Wraps a route so only authenticated users can see it.
 * If the user hasn't signed in yet, they are redirected to the landing page.
 * While Privy is still initializing, shows a loading skeleton.
 */
export default function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { ready, authenticated } = usePrivy()

  // Privy SDK still loading — show a full-screen skeleton
  if (!ready) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 amber-gradient rounded-2xl flex items-center justify-center text-[#0C0F14] font-black text-xl animate-pulse">
            E
          </div>
          <p className="text-on-surface-variant text-sm animate-pulse">Loading…</p>
        </div>
      </div>
    )
  }

  // Not authenticated — redirect to landing page
  if (!authenticated) {
    return <Navigate to="/" replace />
  }

  // Authenticated — render the page
  return <>{children}</>
}
