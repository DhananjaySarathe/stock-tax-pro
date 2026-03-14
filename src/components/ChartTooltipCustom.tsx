import React from 'react';

interface TooltipProps {
  active?: boolean;
  payload?: Array<{
    name: string;
    value: number;
    color?: string;
    dataKey?: string;
  }>;
  label?: string;
  formatter?: (value: number, name: string) => [string, string];
}

export const ChartTooltipCustom: React.FC<TooltipProps> = ({ active, payload, label, formatter }) => {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  return (
    <div
      className="rounded-lg border shadow-lg bg-white border-slate-300 p-3 pointer-events-none dark:bg-slate-950 dark:border-slate-600"
      style={{
        minWidth: '12rem',
      }}
    >
      {label && (
        <div className="text-xs font-semibold text-slate-900 dark:text-slate-50 mb-2">
          {label}
        </div>
      )}
      <div className="space-y-1.5">
        {payload.map((entry, index) => {
          const [formattedValue, formattedName] = formatter
            ? formatter(entry.value, entry.name)
            : [entry.value.toLocaleString('en-IN'), entry.name];

          return (
            <div key={`${entry.dataKey}-${index}`} className="text-xs flex items-center gap-2">
              {entry.color && (
                <div
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: entry.color }}
                />
              )}
              <span className="text-slate-700 dark:text-slate-200 font-medium">
                {formattedName}:
              </span>
              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                {formattedValue}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
