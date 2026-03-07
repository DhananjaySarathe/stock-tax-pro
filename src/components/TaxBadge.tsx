interface TaxBadgeProps {
  category: 'STCG' | 'LTCG' | 'FNO' | 'INTRADAY';
}

const badgeStyles: Record<string, string> = {
  STCG: 'bg-destructive/15 text-destructive',
  LTCG: 'bg-primary/15 text-primary',
  FNO: 'bg-secondary/15 text-secondary',
  INTRADAY: 'bg-warning-amber/15 text-warning-amber',
};

export function TaxBadge({ category }: TaxBadgeProps) {
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${badgeStyles[category]}`}>
      {category}
    </span>
  );
}
