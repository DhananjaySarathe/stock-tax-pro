import { useStore } from '@/store/useStore';
import { useSimulationStore } from '@/store/simulationStore';
import { useMemo } from 'react';
import { MapPin, Sprout, TrendingUp, Pencil, CheckCircle2 } from 'lucide-react';

const fmt = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

interface ScenarioComparisonProps {
  customScenarioTax: {
    stcgTax: number;
    ltcgTax: number;
    intradayTax: number;
    fnoTax: number;
    totalTaxLiability: number;
  };
}

export default function ScenarioComparison({ customScenarioTax }: ScenarioComparisonProps) {
  const { computedTax, simulatedTax, holdings } = useStore();
  const { simulatedTrades } = useSimulationStore();

  // Scenario: Book LTCG gains within exemption
  const ltcgBookingScenario = useMemo(() => {
    const exemptionRemaining = 125000 - computedTax.ltcgExemptionUsed;
    const ltcgHoldings = holdings.filter(
      (h) => h.category === 'LTCG' && h.unrealizedPnL > 0
    );
    let booked = 0;
    ltcgHoldings.forEach((h) => {
      if (booked < exemptionRemaining) {
        booked += Math.min(h.unrealizedPnL, exemptionRemaining - booked);
      }
    });
    return {
      stcgTax: computedTax.stcgTax,
      ltcgTax: computedTax.ltcgTax, // stays same since within exemption
      intradayTax: Math.max(0, computedTax.intradayIncome * 0.3),
      fnoTax: Math.max(0, computedTax.fnoIncome * 0.3),
      totalTaxLiability: computedTax.totalTaxLiability,
      exemptionUsed: Math.round(booked),
    };
  }, [computedTax, holdings]);

  const scenarios = [
    {
      title: 'Do Nothing',
      icon: <MapPin className="w-4 h-4" />,
      tax: {
        stcgTax: computedTax.stcgTax,
        ltcgTax: computedTax.ltcgTax,
        intradayTax: Math.round(Math.max(0, computedTax.intradayIncome * 0.3)),
        fnoTax: Math.round(Math.max(0, computedTax.fnoIncome * 0.3)),
        totalTaxLiability: computedTax.totalTaxLiability,
      },
      subtitle: 'Baseline',
      color: 'border-muted',
    },
    {
      title: 'Harvest Losses',
      icon: <Sprout className="w-4 h-4" />,
      tax: {
        stcgTax: simulatedTax.stcgTax,
        ltcgTax: simulatedTax.ltcgTax,
        intradayTax: Math.round(Math.max(0, simulatedTax.intradayIncome * 0.3)),
        fnoTax: Math.round(Math.max(0, simulatedTax.fnoIncome * 0.3)),
        totalTaxLiability: simulatedTax.totalTaxLiability,
      },
      subtitle:
        simulatedTax.totalTaxLiability < computedTax.totalTaxLiability
          ? `Save ${fmt(computedTax.totalTaxLiability - simulatedTax.totalTaxLiability)}`
          : 'Same as baseline',
      subtitlePositive: simulatedTax.totalTaxLiability < computedTax.totalTaxLiability,
      color: 'border-primary',
    },
    {
      title: 'Book LTCG Gains',
      icon: <TrendingUp className="w-4 h-4" />,
      tax: {
        stcgTax: ltcgBookingScenario.stcgTax,
        ltcgTax: ltcgBookingScenario.ltcgTax,
        intradayTax: ltcgBookingScenario.intradayTax,
        fnoTax: ltcgBookingScenario.fnoTax,
        totalTaxLiability: ltcgBookingScenario.totalTaxLiability,
      },
      subtitle: `Use ${fmt(ltcgBookingScenario.exemptionUsed)} LTCG exemption`,
      color: 'border-secondary',
    },
    {
      title: 'Custom Scenario',
      icon: <Pencil className="w-4 h-4" />,
      tax: simulatedTrades.length > 0
        ? customScenarioTax
        : null,
      subtitle: simulatedTrades.length > 0
        ? `${simulatedTrades.length} simulated trades`
        : 'Add trades below',
      color: 'border-accent',
    },
  ];

  // Find lowest tax scenario
  const taxValues = scenarios.map((s) => s.tax?.totalTaxLiability ?? Infinity);
  const minTax = Math.min(...taxValues);

  return (
    <div>
      <h3 className="text-sm font-semibold text-foreground mb-4">Scenario Comparison</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {scenarios.map((s, i) => {
          const isLowest = s.tax && s.tax.totalTaxLiability === minTax && minTax < Infinity;
          return (
            <div
              key={i}
              className={`card-finance p-5 border-t-4 ${s.color} ${
                isLowest ? 'ring-2 ring-primary/40 glow-teal' : ''
              }`}
            >
              <div className="flex items-center gap-2 mb-3">
                <span className="text-primary">{s.icon}</span>
                <h4 className="text-sm font-medium text-foreground">{s.title}</h4>
                {isLowest && (
                  <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded ml-auto font-medium">
                    Best
                  </span>
                )}
              </div>

              {s.tax ? (
                <>
                  <div className="text-2xl font-bold font-mono text-foreground mb-3">
                    {fmt(s.tax.totalTaxLiability)}
                  </div>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">STCG</span>
                      <span className="font-mono text-foreground">{fmt(s.tax.stcgTax)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">LTCG</span>
                      <span className="font-mono text-foreground">{fmt(s.tax.ltcgTax)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Intraday</span>
                      <span className="font-mono text-foreground">{fmt(s.tax.intradayTax)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">F&O</span>
                      <span className="font-mono text-foreground">{fmt(s.tax.fnoTax)}</span>
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-sm text-muted-foreground py-6 text-center">
                  Build yours below
                </div>
              )}

              <div className="mt-3 pt-2 border-t border-border text-xs text-muted-foreground flex items-center gap-1.5">
                {s.subtitlePositive && <CheckCircle2 className="w-3 h-3 text-primary flex-shrink-0" />}
                <span>{s.subtitle}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
