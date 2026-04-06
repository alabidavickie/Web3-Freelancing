// ─── Color Palette ───────────────────────────────────────────────────────────
export const COLORS = {
  // Backgrounds
  bg: '#0C0F14',
  bgCard: '#141820',
  bgCardHover: '#1A1F2A',
  bgSurface: '#111319',
  bgSurfaceContainer: '#1d2025',
  bgSurfaceContainerLow: '#191c21',
  bgSurfaceContainerHigh: '#272a30',
  bgSurfaceContainerHighest: '#32353b',
  bgSurfaceContainerLowest: '#0b0e13',

  // Accent
  amber: '#D4A44A',
  amberLight: '#f2bf62',
  amberSoft: 'rgba(212,164,74,0.12)',

  // Text
  textPrimary: '#F0ECE4',
  textSecondary: '#8B8A87',
  textMuted: '#5A5957',

  // Status
  green: '#3DBB7D',
  greenLight: '#63dd9c',
  red: '#E05252',
  redLight: '#ffb4ab',
  blue: '#4A9EE5',
  orange: '#E5924A',

  // Borders
  border: 'rgba(255,255,255,0.06)',
} as const

// ─── Contract Addresses (Starknet Sepolia) ───────────────────────────────────
export const CONTRACT_ADDRESSES = {
  escrow: '0x0000000000000000000000000000000000000000',
  usdc: '0x053c91253bc9682c04929ca02ed00b3e423f6710d2ee7e0d5ebb06f3ecf368a8',
  strk: '0x04718f5a0fc34cc1af16a1cdee98ffb20c31f5cd61d6ab07201858f4287c938d',
  eth: '0x049d36570d4e46f48e99674bd3fcc84644ddd6b96f7c741b1562b82f9e004dc7',
} as const

// ─── APY & Yield ─────────────────────────────────────────────────────────────
export const VESU_APY = 4.2

// ─── Network ─────────────────────────────────────────────────────────────────
export const NETWORK = 'sepolia' as const
export const PAYMASTER_URL = 'https://sepolia.paymaster.avnu.fi'

// ─── Mock Data ────────────────────────────────────────────────────────────────
export type ContractStatus = 'active' | 'review' | 'completed' | 'disputed'
export type MilestoneStatus = 'paid' | 'review' | 'pending' | 'active'

export interface Milestone {
  id: string
  title: string
  amount: number
  status: MilestoneStatus
  date?: string
}

export interface Contract {
  id: string
  ref: string
  title: string
  client: string
  freelancer: string
  amount: number
  token: 'USDC' | 'STRK' | 'ETH'
  status: ContractStatus
  milestones: Milestone[]
  yieldEarned: number
  createdAt: string
}

export const MOCK_CONTRACTS: Contract[] = [
  {
    id: '1',
    ref: 'ESC-8821',
    title: 'Brand identity redesign',
    client: 'You',
    freelancer: '@sarah_designs',
    amount: 2000,
    token: 'USDC',
    status: 'active',
    yieldEarned: 8.34,
    createdAt: 'Mar 15, 2026',
    milestones: [
      { id: 'm1', title: 'Research & mood board', amount: 300, status: 'paid', date: 'Released Mar 20' },
      { id: 'm2', title: 'Logo concepts (3 options)', amount: 500, status: 'paid', date: 'Released Mar 28' },
      { id: 'm3', title: 'Brand guidelines document', amount: 700, status: 'review', date: 'Submitted Apr 1' },
      { id: 'm4', title: 'Social media templates', amount: 500, status: 'pending' },
    ],
  },
  {
    id: '2',
    ref: 'ESC-9012',
    title: 'Mobile app MVP',
    client: 'You',
    freelancer: '@devstudio_ng',
    amount: 1500,
    token: 'USDC',
    status: 'review',
    yieldEarned: 5.12,
    createdAt: 'Mar 22, 2026',
    milestones: [
      { id: 'm1', title: 'UI/UX Wireframes', amount: 500, status: 'paid', date: 'Released Mar 30' },
      { id: 'm2', title: 'Frontend development', amount: 700, status: 'review', date: 'Submitted Apr 2' },
      { id: 'm3', title: 'Backend integration', amount: 300, status: 'pending' },
    ],
  },
  {
    id: '3',
    ref: 'ESC-7762',
    title: 'Smart contract audit',
    client: '@auditor_xyz',
    freelancer: 'You',
    amount: 700,
    token: 'USDC',
    status: 'active',
    yieldEarned: 1.03,
    createdAt: 'Apr 1, 2026',
    milestones: [
      { id: 'm1', title: 'Initial code review', amount: 350, status: 'active' },
      { id: 'm2', title: 'Final audit report', amount: 350, status: 'pending' },
    ],
  },
]

export const MOCK_COMPLETED_CONTRACTS: Contract[] = [
  {
    id: '4',
    ref: 'ESC-6601',
    title: 'E-commerce website',
    client: 'You',
    freelancer: '@webcraft_io',
    amount: 3200,
    token: 'USDC',
    status: 'completed',
    yieldEarned: 22.1,
    createdAt: 'Jan 10, 2026',
    milestones: [
      { id: 'm1', title: 'Design mockups', amount: 800, status: 'paid', date: 'Released Jan 20' },
      { id: 'm2', title: 'Frontend build', amount: 1200, status: 'paid', date: 'Released Feb 5' },
      { id: 'm3', title: 'Backend & launch', amount: 1200, status: 'paid', date: 'Released Feb 20' },
    ],
  },
  {
    id: '5',
    ref: 'ESC-5540',
    title: 'SEO content package',
    client: 'You',
    freelancer: '@content_pro',
    amount: 900,
    token: 'USDC',
    status: 'completed',
    yieldEarned: 5.8,
    createdAt: 'Feb 1, 2026',
    milestones: [
      { id: 'm1', title: 'Keyword research', amount: 200, status: 'paid', date: 'Released Feb 8' },
      { id: 'm2', title: '10 blog articles', amount: 500, status: 'paid', date: 'Released Feb 22' },
      { id: 'm3', title: 'Performance report', amount: 200, status: 'paid', date: 'Released Mar 5' },
    ],
  },
]
