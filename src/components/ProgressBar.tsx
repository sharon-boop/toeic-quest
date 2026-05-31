interface ProgressBarProps {
  value: number;
  className?: string;
  showLabel?: boolean;
}

export default function ProgressBar({ value, className = '', showLabel = false }: ProgressBarProps) {
  const color =
    value === 100
      ? 'bg-green-500'
      : value >= 50
      ? 'bg-yellow-500'
      : 'bg-blue-500';

  return (
    <div className={`relative w-full bg-gray-100 rounded-full h-3 overflow-hidden ${className}`}>
      <div
        className={`h-full rounded-full transition-all duration-500 ease-out ${color}`}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
      {showLabel && (
        <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-white drop-shadow">
          {value}%
        </span>
      )}
    </div>
  );
}
