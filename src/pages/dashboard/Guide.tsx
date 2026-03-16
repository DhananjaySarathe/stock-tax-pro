import { SectionHeader } from '@/components/SectionHeader';
import {
  Accordion, AccordionItem, AccordionTrigger, AccordionContent
} from '@/components/ui/accordion';
import {
  LayoutDashboard, TrendingUp, Shuffle, Scissors, RotateCcw,
  Sliders, FileText, BarChart2, Lightbulb, AlertTriangle, CheckCircle2, IndianRupee, Rocket
} from 'lucide-react';

const whyCards = [
  {
    icon: IndianRupee,
    title: 'Save Real Money on Taxes',
    desc: 'Most retail investors overpay taxes simply because they don\'t track STCG vs LTCG properly. This tool does it automatically from your broker statements.',
  },
  {
    icon: AlertTriangle,
    title: 'Avoid Common Mistakes',
    desc: 'Harvesting LTCL when your LTCG is below ₹1.25L wastes your losses. Our engine enforces Indian IT Act rules so you never make that mistake.',
  },
  {
    icon: CheckCircle2,
    title: 'FIFO-Compliant & Audit-Ready',
    desc: 'All calculations follow Section 45(2A) FIFO mandate. The ITR Summary tab gives you export-ready numbers for your CA or tax filing.',
  },
];

const tabGuides = [
  {
    icon: LayoutDashboard,
    title: 'Overview',
    content: (
      <div className="space-y-2 text-sm text-muted-foreground">
        <p>Your financial snapshot at a glance. This tab shows:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong className="text-foreground">Total Realized P&L</strong> — Net profit/loss from all trades closed in the selected FY.</li>
          <li><strong className="text-foreground">STCG & LTCG breakup</strong> — How much of your gains are short-term (taxed at 20%) vs long-term (taxed at 12.5%).</li>
          <li><strong className="text-foreground">Estimated Tax Liability</strong> — What you currently owe before any harvesting.</li>
        </ul>
        <p className="pt-1 inline-flex items-start gap-1.5">
          <Lightbulb className="w-4 h-4 text-primary mt-0.5 shrink-0" />
          <em>Use this as your starting point. If your tax liability is high, head to the Tax Harvesting tab.</em>
        </p>
      </div>
    ),
  },
  {
    icon: TrendingUp,
    title: 'STCG / LTCG Breakdown',
    content: (
      <div className="space-y-2 text-sm text-muted-foreground">
        <p>Detailed split of your capital gains by holding period:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong className="text-foreground">STCG (Short-Term)</strong> — Shares held ≤ 12 months. Taxed at <strong>20%</strong>.</li>
          <li><strong className="text-foreground">LTCG (Long-Term)</strong> — Shares held &gt; 12 months. Taxed at <strong>12.5%</strong> on gains exceeding ₹1,25,000.</li>
        </ul>
        <p className="pt-1">This tab helps you understand which trades are costing you the most in taxes.</p>
      </div>
    ),
  },
  {
    icon: Shuffle,
    title: 'Trade Categories',
    content: (
      <div className="space-y-2 text-sm text-muted-foreground">
        <p>All your trades organized by type:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong className="text-foreground">Delivery</strong> — Buy and sell of stocks (STCG/LTCG applies).</li>
          <li><strong className="text-foreground">Intraday</strong> — Same-day buy & sell, taxed as speculative business income.</li>
          <li><strong className="text-foreground">F&O</strong> — Futures & Options, taxed as non-speculative business income.</li>
        </ul>
        <p className="pt-1">Each category has different tax treatment. This view ensures nothing is misclassified.</p>
      </div>
    ),
  },
  {
    icon: Scissors,
    title: 'Tax Loss Harvesting ⭐',
    badge: 'Key Feature',
    content: (
      <div className="space-y-3 text-sm text-muted-foreground">
        <div className="p-3 rounded-lg bg-secondary/10 border border-secondary/20">
          <p className="font-medium text-secondary mb-1">What is Tax Loss Harvesting?</p>
          <p>It's the strategy of selling loss-making holdings <em>before March 31</em> to book losses that offset your taxable gains — legally reducing your tax bill.</p>
        </div>

        <p className="font-medium text-foreground">How to use this tab:</p>
        <ol className="list-decimal pl-5 space-y-2">
          <li><strong className="text-foreground">Review your holdings</strong> — Loss positions appear first with red indicators. Gain positions are shown but can't be harvested.</li>
          <li><strong className="text-foreground">Drag the sliders</strong> — For any loss position, drag the slider to set how many shares you want to sell. The right panel updates in real-time.</li>
          <li><strong className="text-foreground">Watch the savings</strong> — The "You Save" card shows exactly how much tax you'll save by selling those positions.</li>
          <li><strong className="text-foreground">Check net savings</strong> — The tool deducts estimated brokerage & STT so you see the <em>real</em> benefit, not just the gross saving.</li>
        </ol>

        <div className="p-3 rounded-lg bg-primary/10 border border-primary/20 space-y-2">
          <p className="font-medium text-primary">Offset Rules (Indian IT Act)</p>
          <ul className="list-disc pl-5 space-y-1">
            <li><strong className="text-foreground">STCL → STCG first, then LTCG</strong> — Short-term losses offset short-term gains first (saves 20%). Remaining STCL can offset LTCG.</li>
            <li><strong className="text-foreground">LTCL → LTCG only</strong> — Long-term losses can only offset long-term gains.</li>
            <li><strong className="text-foreground">₹1.25L exemption guard</strong> — The engine will NOT suggest harvesting LTCL if your LTCG is below the exemption limit.</li>
          </ul>
        </div>

        <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20">
          <p className="font-medium text-destructive inline-flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4" />
            Important
          </p>
          <p>You must actually execute the sell orders through your broker before March 31 of the FY. This tool only simulates — it does not place trades.</p>
        </div>
      </div>
    ),
  },
  {
    icon: RotateCcw,
    title: 'Carry Forward Losses',
    content: (
      <div className="space-y-2 text-sm text-muted-foreground">
        <p>Losses that couldn't be fully offset in the current year can be carried forward for up to <strong className="text-foreground">8 assessment years</strong>.</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>STCL carried forward can offset future STCG or LTCG.</li>
          <li>LTCL carried forward can only offset future LTCG.</li>
          <li>You must have filed your ITR on time to claim carry-forward benefits.</li>
        </ul>
        <p className="pt-1 inline-flex items-start gap-1.5">
          <Lightbulb className="w-4 h-4 text-primary mt-0.5 shrink-0" />
          <em>If you have prior-year losses, enter them during upload to see their impact on your current liability.</em>
        </p>
      </div>
    ),
  },
  {
    icon: Sliders,
    title: 'Simulation',
    content: (
      <div className="space-y-2 text-sm text-muted-foreground">
        <p>A sandbox to model "what-if" scenarios:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Adjust income slabs to see how your total tax changes.</li>
          <li>Toggle different harvesting strategies to compare outcomes.</li>
          <li>Experiment freely — nothing here affects your actual data.</li>
        </ul>
      </div>
    ),
  },
  {
    icon: FileText,
    title: 'ITR Summary',
    content: (
      <div className="space-y-2 text-sm text-muted-foreground">
        <p>A ready-to-use summary formatted for your Income Tax Return:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Schedule CG (Capital Gains) values pre-filled.</li>
          <li>Turnover calculations for F&O audit threshold (₹10 Cr).</li>
          <li>Export or share with your CA for filing.</li>
        </ul>
      </div>
    ),
  },
  {
    icon: BarChart2,
    title: 'Year Comparison',
    content: (
      <div className="space-y-2 text-sm text-muted-foreground">
        <p>Compare your trading performance and tax liability across financial years. Useful for:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Spotting trends in your trading behaviour.</li>
          <li>Tracking if your tax efficiency is improving year over year.</li>
          <li>Planning future harvesting based on historical patterns.</li>
        </ul>
      </div>
    ),
  },
];

export default function Guide() {
  return (
    <div className="animate-fade-in space-y-6">
      <SectionHeader
        title="How to Use StockTax Pro"
        subtitle="A complete walkthrough of every feature — and why smart tax planning matters."
      />

      {/* Large-screen 2-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6 items-start">

        {/* ── Left column: Feature Guide accordion ── */}
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-foreground">Feature Guide</h2>
          <Accordion type="single" collapsible className="space-y-2">
            {tabGuides.map((guide, i) => (
              <AccordionItem
                key={guide.title}
                value={`item-${i}`}
                className="border border-border rounded-xl px-4 overflow-hidden bg-card/40"
              >
                <AccordionTrigger className="hover:no-underline gap-3 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <guide.icon className="w-4 h-4 text-primary" />
                    </div>
                    <span className="text-foreground font-medium">{guide.title}</span>
                    {guide.badge && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-secondary/15 text-secondary font-medium">
                        {guide.badge}
                      </span>
                    )}
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pb-4">{guide.content}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>

        {/* ── Right column: Why + Quick Start ── */}
        <div className="space-y-5 lg:sticky lg:top-6">
          {/* Why You Need This */}
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
              <Lightbulb className="w-4 h-4 text-secondary" />
              Why You Need This
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3">
              {whyCards.map(card => (
                <div key={card.title} className="card-finance p-4 space-y-2.5">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <card.icon className="w-4 h-4 text-primary" />
                  </div>
                  <h3 className="text-sm font-semibold text-foreground leading-snug">{card.title}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">{card.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Start */}
          <div className="card-finance p-5 space-y-3">
            <h3 className="text-sm font-semibold text-foreground inline-flex items-center gap-1.5">
              <Rocket className="w-4 h-4 text-primary" />
              Quick Start
            </h3>
            <ol className="space-y-2.5 text-xs text-muted-foreground">
              {[
                ['Tax P&L Excel', 'Upload from Angel One, Kite (Zerodha), or Upstox (or use Demo Mode).'],
                ['DP Holding Statement', 'Optionally upload PDF for unrealized positions.'],
                ['Overview', 'Check your current tax liability.'],
                ['Tax Harvesting', 'Drag sliders on loss positions to see real-time savings.'],
                ['ITR Summary', 'Export numbers for your tax filing or share with CA.'],
              ].map(([label, desc], i) => (
                <li key={label} className="flex gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-primary/15 text-primary text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <span>
                    <strong className="text-foreground">{label}</strong>
                    {' — '}{desc}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>

      </div>
    </div>
  );
}
