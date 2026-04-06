import type { Milestone } from '../lib/constants'
import StatusBadge from './StatusBadge'

interface MilestoneTrackerProps {
  milestones: Milestone[]
}

export default function MilestoneTracker({ milestones }: MilestoneTrackerProps) {
  const completed = milestones.filter((m) => m.status === 'paid').length
  const total = milestones.length
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex justify-between text-[10px] font-bold text-on-surface-variant">
        <span>{completed}/{total} milestones</span>
        <span>{pct}%</span>
      </div>
      <div className="w-32 h-1 bg-surface-container-highest rounded-full overflow-hidden">
        <div
          className="h-full bg-tertiary rounded-full transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

export function MilestoneList({ milestones }: MilestoneTrackerProps) {
  return (
    <div className="p-4 space-y-2">
      {milestones.map((m, i) => {
        const isDone = m.status === 'paid'
        const isActive = m.status === 'review' || m.status === 'active'
        const isPending = m.status === 'pending'

        return (
          <div
            key={m.id}
            className={`flex items-center gap-4 p-4 rounded-xl transition-colors ${
              isActive
                ? 'bg-primary/10 border border-primary/20 shadow-lg shadow-primary/5'
                : isDone
                ? 'hover:bg-surface-container-high'
                : 'opacity-50 grayscale'
            }`}
          >
            {/* Status dot */}
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                isDone
                  ? 'bg-tertiary/10 text-tertiary'
                  : isActive
                  ? 'bg-primary/20 text-primary'
                  : 'bg-surface-container-highest text-outline'
              }`}
            >
              {isDone ? (
                <span className="material-symbols-filled text-xl">check_circle</span>
              ) : isActive ? (
                <span className="font-bold text-sm">{i + 1}</span>
              ) : (
                <span className="font-bold text-sm text-outline">{i + 1}</span>
              )}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <p className={`font-semibold truncate ${isActive ? 'text-primary font-bold' : 'text-on-surface'}`}>
                {m.title}
              </p>
              <p className={`text-xs mt-0.5 ${isActive ? 'text-primary-container font-medium' : 'text-on-surface-variant'}`}>
                ${m.amount.toLocaleString()}{m.date ? ` · ${m.date}` : ''}
              </p>
            </div>

            {/* Badge */}
            <StatusBadge status={isPending ? 'pending' : m.status} />
          </div>
        )
      })}
    </div>
  )
}
