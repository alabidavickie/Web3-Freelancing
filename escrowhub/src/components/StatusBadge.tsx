import type { ContractStatus, MilestoneStatus } from '../lib/constants'

interface StatusBadgeProps {
  status: ContractStatus | MilestoneStatus
  pulse?: boolean
}

const CONFIG: Record<ContractStatus | MilestoneStatus, { label: string; className: string; dot?: boolean; icon?: string }> = {
  active: {
    label: 'Active',
    className: 'bg-[#63dd9c]/10 text-[#63dd9c]',
    dot: true,
  },
  review: {
    label: 'In review',
    className: 'bg-[#f2bf62]/10 text-[#f2bf62]',
    icon: 'visibility',
  },
  completed: {
    label: 'Completed',
    className: 'bg-blue-500/10 text-blue-400',
    icon: 'check_circle',
  },
  disputed: {
    label: 'Disputed',
    className: 'bg-[#ffb4ab]/10 text-[#ffb4ab]',
    icon: 'report',
  },
  paid: {
    label: 'Paid',
    className: 'bg-[#63dd9c]/10 text-[#63dd9c]',
    icon: 'check_circle',
  },
  pending: {
    label: 'Pending',
    className: 'bg-white/5 text-[#9b8f7e]',
  },
}

export default function StatusBadge({ status, pulse = false }: StatusBadgeProps) {
  const cfg = CONFIG[status]
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] font-black uppercase tracking-wider ${cfg.className}`}
    >
      {cfg.dot && (
        <span
          className={`w-1.5 h-1.5 rounded-full bg-current ${pulse ? 'animate-pulse' : ''}`}
        />
      )}
      {cfg.icon && !cfg.dot && (
        <span className="material-symbols-outlined text-[12px]">{cfg.icon}</span>
      )}
      {cfg.label}
    </span>
  )
}
