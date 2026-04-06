import { useNavigate } from 'react-router-dom'
import { usePrivy } from '@privy-io/react-auth'
import Navbar from '../components/Navbar'

const FEATURES = [
  {
    icon: 'account_circle',
    iconColor: 'text-primary',
    iconBg: 'bg-primary/10',
    title: 'Sign in with Google',
    desc: 'No wallet extensions or seed phrases required. Login securely with your social account powered by Privy and smart-contract abstraction.',
  },
  {
    icon: 'bolt',
    iconColor: 'text-tertiary',
    iconBg: 'bg-tertiary/10',
    title: 'Zero gas fees',
    desc: "We sponsor all transaction costs via AVNU. Experience the speed of Starknet without ever worrying about paying a cent in gas.",
  },
  {
    icon: 'trending_up',
    iconColor: 'text-primary',
    iconBg: 'bg-primary/10',
    title: 'Earn while locked',
    desc: "While funds are in escrow, they aren't sitting idle. Earn 4%+ APY via Vesu lending protocol — paid back when you release.",
  },
]

const TRUST_STATS = [
  { value: '$0.00', valueColor: 'text-tertiary', label: 'Gas fees paid' },
  { value: '4.2%', valueColor: 'text-primary', label: 'Current yield APY' },
  { value: '<5 min', valueColor: 'text-on-surface', label: 'Setup time' },
  { value: '100%', valueColor: 'text-on-surface', label: 'Self-custody' },
]

const STEPS = [
  {
    num: 1,
    title: 'Sign in',
    desc: 'Use your Google or X account. A secure account is created silently — no seed phrases, no extensions.',
  },
  {
    num: 2,
    title: 'Create a contract',
    desc: 'Define milestones, set amounts, and invite your freelancer. Everything in one gasless step.',
  },
  {
    num: 3,
    title: 'Funds earn yield',
    desc: 'While escrowed, USDC earns yield via Vesu lending. Your money works while it waits.',
  },
  {
    num: 4,
    title: 'Release on approval',
    desc: 'Approve milestones and funds release instantly. No gas. No delays. No middleman.',
  },
]

export default function Landing() {
  const navigate = useNavigate()
  const { ready, authenticated, login } = usePrivy()

  /**
   * If the user is not signed in, open the Privy login modal.
   * If they are already signed in, navigate to the target page.
   */
  function handleProtectedNav(path: string) {
    if (ready && authenticated) {
      navigate(path)
    } else {
      login()
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar />

      {/* Hero */}
      <section className="relative pt-28 pb-32 hero-glow overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 text-center animate-fadeUp">
          {/* Live badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20 mb-10">
            <span className="w-2 h-2 rounded-full bg-tertiary animate-pulse" />
            <span className="text-primary text-[10px] font-black tracking-widest uppercase font-sans">
              Live on Starknet Sepolia
            </span>
          </div>

          {/* Headline */}
          <h1 className="font-headline text-5xl md:text-7xl font-bold leading-tight mb-8 max-w-4xl mx-auto text-on-surface tracking-tight">
            Escrow that{' '}
            <span className="text-primary italic">earns</span>{' '}
            while it protects
          </h1>

          <p className="text-lg md:text-xl text-on-surface-variant max-w-2xl mx-auto mb-14 font-light leading-relaxed font-body">
            Hire freelancers, lock payments in escrow, and earn yield on every dollar — all gasless, all from your Google account.
          </p>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-20">
            <div className="flex flex-col items-center gap-2">
              <button
                onClick={() => handleProtectedNav('/contract/new')}
                className="amber-gradient text-[#422d00] font-bold px-10 py-5 rounded-xl text-lg shadow-lg shadow-primary/10 transition-all hover:brightness-110 hover:-translate-y-0.5 active:scale-95"
              >
                Create a contract
              </button>
              <span className="text-[10px] uppercase tracking-widest text-tertiary font-black font-sans">
                ✨ $0.00 Gas
              </span>
            </div>
            <button
              onClick={() => handleProtectedNav('/dashboard')}
              className="border border-outline-variant/30 text-on-surface font-semibold px-10 py-5 rounded-xl text-lg hover:bg-white/5 transition-all active:scale-95"
            >
              {authenticated ? 'Go to dashboard' : 'Get started'}
            </button>
          </div>

          {/* Dashboard preview placeholder */}
          <div className="relative max-w-5xl mx-auto rounded-2xl border border-white/5 bg-surface-container-low p-2 shadow-2xl">
            <div className="rounded-xl overflow-hidden bg-surface-container aspect-video flex items-center justify-center">
              <div className="text-center space-y-4 p-12">
                <div className="w-16 h-16 amber-gradient rounded-2xl flex items-center justify-center text-[#0C0F14] font-black text-2xl mx-auto">
                  E
                </div>
                <p className="text-on-surface-variant text-sm font-body">
                  Dashboard preview — sign in to explore
                </p>
                <button
                  onClick={() => handleProtectedNav('/dashboard')}
                  className="text-primary text-sm font-bold hover:underline"
                >
                  {authenticated ? 'Go to dashboard →' : 'Sign in to explore →'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust bar */}
      <div className="bg-surface-container-low border-y border-white/5">
        <div className="max-w-7xl mx-auto px-6 py-10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {TRUST_STATS.map((stat, i) => (
              <div key={stat.label} className={`text-center ${i < 3 ? 'md:border-r border-white/5' : ''}`}>
                <p className={`text-2xl font-bold serif-numbers ${stat.valueColor}`}>{stat.value}</p>
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#8B8A87] mt-1 font-sans">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Feature cards */}
      <section className="py-32 px-6 max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="font-headline text-4xl md:text-5xl font-bold text-on-surface mb-4">
            Built for the future of work
          </h2>
          <p className="text-on-surface-variant text-lg max-w-xl mx-auto font-light">
            Everything you need to pay and get paid — without the complexity of crypto.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="p-8 rounded-3xl bg-surface-container-low hover:bg-surface-container-high transition-all duration-300 group border border-transparent hover:border-white/5 cursor-default"
            >
              <div className={`w-12 h-12 rounded-2xl ${f.iconBg} flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-200`}>
                <span className={`material-symbols-filled text-xl ${f.iconColor}`}>{f.icon}</span>
              </div>
              <h3 className="font-headline text-2xl font-bold mb-4 text-on-surface">{f.title}</h3>
              <p className="text-on-surface-variant font-light leading-relaxed font-body">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="py-32 bg-surface-container-lowest">
        <div className="max-w-3xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="font-headline text-4xl md:text-5xl font-bold text-on-surface mb-4">
              How it works
            </h2>
            <p className="text-on-surface-variant text-lg font-light">
              From sign-in to payment — four gasless steps.
            </p>
          </div>

          <div className="relative space-y-0">
            {/* Vertical connecting line */}
            <div className="absolute left-5 top-10 bottom-10 w-px bg-white/5" />

            {STEPS.map((step) => (
              <div key={step.num} className="relative flex gap-8 pb-12 last:pb-0">
                <div className="flex-shrink-0 w-10 h-10 rounded-full border border-primary/40 bg-surface-container-lowest flex items-center justify-center text-primary font-bold serif-numbers z-10">
                  {step.num}
                </div>
                <div className="pt-1.5">
                  <h4 className="font-bold text-xl text-on-surface mb-2">{step.title}</h4>
                  <p className="text-on-surface-variant font-light leading-relaxed font-body">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA banner */}
      <section className="py-24 px-6 max-w-7xl mx-auto text-center">
        <div className="max-w-2xl mx-auto">
          <h2 className="font-headline text-4xl md:text-5xl font-bold text-on-surface mb-6">
            Ready to get started?
          </h2>
          <p className="text-on-surface-variant text-lg mb-10 font-light">
            Create your first escrow contract in under 5 minutes. No crypto knowledge required.
          </p>
          <button
            onClick={() => handleProtectedNav('/contract/new')}
            className="amber-gradient text-[#422d00] font-bold px-12 py-5 rounded-xl text-lg shadow-xl shadow-primary/10 transition-all hover:brightness-110 hover:-translate-y-0.5 active:scale-95"
          >
            Create a contract — $0.00 gas
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#0C0F14] border-t border-white/5">
        <div className="max-w-7xl mx-auto px-8 py-12">
          <div className="flex flex-col md:flex-row justify-between items-center gap-8">
            <div>
              <div className="flex items-center gap-2 text-lg font-bold text-[#F0ECE4] font-sans mb-2">
                <div className="w-6 h-6 amber-gradient rounded flex items-center justify-center text-[#0C0F14] text-xs font-black">
                  E
                </div>
                EscrowHub
              </div>
              <p className="text-[10px] uppercase tracking-wider text-[#8B8A87] font-sans">
                Built on Starknet · Powered by Starkzap SDK · Gasless via AVNU · Yield via Vesu · Auth via Privy
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-8 text-[10px] uppercase tracking-wider text-[#5A5957] font-sans">
              <a href="#" className="hover:text-[#F0ECE4] transition-colors">Gasless via AVNU</a>
              <a href="#" className="hover:text-[#F0ECE4] transition-colors">Yield via Vesu</a>
              <a href="#" className="hover:text-[#F0ECE4] transition-colors">Auth via Privy</a>
            </div>
          </div>
          <div className="border-t border-white/5 mt-8 pt-8 text-center">
            <p className="text-[10px] uppercase tracking-[0.3em] text-[#32353b] font-sans">
              © 2026 EscrowHub. Finality in every transaction.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
