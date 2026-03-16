import { useNavigate } from 'react-router-dom';
import { ArrowLeft, TrendingUp } from 'lucide-react';

export default function PrivacyPolicy() {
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
          <h1 className="text-3xl font-bold text-foreground mb-2">Privacy Policy</h1>
          <p className="text-sm text-muted-foreground">Last updated: March 2026</p>
        </div>

        <Section title="Overview">
          StockTax Pro is a personal, open-source project built to help individual investors visualise
          their stock trading activity and estimate capital gains tax liability under Indian tax law.
          It is not a financial product, not a registered service, and not affiliated with any
          government body or brokerage.
        </Section>

        <Section title="What data we collect">
          <strong className="text-foreground">We collect nothing.</strong> All file parsing and calculations
          happen entirely in your browser. Your broker files (Excel / CSV), trade data, and any computed
          results are never uploaded to any server, never stored in a database, and never transmitted over
          the internet.
          <br /><br />
          The only persistent storage used is your own browser's <code className="bg-muted px-1 rounded text-xs">localStorage</code>,
          which keeps your session data locally on your device so you don't have to re-upload files on
          every visit. You can clear this at any time by clearing your browser data.
        </Section>

        <Section title="Third-party services">
          This project uses the following third-party libraries loaded as part of the application bundle:
          <ul className="mt-2 space-y-1 list-disc list-inside text-muted-foreground">
            <li>SheetJS (XLSX) — for parsing Excel files locally in-browser</li>
            <li>React, Vite — UI framework and build tooling</li>
            <li>Tailwind CSS, shadcn/ui — styling</li>
          </ul>
          <br />
          Optional AI Insights (if used) sends anonymised trade summaries — no personally identifiable
          information — to OpenAI's API via a server-side proxy. No data is retained by the proxy beyond
          the duration of the request.
        </Section>

        <Section title="Cookies">
          We do not use cookies. No tracking pixels, no analytics scripts, no advertising networks.
        </Section>

        <Section title="Your rights">
          Since no personal data is collected or stored by us, there is nothing to request deletion of.
          Your data lives only in your browser — clear your <code className="bg-muted px-1 rounded text-xs">localStorage</code> to
          remove it completely.
        </Section>

        <Section title="Contact">
          This is a personal project. For questions or concerns, raise an issue on the project's
          GitHub repository.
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
