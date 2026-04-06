interface YieldBadgeProps {
  amount: number
  className?: string
  size?: 'sm' | 'md' | 'lg'
}

export default function YieldBadge({ amount, className = '', size = 'md' }: YieldBadgeProps) {
  const sizeClasses = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base',
  }

  return (
    <span className={`text-tertiary font-bold ${sizeClasses[size]} ${className}`}>
      +${amount.toFixed(2)}
    </span>
  )
}
