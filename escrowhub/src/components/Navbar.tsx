import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { usePrivy } from '@privy-io/react-auth'
import AuthButton from './AuthButton'

export default function Navbar() {
  const { pathname } = useLocation()
  const { ready, authenticated } = usePrivy()
  const [menuOpen, setMenuOpen] = useState(false)

  // Only show internal links after sign-in
  const links = [
    { label: 'Home', to: '/', alwaysShow: true },
    { label: 'Dashboard', to: '/dashboard', alwaysShow: false },
    { label: 'New contract', to: '/contract/new', alwaysShow: false },
  ].filter((link) => link.alwaysShow || (ready && authenticated))

  return (
    <nav className="glass-nav border-b border-white/5 sticky top-0 z-50">
      <div className="flex justify-between items-center w-full px-6 py-4 max-w-7xl mx-auto">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 text-xl font-bold text-[#F0ECE4] font-sans no-underline group">
          <div className="w-8 h-8 amber-gradient rounded-lg flex items-center justify-center text-[#0C0F14] font-black text-sm shadow-lg shadow-primary/20 group-hover:scale-110 transition-transform">
            E
          </div>
          <div className="flex flex-col -space-y-1">
            <span>EscrowHub</span>
            <span className="text-[10px] uppercase tracking-widest text-tertiary font-black opacity-80">
              Starknet Beta
            </span>
          </div>
        </Link>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-8 text-sm font-medium tracking-tight font-sans">
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`transition-colors duration-200 no-underline ${
                pathname === link.to
                  ? 'text-primary font-semibold'
                  : 'text-[#8B8A87] hover:text-[#F0ECE4]'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* Right side */}
        <div className="flex items-center gap-3">
          <AuthButton variant="nav" />
          {/* Mobile hamburger */}
          <button
            className="md:hidden flex flex-col gap-1.5 p-1.5"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
          >
            <span className={`block w-5 h-0.5 bg-[#8B8A87] transition-all ${menuOpen ? 'rotate-45 translate-y-2' : ''}`} />
            <span className={`block w-5 h-0.5 bg-[#8B8A87] transition-all ${menuOpen ? 'opacity-0' : ''}`} />
            <span className={`block w-5 h-0.5 bg-[#8B8A87] transition-all ${menuOpen ? '-rotate-45 -translate-y-2' : ''}`} />
          </button>
        </div>
      </div>

      {/* Mobile dropdown */}
      {menuOpen && (
        <div className="md:hidden border-t border-white/5 bg-[#0C0F14]/95 px-6 py-4 space-y-3">
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              onClick={() => setMenuOpen(false)}
              className={`block py-2 text-sm font-medium no-underline transition-colors ${
                pathname === link.to ? 'text-primary' : 'text-[#8B8A87]'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </div>
      )}
    </nav>
  )
}
