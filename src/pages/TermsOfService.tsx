import { useNavigate } from 'react-router-dom';
import { ArrowLeft, TrendingUp } from 'lucide-react';

export default function TermsOfService() {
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
          <h1 className="text-3xl font-bold text-foreground mb-2">Terms of Service</h1>
          <p className="text-sm text-muted-foreground">Last updated: March 2026</p>
        </div>

        <div className="p-4 rounded-lg border border-amber-500/30 bg-amber-500/5 text-sm text-amber-300 leading-relaxed">
          <strong>This is a personal project, not a regulated financial service.</strong> By using
          StockTax Pro you acknowledge that it is provided strictly as a self-help visualisation and
          estimation tool, with no warranties of any kind.
        </div>

        <Section title="What StockTax Pro is">
          StockTax Pro is a free, browser-based tool that helps you understand and estimate your
          capital gains tax liability from Indian stock market trades. It is intended to help you
          organise your records, prepare for CA consultations, and better understand your tax
          obligations. It is a personal learning project, not a commercial product or SEBI/CA-regulated
          service.
        </Section>

        <Section title="Not financial or tax advice">
          Nothing displayed by StockTax Pro constitutes financial advice, investment advice, or tax
          advice. All calculations are estimates based on the data you provide and simplified
          interpretations of the Income Tax Act. Tax laws change frequently and individual circumstances
          vary. Always consult a qualified Chartered Accountant (CA) or tax professional before filing
          your ITR or making financial decisions.
        </Section>

        <Section title="Accuracy of calculations">
          We strive for accuracy, but StockTax Pro's calculations may be incorrect, incomplete, or
          outdated. Figures related to STCG, LTCG, carry-forward losses, grandfathering, and ITR
          schedules are estimates only. You use this tool at your own risk, and we accept no
          responsibility for errors, penalties, or losses arising from reliance on outputs from this
          tool.
        </Section>

        <Section title="Your data">
          You retain full ownership of all data you upload. We do not store, transmit, or share your
          broker files or trade history. All processing is local to your browser. See our Privacy
          Policy for details.
        </Section>

        <Section title="Availability">
          This project is provided on an "as is" basis with no uptime guarantees. It may be
          taken offline, modified, or discontinued at any time without notice.
        </Section>

        <Section title="Intellectual property">
          This project is open-source. Code is provided for educational and personal use. You may
          not redistribute it as a commercial product without permission.
        </Section>

        <Section title="Governing law">
          These terms are governed by the laws of India. Any disputes are subject to the jurisdiction
          of courts in India.
        </Section>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      <p className="text-sm text-muted-foreground leading-relaxed">{children}</p>
      <div className="border-b border-border/50" />
    </div>
  );
}
