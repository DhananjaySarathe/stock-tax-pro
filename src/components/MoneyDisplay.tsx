interface MoneyDisplayProps {
  value: number;
  className?: string;
  showSign?: boolean;
}

export function MoneyDisplay({ value, className = '', showSign = false }: MoneyDisplayProps) {
  const isPositive = value >= 0;
  const color = isPositive ? 'text-primary' : 'text-destructive';
  const sign = showSign ? (isPositive ? '+' : '') : '';

  return (
    <span className={`font-mono ${color} ${className}`}>
      {sign}₹{Math.abs(value).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
    </span>
  );
}
