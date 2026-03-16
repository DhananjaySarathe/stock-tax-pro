import { useNavigate } from 'react-router-dom';
import { ArrowLeft, TrendingUp, AlertTriangle } from 'lucide-react';

export default function RiskDisclosure() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border px-6 py-4 flex items-center gap-4">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
        <div className="flex items-center gap-2 ml-2">
          <TrendingUp className="w-4 h-4 text-primary" />
          <span className="font-bold text-foreground text-sm">StockTax Pro</span>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-6 py-12 space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">Risk Disclosure</h1>
          <p className="text-sm text-muted-foreground">Last updated: March 2026</p>
        </div>

        <div className="p-4 rounded-lg border border-destructive/30 bg-destructive/5 flex gap-3">
          <AlertTriangle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
          <p className="text-sm text-destructive/90 leading-relaxed">
            StockTax Pro is a personal project and does not provide investment advice. Stock
            market investments carry significant financial risk. Past performance is not indicative
            of future results.
          </p>
        </div>

        <Section title="Estimation risk">
          Tax calculations shown by StockTax Pro are estimates derived from the data you upload
          and from simplified rule implementations. They may not reflect the exact figures
          applicable to your situation due to:
          <ul className="mt-2 space-y-1 list-disc list-inside">
            <li>Amended or updated tax rules not yet reflected in the tool</li>
            <li>Corporate actions (splits, bonuses, mergers) that affect cost basis</li>
            <li>Incorrectly formatted or incomplete broker files</li>
            <li>Multi-year carry-forward loss interactions</li>
            <li>Surcharge and cess calculations which depend on total income</li>
          </ul>
        </Section>

        <Section title="Investment risk">
          StockTax Pro displays your portfolio and unrealised gains/losses for visualisation
          purposes only. Nothing shown — including the Tax Harvesting feature — should be
          interpreted as a recommendation to buy, sell, or hold any security. All investment
          decisions carry risk including the risk of total capital loss.
        </Section>

        <Section title="Tax harvesting feature">
          The Tax Loss Harvesting (TLH) suggestions shown in this tool are illustrative estimates
          intended to help you understand the concept and your portfolio's potential. They are not
          personalised tax advice. Executing trades based on TLH suggestions without consulting a
          CA can result in wash-sale complications, inaccurate tax filings, or unintended financial
          consequences.
        </Section>

        <Section title="Regulatory disclaimer">
          StockTax Pro is not registered with SEBI, IRDA, AMFI, or any other Indian financial
          regulatory body. It is not a stock broker, investment adviser, portfolio manager, or
          distributor of financial products. The tool is built purely for educational and personal
          record-keeping purposes.
        </Section>

        <Section title="No liability">
          The creators of StockTax Pro accept no liability for any financial loss, tax penalty,
          interest demand, or other consequence arising from the use of this tool. You are solely
          responsible for verifying all figures with a qualified CA before filing your returns.
        </Section>

        <Section title="Consult a professional">
          Indian tax law is complex and changes every Budget. Always consult a qualified Chartered
          Accountant (CA) for your final ITR filing, especially if you have:
          <ul className="mt-2 space-y-1 list-disc list-inside">
            <li>F&amp;O or intraday trading income</li>
            <li>Carry-forward losses from previous years</li>
            <li>Income from multiple sources (salary + capital gains)</li>
            <li>Foreign equity or mutual fund investments</li>
          </ul>
        </Section>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      <div className="text-sm text-muted-foreground leading-relaxed">{children}</div>
      <div className="border-b border-border/50" />
    </div>
  );
}
