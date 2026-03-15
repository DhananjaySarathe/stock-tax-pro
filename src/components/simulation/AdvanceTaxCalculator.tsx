import { useStore } from '@/store/useStore';
import { useSimulationStore } from '@/store/simulationStore';
import { Info, CheckCircle2, AlertTriangle, XCircle, Clock } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

const fmt = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

export default function AdvanceTaxCalculator() {
  const { computedTax, selectedFY } = useStore();
  const { advanceTaxPaid, setAdvanceTaxPaid } = useSimulationStore();

  const totalTax = computedTax.totalTaxLiability;
  const today = new Date();

  // FY dates
  const fyParts = selectedFY.split('-');
  const startYear = parseInt(fyParts[0].length === 2 ? '20' + fyParts[0] : fyParts[0]);

  const installments = [
    { key: 'q1' as const, label: '1st (15%)', pct: 0.15, cumPct: 0.15, date: new Date(startYear, 5, 15), dateStr: 'Jun 15' },
    { key: 'q2' as const, label: '2nd (45%)', pct: 0.30, cumPct: 0.45, date: new Date(startYear, 8, 15), dateStr: 'Sep 15' },
    { key: 'q3' as const, label: '3rd (75%)', pct: 0.30, cumPct: 0.75, date: new Date(startYear, 11, 15), dateStr: 'Dec 15' },
    { key: 'q4' as const, label: '4th (100%)', pct: 0.25, cumPct: 1.0, date: new Date(startYear + 1, 2, 15), dateStr: 'Mar 15' },
  ];

  // Calculate interest u/s 234C
  let totalInterest = 0;
  let cumulativePaid = 0;
  const rows = installments.map((inst) => {
    const shouldPay = Math.round(totalTax * inst.cumPct);
    const paid = advanceTaxPaid[inst.key];
    cumulativePaid += paid;
    const isPast = today > inst.date;

    let status: 'done' | 'partial' | 'missed' | 'upcoming';
    let StatusIcon = Clock;
    let statusColor = 'text-muted-foreground';

    if (!isPast) {
      status = 'upcoming';
      StatusIcon = Clock;
      statusColor = 'text-muted-foreground';
    } else if (cumulativePaid >= shouldPay) {
      status = 'done';
      StatusIcon = CheckCircle2;
      statusColor = 'text-primary';
    } else if (cumulativePaid > 0) {
      status = 'partial';
      StatusIcon = AlertTriangle;
      statusColor = 'text-warning';
    } else {
      status = 'missed';
      StatusIcon = XCircle;
      statusColor = 'text-destructive';
    }

    // Simple interest: 1% per month on shortfall
    if (isPast && cumulativePaid < shouldPay) {
      const shortfall = shouldPay - cumulativePaid;
      const monthsSince = Math.max(1, Math.ceil((today.getTime() - inst.date.getTime()) / (30.44 * 24 * 60 * 60 * 1000)));
      totalInterest += shortfall * 0.01 * monthsSince;
    }

    return { ...inst, shouldPay, paid, cumulativePaid, status, StatusIcon, statusColor, isPast };
  });

  const statusLabels = { done: 'Done', partial: 'Partial', missed: 'Missed', upcoming: 'Upcoming' };

  return (
    <div className="card-finance p-5 space-y-4">
      <div className="flex items-center gap-2">
        <h3 className="text-sm font-semibold text-foreground">Advance Tax Planner</h3>
        <Tooltip>
          <TooltipTrigger asChild>
            <Info className="w-3.5 h-3.5 text-muted-foreground cursor-help" />
          </TooltipTrigger>
          <TooltipContent className="max-w-xs text-xs">
            Under Sections 234B and 234C, interest at 1% per month is charged on shortfall in advance tax payments. If total tax exceeds ₹10,000, advance tax must be paid in installments.
          </TooltipContent>
        </Tooltip>
      </div>
      <p className="text-xs text-muted-foreground -mt-2">
        Indian advance tax is due in 4 installments. Are you on track?
      </p>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-muted-foreground border-b border-border">
              <th className="text-left py-2 font-medium">Installment</th>
              <th className="text-left py-2 font-medium hidden sm:table-cell">Due Date</th>
              <th className="text-right py-2 font-medium">Should Pay</th>
              <th className="text-right py-2 font-medium">Paid (₹)</th>
              <th className="text-center py-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className="border-b border-border/50">
                <td className="py-3 font-medium text-foreground">{r.label}</td>
                <td className="py-3 text-muted-foreground hidden sm:table-cell">{r.dateStr}</td>
                <td className="py-3 text-right font-mono text-foreground">{fmt(r.shouldPay)}</td>
                <td className="py-3 text-right">
                  <input
                    type="number"
                    value={r.paid || ''}
                    onChange={(e) => setAdvanceTaxPaid({ [r.key]: parseFloat(e.target.value) || 0 })}
                    className="w-20 sm:w-24 bg-muted border border-border rounded px-2 py-1 font-mono text-sm text-foreground text-right"
                    placeholder="0"
                  />
                </td>
                <td className="py-3 text-center">
                  <span className={`inline-flex items-center gap-1 text-xs ${r.statusColor}`}>
                    <r.StatusIcon className="w-3.5 h-3.5" />
                    {statusLabels[r.status]}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalInterest > 0 && (
        <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3 text-sm">
          <span className="text-destructive font-medium">
            Estimated interest under Section 234B/234C: {fmt(totalInterest)}
          </span>
          <p className="text-xs text-muted-foreground mt-1">
            Interest is charged at 1% per month on the shortfall amount from each due date.
          </p>
        </div>
      )}

      {totalInterest === 0 && totalTax <= 10000 && (
        <div className="bg-primary/10 border border-primary/20 rounded-lg p-3 text-sm text-primary">
          Your total tax is under ₹10,000 — advance tax payment is not required.
        </div>
      )}
    </div>
  );
}
