import { useNavigate } from 'react-router-dom'
import type { Contract } from '../lib/constants'
import StatusBadge from './StatusBadge'
import MilestoneTracker from './MilestoneTracker'
import YieldBadge from './YieldBadge'

interface ContractCardProps {
  contract: Contract
  dimmed?: boolean
}

export default function ContractCard({ contract, dimmed = false }: ContractCardProps) {
  const navigate = useNavigate()

  return (
    <tr
      className={`hover:bg-white/[0.02] transition-colors group cursor-pointer ${dimmed ? 'opacity-55 hover:opacity-100' : ''}`}
      onClick={() => navigate(`/contract/${contract.id}`)}
    >
      <td className="px-6 py-5">
        <div className="font-bold text-on-surface">{contract.title}</div>
        <div className="text-[10px] text-on-surface-variant/40 mt-0.5">REF: {contract.ref}</div>
      </td>

      <td className="px-6 py-5">
        <div className="flex items-center gap-2">
          <span className={`text-xs font-${contract.client === 'You' ? 'medium text-on-surface-variant' : 'bold text-primary'}`}>
            {contract.client}
          </span>
          <span className="material-symbols-outlined text-[14px] text-on-surface-variant/40">arrow_forward</span>
          <span className={`text-xs font-${contract.freelancer === 'You' ? 'medium text-on-surface-variant' : 'bold text-primary'}`}>
            {contract.freelancer}
          </span>
        </div>
      </td>

      <td className="px-6 py-5">
        <span className="serif-numbers font-bold text-lg">${contract.amount.toLocaleString()}</span>
      </td>

      <td className="px-6 py-5">
        <StatusBadge status={contract.status} pulse={contract.status === 'active'} />
      </td>

      <td className="px-6 py-5">
        <MilestoneTracker milestones={contract.milestones} />
      </td>

      <td className="px-6 py-5 text-right">
        <YieldBadge amount={contract.yieldEarned} />
      </td>
    </tr>
  )
}
