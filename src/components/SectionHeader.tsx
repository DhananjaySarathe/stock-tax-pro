interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  badge?: string;
  badgeColor?: string;
}

export function SectionHeader({ title, subtitle, badge, badgeColor = 'bg-secondary/15 text-secondary' }: SectionHeaderProps) {
  return (
    <div className="mb-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
        <h2 className="text-lg sm:text-xl font-semibold text-foreground">{title}</h2>
        {badge && (
          <span className={`px-3 py-1 rounded-full text-xs font-medium ${badgeColor}`}>
            {badge}
          </span>
        )}
      </div>
      {subtitle && <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>}
    </div>
  );
}
