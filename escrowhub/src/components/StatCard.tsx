interface StatCardProps {
  label: string
  value: string
  valueColor?: string
  subtitle: string
  subtitleColor?: string
  icon: string
  iconColor?: string
}

export default function StatCard({
  label,
  value,
  valueColor = 'text-on-surface',
  subtitle,
  subtitleColor = 'text-on-surface-variant/60',
  icon,
  iconColor = 'text-outline',
}: StatCardProps) {
  return (
    <div className="bg-surface-container-low p-6 rounded-[14px] ghost-border flex flex-col justify-between h-40">
      <div className="flex justify-between items-start">
        <span className="text-[11px] uppercase tracking-widest text-on-surface-variant font-black">{label}</span>
        <span className={`material-symbols-outlined ${iconColor}`}>{icon}</span>
      </div>
      <div className="mt-4">
        <div className={`text-3xl serif-numbers font-bold ${valueColor}`}>{value}</div>
        <div className={`text-xs font-medium mt-1 ${subtitleColor}`}>{subtitle}</div>
      </div>
    </div>
  )
}
