import { useState, useMemo, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from '@/components/ui/accordion';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  CheckCircle2, AlertTriangle, XCircle, ChevronDown,
  BookOpen, ArrowRight, Search, X, Trophy, Lightbulb,
  Clock, ExternalLink,
} from 'lucide-react';
import LessonVideo from '@/components/learning/LessonVideo';

// ─── localStorage helpers ─────────────────────────────────────────────────────
const PROGRESS_KEY = 'tlh-learning-progress';
const VISITED_KEY  = 'tlh-learning-visited';

function useGuideProgress() {
  const [readIds, setReadIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(PROGRESS_KEY);
      return raw ? new Set(JSON.parse(raw) as string[]) : new Set();
    } catch { return new Set(); }
  });

  const markRead = useCallback((id: string) => {
    setReadIds(prev => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      try { localStorage.setItem(PROGRESS_KEY, JSON.stringify([...next])); } catch { /* noop */ }
      return next;
    });
  }, []);

  return { readIds, markRead };
}

// ─── Highlight matching text ──────────────────────────────────────────────────
function H({ t, q }: { t: string; q: string }) {
  if (!q) return <>{t}</>;
  const esc = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = t.split(new RegExp(`(${esc})`, 'gi'));
  return (
    <>
      {parts.map((p, i) =>
        p.toLowerCase() === q.toLowerCase()
          ? <mark key={i} className="bg-primary/15 text-foreground rounded-sm px-0.5">{p}</mark>
          : <span key={i}>{p}</span>
      )}
    </>
  );
}

// ─── Key Takeaway Box ────────────────────────────────────────────────────────
type KTVariant = 'green' | 'amber' | 'red' | 'blue';
function KT({ v, children }: { v: KTVariant; children: React.ReactNode }) {
  const styles: Record<KTVariant, string> = {
    green: 'border-l-emerald-500 bg-card/40 border-border',
    amber: 'border-l-amber-500  bg-card/40 border-border',
    red:   'border-l-red-500    bg-card/40 border-border',
    blue:  'border-l-blue-500   bg-card/40 border-border',
  };
  const icons: Record<KTVariant, React.ReactNode> = {
    green: <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />,
    amber: <Lightbulb    className="w-4 h-4 text-amber-400  shrink-0 mt-0.5" />,
    red:   <XCircle      className="w-4 h-4 text-red-400    shrink-0 mt-0.5" />,
    blue:  <Lightbulb    className="w-4 h-4 text-blue-400   shrink-0 mt-0.5" />,
  };
  return (
    <div className={`mt-5 rounded-r-lg border border-l-4 ${styles[v]} p-4`}>
      <div className="flex gap-2 items-start">
        {icons[v]}
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-1">Key Takeaway</p>
          <div className="text-sm text-foreground leading-relaxed">{children}</div>
        </div>
      </div>
    </div>
  );
}

// ─── QuickLink helper used in chapter 10 ────────────────────────────────────
function GoLink({ to, label }: { to: string; label: string }) {
  const navigate = useNavigate();
  return (
    <button
      onClick={() => navigate(to)}
      className="inline-flex items-center gap-1 text-primary text-xs font-medium hover:underline"
    >
      → Go to {label} <ExternalLink className="w-3 h-3" />
    </button>
  );
}

// ─── Chapter content helpers ─────────────────────────────────────────────────

// Before/After comparison boxes (Ch1)
function BeforeAfterBoxes() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-4">
      <div className="rounded-xl border border-red-500/30 bg-red-500/[0.07] p-4 space-y-2">
        <p className="text-xs font-bold uppercase tracking-wide text-red-400 flex items-center gap-1.5"><XCircle className="w-3.5 h-3.5" />Without Harvesting</p>
        <div className="space-y-1 font-mono text-sm">
          <div className="flex justify-between"><span>Profit</span><span className="text-foreground">₹20,000</span></div>
          <div className="flex justify-between"><span>Tax @ 20%</span><span className="text-red-400 font-semibold">₹4,000</span></div>
          <div className="border-t border-red-500/20 pt-1 flex justify-between font-bold">
            <span>You pay</span><span className="text-red-400">₹4,000</span>
          </div>
        </div>
      </div>
      <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.07] p-4 space-y-2">
        <p className="text-xs font-bold uppercase tracking-wide text-emerald-400 flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5" />With Harvesting</p>
        <div className="space-y-1 font-mono text-sm">
          <div className="flex justify-between"><span>Profit</span><span className="text-foreground">₹20,000</span></div>
          <div className="flex justify-between text-emerald-400"><span>Loss booked</span><span>−₹15,000</span></div>
          <div className="flex justify-between"><span>Net taxable</span><span className="text-foreground">₹5,000</span></div>
          <div className="flex justify-between"><span>Tax @ 20%</span><span className="text-foreground">₹1,000</span></div>
          <div className="border-t border-emerald-500/20 pt-1 flex justify-between font-bold">
            <span className="text-emerald-400">You save</span><span className="text-emerald-400 flex items-center gap-1">₹3,000 <CheckCircle2 className="w-3.5 h-3.5" /></span>
          </div>
        </div>
      </div>
    </div>
  );
}

// LTCG exemption gauge (Ch2 + Ch4)
function ExemptionGauge({ ltcg, exemption = 125000 }: { ltcg: number; exemption?: number }) {
  const pct = Math.min(100, Math.round((ltcg / exemption) * 100));
  const taxable = Math.max(0, ltcg - exemption);
  const color = pct >= 100 ? 'bg-red-500' : pct > 64 ? 'bg-amber-500' : 'bg-emerald-500';
  return (
    <div className="space-y-1 py-1">
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>LTCG: ₹{ltcg.toLocaleString('en-IN')}</span>
        <span className={taxable > 0 ? 'text-red-400' : 'text-emerald-400'}>
          {taxable > 0 ? `Tax: ₹${(taxable * 0.125).toLocaleString('en-IN', { maximumFractionDigits: 0 })}` : <span className="flex items-center gap-1">Tax: ₹0 <CheckCircle2 className="w-3 h-3" /></span>}
        </span>
      </div>
      <div className="h-3 rounded-full bg-muted/30 overflow-hidden">
        <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${pct}%` }} />
      </div>
      <p className="text-[11px] text-muted-foreground">
        {pct}% of ₹1,25,000 exemption used
        {taxable === 0 ? ' — fully exempt' : ` — ₹${taxable.toLocaleString('en-IN')} taxable at 12.5%`}
      </p>
    </div>
  );
}

// 4x4 offset matrix (Ch3)
function OffsetMatrix() {
  const rows = ['STCG Loss','LTCG Loss','Intraday Loss','F&O Loss'];
  const cols = ['vs STCG','vs LTCG','vs Intraday','vs F&O'];
  const data = [
    [true,  true,  false, false],
    [false, true,  false, false],
    [false, false, true,  false],
    [false, false, false, true],
  ];
  return (
    <div className="overflow-x-auto rounded-xl border border-border my-4">
      <table className="w-full text-sm min-w-[380px]">
        <thead>
          <tr className="bg-muted/40">
            <th className="text-left px-4 py-2.5 font-semibold text-muted-foreground text-xs">Loss \ Gain →</th>
            {cols.map(c => <th key={c} className="text-center px-3 py-2.5 font-semibold text-xs text-foreground">{c}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-border/50">
          {rows.map((row, ri) => (
            <tr key={row} className={ri % 2 === 1 ? 'bg-muted/10' : ''}>
              <td className="px-4 py-2.5 font-medium text-sm text-foreground">{row}</td>
              {data[ri].map((ok, ci) => (
                <td key={ci} className={`text-center py-2.5 ${ok ? 'text-emerald-400' : 'text-red-500/70'}`}>
                  {ok ? <CheckCircle2 className="w-4 h-4 mx-auto" /> : <XCircle className="w-4 h-4 mx-auto" />}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// 8-year carry-forward bar (Ch5)
function CarryForwardBar() {
  return (
    <div className="my-4 space-y-2">
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
        Carry forward visualised — ₹30,000 STCL unused loss
      </p>
      <div className="flex gap-1 items-end">
        {Array.from({ length: 8 }, (_, i) => {
          const remaining = Math.max(0, 30000 - i * 5000);
          const h = Math.round((remaining / 30000) * 56) + 8;
          return (
            <div key={i} className="flex-1 flex flex-col items-center gap-1">
              <div
                className={`w-full rounded-t ${remaining > 0 ? 'bg-emerald-500/40' : 'bg-muted/20'}`}
                style={{ height: `${h}px` }}
              />
              <span className="text-[10px] text-muted-foreground">Y{i + 1}</span>
            </div>
          );
        })}
      </div>
      <p className="text-[11px] text-muted-foreground italic">
        Green bar shrinks as carry-forward loss is consumed each year. Expires after Year 8.
      </p>
    </div>
  );
}

// 30-day calendar (Ch6)
function WashSaleCalendar() {
  return (
    <div className="my-4 rounded-xl border border-border bg-card/30 p-4 space-y-3">
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
        30-day re-entry timeline
      </p>
      <div className="grid grid-cols-10 gap-1">
        {Array.from({ length: 30 }, (_, i) => (
          <div
            key={i}
            className={`aspect-square rounded flex items-center justify-center text-[9px] font-mono font-semibold
              ${i === 0
                ? 'bg-red-500/30 border border-red-500/50 text-red-300'
                : i < 7
                ? 'bg-amber-500/15 border border-amber-500/30 text-amber-400'
                : i === 29
                ? 'bg-emerald-500/25 border border-emerald-500/40 text-emerald-400'
                : 'bg-muted/20 border border-border/40 text-muted-foreground/50'
              }`}
          >
            {i + 1}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-4 text-[10px]">
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-red-500/30 shrink-0" />Day 1: SELL</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-amber-500/15 shrink-0" />Days 2–7: High scrutiny</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-emerald-500/25 shrink-0" />Day 30: Safe to rebuy</span>
      </div>
    </div>
  );
}

// FY calendar (Ch8)
function FYCalendar() {
  const months = ['Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec','Jan','Feb','Mar'];
  const colors = [
    'bg-slate-700/40 text-slate-400',
    'bg-slate-700/40 text-slate-400',
    'bg-slate-700/40 text-slate-400',
    'bg-slate-700/40 text-slate-400',
    'bg-slate-700/40 text-slate-400',
    'bg-slate-700/40 text-slate-400',
    'bg-emerald-500/20 text-emerald-400',
    'bg-emerald-500/20 text-emerald-400',
    'bg-emerald-500/20 text-emerald-400',
    'bg-amber-500/20 text-amber-400',
    'bg-amber-500/20 text-amber-400',
    'bg-red-500/25 text-red-400',
  ];
  const labels = ['','','','','','','Harvest window','','','Last chance','','Deadline !'];
  return (
    <div className="my-4 space-y-2">
      <div className="grid grid-cols-6 sm:grid-cols-12 gap-1">
        {months.map((m, i) => (
          <div key={m} className={`rounded-lg px-1 py-2 text-center text-xs font-semibold ${colors[i]}`}>
            {m}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-6 sm:grid-cols-12 gap-1">
        {labels.map((l, i) => l ? (
          <div key={i} className="text-[10px] text-center text-muted-foreground leading-tight">{l}</div>
        ) : <div key={i} />)}
      </div>
      <div className="flex flex-wrap gap-4 text-[11px] pt-1">
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-slate-700/40 shrink-0" />Q1–Q2: Monitor</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-emerald-500/20 shrink-0" />Q3: Ideal window</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-red-500/25 shrink-0" />Mar: Last chance</span>
      </div>
    </div>
  );
}

// ─── Chapter definitions ──────────────────────────────────────────────────────
interface Chapter {
  id: string;
  n: string;
  title: string;
  teaser: string;
  readTime: string;
  searchable: string;   // plain text for search
  content: React.ReactNode;
}

const CHAPTERS: Chapter[] = [
  {
    id: 'ch1',
    n: '01',
    title: 'What is Tax Loss Harvesting?',
    teaser: 'You made a profit. Now use your losses to legally reduce what you owe.',
    readTime: '3 min',
    searchable: 'tax loss harvesting tlh profit loss realize sell stock legal',
    content: (
      <div className="space-y-4 text-sm text-muted-foreground">
        {/* Opening analogy */}
        <blockquote className="border-l-4 border-primary bg-primary/8 rounded-r-lg p-4 text-foreground italic leading-relaxed">
          "Imagine you made ₹20,000 profit selling TITAN shares. The government wants 20% of that — ₹4,000 in tax.
          But you also have TMPV shares sitting at a ₹15,000 loss. If you sell TMPV now, that ₹15,000 loss cancels
          out most of your ₹20,000 profit. You now owe tax on only ₹5,000 — saving ₹3,000. Completely legal."
        </blockquote>

        <ul className="space-y-2">
          {[
            'Completely legal — encouraged by Indian tax law',
            'You are not avoiding tax, you are optimising it',
            'The loss must be REALIZED — you must actually sell the losing stock',
            'Unrealized losses (stocks you still hold) do not count',
            'You can rebuy the same stock after 30 days',
          ].map(pt => (
            <li key={pt} className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{pt}</span>
            </li>
          ))}
        </ul>

        <BeforeAfterBoxes />

        <KT v="green">
          Tax loss harvesting = booking a paper loss to cancel a realized profit.
          Legal, simple, and one of the most effective tools for Indian investors.
        </KT>
      </div>
    ),
  },

  {
    id: 'ch2',
    n: '02',
    title: 'How Capital Gains Tax Works in India',
    teaser: 'Before you harvest, you need to know what you\'re harvesting against.',
    readTime: '4 min',
    searchable: 'capital gains stcg ltcg short term long term 20% 12.5% exemption section 112a',
    content: (
      <div className="space-y-4 text-sm text-muted-foreground">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            {
              label: 'STCG', sub: 'Short Term Capital Gains',
              color: 'border-orange-500/30 bg-orange-500/[0.07]', tc: 'text-orange-400',
              rows: [
                ['Holding period', '< 12 months'],
                ['Tax rate', '20%'],
                ['Exemption', 'None'],
                ['Example', 'Buy Jan 2025 → Sell Aug 2025'],
              ],
            },
            {
              label: 'LTCG', sub: 'Long Term Capital Gains',
              color: 'border-emerald-500/30 bg-emerald-500/[0.07]', tc: 'text-emerald-400',
              rows: [
                ['Holding period', '≥ 12 months'],
                ['Tax rate', '12.5%'],
                ['Exemption', 'First ₹1,25,000 tax-free'],
                ['Example', 'Buy Jan 2024 → Sell Feb 2025'],
              ],
            },
          ].map(({ label, sub, color, tc, rows }) => (
            <div key={label} className={`rounded-xl border ${color} p-4 space-y-2`}>
              <div>
                <span className={`text-lg font-bold ${tc}`}>{label}</span>
                <p className="text-xs text-muted-foreground">{sub}</p>
              </div>
              {rows.map(([k, v]) => (
                <div key={k} className="flex justify-between text-xs border-t border-border/30 pt-1.5">
                  <span className="text-muted-foreground">{k}</span>
                  <span className="text-foreground font-medium">{v}</span>
                </div>
              ))}
            </div>
          ))}
        </div>

        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-xs min-w-[400px]">
            <thead className="bg-muted/40">
              <tr>
                {['Type','Holding Period','Tax Rate','Exemption'].map(h =>
                  <th key={h} className="text-left px-4 py-2.5 font-semibold text-foreground">{h}</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              <tr>
                <td className="px-4 py-2.5 font-semibold text-orange-400">STCG</td>
                <td className="px-4 py-2.5">Less than 1 year</td>
                <td className="px-4 py-2.5 font-bold text-orange-400">20%</td>
                <td className="px-4 py-2.5 text-muted-foreground">None</td>
              </tr>
              <tr className="bg-muted/10">
                <td className="px-4 py-2.5 font-semibold text-emerald-400">LTCG</td>
                <td className="px-4 py-2.5">1 year or more</td>
                <td className="px-4 py-2.5 font-bold text-emerald-400">12.5%</td>
                <td className="px-4 py-2.5">₹1,25,000 / year</td>
              </tr>
            </tbody>
          </table>
        </div>

        <p className="font-medium text-foreground">LTCG exemption — three scenarios:</p>
        <div className="space-y-3">
          <ExemptionGauge ltcg={80000} />
          <ExemptionGauge ltcg={150000} />
          <ExemptionGauge ltcg={200000} />
        </div>

        <KT v="amber">
          STCG tax (20%) hurts more than LTCG (12.5%).
          Always prioritise offsetting STCG gains first when harvesting.
        </KT>
      </div>
    ),
  },

  {
    id: 'ch3',
    n: '03',
    title: 'The Offset Rules (Most Important Chapter)',
    teaser: 'Not all losses can cancel all gains. Know the rules or you\'ll harvest wrong.',
    readTime: '5 min',
    searchable: 'offset rules stcl ltcl stcg ltcg intraday fno cross category section 70 74',
    content: (
      <div className="space-y-4 text-sm text-muted-foreground">
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/[0.08] p-3 flex gap-2 items-start">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <p className="text-amber-200">
            <strong>This is the rule most investors get wrong.</strong>{' '}
            Read this chapter before touching the harvesting tool.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            {
              title: 'STCG Loss can offset:', tc: 'text-orange-400',
              items: [
                { ok: true,  t: 'STCG Gains — most efficient' },
                { ok: true,  t: 'LTCG Gains — cross-category allowed' },
                { ok: false, t: 'Intraday income' },
                { ok: false, t: 'F&O income' },
              ],
            },
            {
              title: 'LTCG Loss can offset:', tc: 'text-emerald-400',
              items: [
                { ok: true,  t: 'LTCG Gains only' },
                { ok: false, t: 'STCG Gains — most common mistake' },
                { ok: false, t: 'Intraday income' },
                { ok: false, t: 'F&O income' },
              ],
            },
            {
              title: 'Intraday Loss can offset:', tc: 'text-yellow-400',
              items: [
                { ok: true,  t: 'Intraday profits only' },
                { ok: false, t: 'STCG, LTCG, F&O' },
              ],
            },
            {
              title: 'F&O Loss can offset:', tc: 'text-pink-400',
              items: [
                { ok: true,  t: 'F&O profits' },
                { ok: true,  t: 'Other speculative income' },
                { ok: false, t: 'STCG or LTCG' },
              ],
            },
          ].map(({ title, tc, items }) => (
            <div key={title} className="rounded-xl border border-border bg-card/40 p-4 space-y-2">
              <p className={`text-xs font-bold uppercase tracking-wide ${tc}`}>{title}</p>
              {items.map(({ ok, t }) => (
                <div key={t} className="flex items-start gap-2 text-xs">
                  {ok ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" /> : <XCircle className="w-3.5 h-3.5 text-red-500/80 shrink-0 mt-0.5" />}
                  <span className={ok ? 'text-foreground' : 'text-muted-foreground'}>{t}</span>
                </div>
              ))}
            </div>
          ))}
        </div>

        <p className="font-semibold text-foreground">Full offset matrix:</p>
        <OffsetMatrix />

        {/* Case studies */}
        <div className="space-y-3">
          {[
            {
              label: 'Case A', ok: true,
              color: 'border-emerald-500/30 bg-emerald-500/[0.06]', tc: 'text-emerald-400',
              text: '₹30,000 LTCG gains + ₹20,000 STCG losses → STCG losses CAN offset LTCG gains → Net taxable LTCG = ₹10,000',
            },
            {
              label: 'Case B', ok: false,
              color: 'border-red-500/30 bg-red-500/[0.06]', tc: 'text-red-400',
              text: '₹30,000 STCG gains + ₹20,000 LTCG losses → LTCG losses CANNOT offset STCG gains → Still owe tax on full ₹30,000 STCG → LTCG losses wait for future LTCG gains',
            },
          ].map(({ label, color, tc, text }) => (
            <div key={label} className={`rounded-xl border ${color} p-4`}>
              <p className={`text-xs font-bold ${tc} mb-2`}>{label}:</p>
              <p className="text-sm">{text}</p>
            </div>
          ))}
        </div>

        <KT v="amber">
          LTCG losses CANNOT offset STCG gains.
          This is the single most common and most costly mistake Indian investors make.
        </KT>
      </div>
    ),
  },

  {
    id: 'ch4',
    n: '04',
    title: 'The ₹1,25,000 LTCG Exemption Strategy',
    teaser: 'Sometimes the smart move is booking MORE gains, not more losses.',
    readTime: '4 min',
    searchable: 'ltcg exemption 125000 1.25 lakh step up basis exemption harvesting strategy',
    content: (
      <div className="space-y-4 text-sm text-muted-foreground">
        <div className="rounded-xl border border-primary/30 bg-primary/8 p-4">
          <p className="text-foreground font-semibold leading-relaxed">
            If your LTCG gains are already under ₹1,25,000 — they're tax-free.
            Harvesting LTCG losses here is pointless selling.
            The smart move is the opposite: <em>book MORE LTCG gains to use up the exemption.</em>
          </p>
          <p className="mt-2 text-xs text-primary font-medium">
            This strategy is called "Exemption Harvesting" or "Step-Up in Basis"
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card/40 p-4 space-y-3">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wide">How it works:</p>
          <div className="space-y-2 text-sm">
            <div className="flex gap-2"><span className="text-foreground font-medium shrink-0">Scenario:</span><span>LTCG gains this year = ₹80,000 (fully exempt, tax = ₹0)</span></div>
            <div className="flex gap-2"><span className="text-foreground font-medium shrink-0">Remaining:</span><span>₹45,000 exemption untouched</span></div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
            <div className="rounded-lg border border-red-500/20 bg-red-500/[0.05] p-3 space-y-1">
              <p className="text-xs font-bold text-red-400 flex items-center gap-1.5"><XCircle className="w-3.5 h-3.5" />Wrong move</p>
              <p className="text-xs">Harvest LTCG losses → reduces ₹80,000 (already tax-free)</p>
              <p className="text-xs text-muted-foreground/70">Unnecessary selling + brokerage for zero benefit</p>
            </div>
            <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/[0.05] p-3 space-y-1">
              <p className="text-xs font-bold text-emerald-400 flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5" />Right move</p>
              <p className="text-xs">Book ₹45,000 more LTCG gains → still fully exempt (total = ₹1,25,000)</p>
              <p className="text-xs text-muted-foreground/70">Rebuy shares → higher cost basis → less tax in future years</p>
            </div>
          </div>
        </div>

        {/* Exemption bar */}
        <div className="rounded-xl border border-border bg-card/30 p-4 space-y-2">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Exemption usage bar:</p>
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span>Used: ₹80,000</span><span className="text-emerald-400">₹45,000 remaining → book more gains!</span>
            </div>
            <div className="h-4 rounded-full bg-muted/30 overflow-hidden relative">
              <div className="h-full bg-emerald-500 rounded-full" style={{ width: '64%' }} />
              <div className="absolute inset-0 flex items-center px-3">
                <span className="text-[10px] font-bold text-black/70">₹80,000 used</span>
              </div>
            </div>
            <p className="text-[11px] text-emerald-400">Book ₹45,000 more LTCG gains before March 31 — still tax-free</p>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card/40 p-4 space-y-2">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wide">When to use exemption harvesting:</p>
          {[
            { ok: true,  t: 'LTCG gains below ₹1,25,000' },
            { ok: true,  t: 'You have unrealized LTCG gains in portfolio' },
            { ok: true,  t: 'Q3 or Q4 of financial year' },
            { ok: false, t: 'LTCG gains already above ₹1,25,000' },
          ].map(({ ok, t }) => (
            <div key={t} className="flex items-center gap-2 text-sm">
              {ok ? <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> : <XCircle className="w-4 h-4 text-red-500/80 shrink-0" />}
              <span>{t}</span>
            </div>
          ))}
        </div>

        <KT v="blue">
          Check your LTCG exemption status first.
          If unused exemption remains — consider booking gains, not harvesting losses.
        </KT>
      </div>
    ),
  },

  {
    id: 'ch5',
    n: '05',
    title: 'Carry Forward Losses',
    teaser: 'Losses you can\'t use this year aren\'t wasted — they survive for 8 years.',
    readTime: '3 min',
    searchable: 'carry forward loss 8 years itr file deadline stcl ltcl future year',
    content: (
      <div className="space-y-4 text-sm text-muted-foreground">
        <p>
          If you harvest ₹50,000 in losses but only have ₹20,000 in gains, the remaining ₹30,000 loss doesn't disappear.
          It <strong className="text-foreground">carries forward</strong> to the next year — for up to 8 assessment years.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            {
              label: 'FY 2024-25', color: 'border-violet-500/30 bg-violet-500/[0.07]', tc: 'text-violet-400',
              rows: [
                ['STCL harvested', '₹50,000'],
                ['STCG gains', '₹20,000'],
                ['Offset this year', '−₹20,000'],
                ['Carry forward', '₹30,000 STCL →'],
              ],
            },
            {
              label: 'FY 2025-26', color: 'border-emerald-500/30 bg-emerald-500/[0.07]', tc: 'text-emerald-400',
              rows: [
                ['STCG gains', '₹40,000'],
                ['Carry forward used', '−₹30,000'],
                ['Net taxable', '₹10,000'],
                ['Tax saved vs no CF', '₹6,000'],
              ],
            },
          ].map(({ label, color, tc, rows }) => (
            <div key={label} className={`rounded-xl border ${color} p-4 space-y-2`}>
              <p className={`text-xs font-bold uppercase tracking-wide ${tc}`}>{label}</p>
              {rows.map(([k, v]) => (
                <div key={k} className="flex justify-between text-xs border-t border-border/30 pt-1.5">
                  <span className="text-muted-foreground">{k}</span>
                  <span className={`font-medium ${k === 'Tax saved vs no CF' ? 'text-emerald-400' : 'text-foreground'}`}>
                    {v}{k === 'Tax saved vs no CF' && <CheckCircle2 className="w-3 h-3 inline-block ml-1 align-middle" />}
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>

        <CarryForwardBar />

        <div className="rounded-xl border border-border bg-card/40 p-4 space-y-2">
          {[
            { ok: true,  t: 'STCL carries forward 8 years' },
            { ok: true,  t: 'LTCL carries forward 8 years' },
            { ok: true,  t: 'Can offset future gains of appropriate type' },
            { ok: false, t: 'CRITICAL: Must file ITR before July 31 to claim carry forward. Missing this date = loss gone permanently.' },
          ].map(({ ok, t }) => (
            <div key={t} className="flex items-start gap-2 text-sm">
              {ok ? <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-400" /> : <XCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-400" />}
              <span className={ok ? '' : 'text-red-300 font-medium'}>{t}</span>
            </div>
          ))}
        </div>

        <KT v="blue">
          File your ITR before July 31 every year — even if tax due is zero.
          Missing this deadline permanently destroys your carry forward losses.
        </KT>
      </div>
    ),
  },

  {
    id: 'ch6',
    n: '06',
    title: 'The 30-Day Wash Sale Consideration',
    teaser: 'You can rebuy harvested stocks — but timing and reasons matter.',
    readTime: '3 min',
    searchable: 'wash sale rebuy 30 days same stock india rule scrutiny AO',
    content: (
      <div className="space-y-4 text-sm text-muted-foreground">
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.07] p-4">
          <p className="text-emerald-400 font-semibold mb-1">India has NO formal wash sale rule</p>
          <p>Unlike the USA (61-day window), the Indian IT Act has no provision that disallows a loss if you rebuy the same security. Selling at a loss and rebuying immediately is <em>not legally disallowed</em>.</p>
        </div>

        <p className="font-medium text-foreground">Three practical reasons to still wait 30 days:</p>

        {[
          {
            n: '1', title: 'Assessing Officer scrutiny',
            desc: 'Selling and immediately rebuying the same stock can be questioned as a sham transaction with no commercial purpose. Waiting 30 days makes the transaction clearly genuine.',
          },
          {
            n: '2', title: 'Average cost recalculation',
            desc: 'When you sell and rebuy, your average cost resets. A clean 30-day gap ensures your broker records and tax filing reflect this correctly.',
          },
          {
            n: '3', title: 'Better entry opportunity',
            desc: 'The stock is at a loss for a reason. A 30-day wait often gives a better or equal entry price.',
          },
        ].map(({ n, title, desc }) => (
          <div key={n} className="flex gap-3 rounded-xl border border-border bg-card/40 p-4">
            <span className="w-6 h-6 rounded-full bg-primary/20 text-primary text-xs font-bold flex items-center justify-center shrink-0">{n}</span>
            <div>
              <p className="text-foreground font-semibold text-sm">{title}</p>
              <p className="text-sm mt-0.5">{desc}</p>
            </div>
          </div>
        ))}

        <div className="rounded-xl border border-blue-500/30 bg-blue-500/[0.07] p-4">
          <p className="text-blue-400 font-semibold mb-1">Safe alternative to waiting 30 days</p>
          <p>Buy a <em>similar stock in the same sector immediately</em>:</p>
          <p className="mt-1 font-mono text-xs bg-muted/30 rounded px-3 py-2">
            Sold HDFC Bank → Buy ICICI Bank<br/>
            Same market exposure. No waiting needed. No scrutiny risk.
          </p>
        </div>

        <WashSaleCalendar />

        <KT v="amber">
          India has no wash sale law, but wait 30 days before rebuying the same stock
          to avoid AO scrutiny and get a better entry price.
        </KT>
      </div>
    ),
  },

  {
    id: 'ch7',
    n: '07',
    title: 'Grandfathering Rule for Pre-2018 Holdings',
    teaser: 'Bought stocks before 2018? Your tax calculation works differently.',
    readTime: '4 min',
    searchable: 'grandfathering rule 2018 budget jan 31 cost basis ltcg pre 2018 acquisition price',
    content: (
      <div className="space-y-4 text-sm text-muted-foreground">
        <p>
          Before February 1, 2018, LTCG on listed stocks was completely tax-free. When Budget 2018 introduced 12.5% LTCG tax,
          the government promised not to tax gains already made before that date. This protection is called the{' '}
          <strong className="text-foreground">Grandfathering Rule</strong>.
        </p>

        <div className="rounded-xl border border-border bg-card/40 p-4 space-y-2">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wide">The rule:</p>
          <p>For stocks bought <strong className="text-foreground">before January 31, 2018</strong>:</p>
          <div className="rounded-lg border border-primary/20 bg-primary/8 p-3 font-mono text-sm">
            Cost of acquisition = <strong className="text-primary">HIGHER of:</strong><br />
            (a) Your actual purchase price<br />
            (b) Stock's closing price on <strong className="text-yellow-400">January 31, 2018</strong>
          </div>
        </div>

        {/* Math block */}
        <div className="rounded-xl border border-pink-500/20 bg-pink-500/[0.05] p-4 space-y-3">
          <p className="text-xs font-bold text-pink-400 uppercase tracking-wide">Worked example — INFOSYS</p>
          <div className="font-mono text-xs space-y-1.5">
            <div className="flex gap-2"><span className="text-muted-foreground w-40 shrink-0">Bought in 2015:</span><span className="text-foreground">₹500/share</span></div>
            <div className="flex gap-2"><span className="text-muted-foreground w-40 shrink-0">Price Jan 31, 2018:</span><span className="text-yellow-400 font-bold">₹1,100/share ← grandfathered price</span></div>
            <div className="flex gap-2"><span className="text-muted-foreground w-40 shrink-0">Sold in 2024:</span><span className="text-foreground">₹1,800/share</span></div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
            <div className="rounded-lg border border-red-500/20 bg-red-500/[0.05] p-3 space-y-1">
              <p className="text-xs font-bold text-red-400">Without grandfathering</p>
              <p className="font-mono text-xs">Gain = ₹1,800 − ₹500 = <span className="text-red-400">₹1,300</span> taxable</p>
            </div>
            <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/[0.05] p-3 space-y-1">
              <p className="text-xs font-bold text-emerald-400 flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5" />With grandfathering</p>
              <p className="font-mono text-xs">Gain = ₹1,800 − ₹1,100 = <span className="text-emerald-400">₹700</span> taxable</p>
              <p className="font-mono text-xs">Tax saved/share = ₹600 × 12.5% = <strong className="text-emerald-400">₹75</strong></p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-red-500/30 bg-red-500/[0.07] p-4 space-y-1">
          <p className="text-red-400 font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            Why ₹0 cost appears in StockTax Pro
          </p>
          <p>If the Jan 31 2018 price data isn't available for a stock, the app shows ₹0 cost as a placeholder warning.
          <strong className="text-red-300"> Do NOT ignore this.</strong> A ₹0 cost means the entire sale value is treated as gain — massively overstating your tax. Always verify these trades manually.</p>
        </div>

        <KT v="amber">
          If you hold stocks bought before Jan 31, 2018, always verify the cost basis shown
          in your tax software is using the grandfathered price, not your original purchase price.
        </KT>
      </div>
    ),
  },

  {
    id: 'ch8',
    n: '08',
    title: 'Timing Your Harvest Right',
    teaser: 'When you harvest matters almost as much as what you harvest.',
    readTime: '4 min',
    searchable: 'timing harvest march 31 deadline quarterly q3 q4 365 days ltcg advance tax',
    content: (
      <div className="space-y-4 text-sm text-muted-foreground">
        <div className="rounded-xl border border-red-500/30 bg-red-500/[0.07] p-4">
          <p className="text-red-400 font-bold">Hard deadline: March 31</p>
          <p className="mt-1">All harvesting MUST happen by March 31. A loss booked on April 1 belongs to the <em>next</em> financial year.</p>
        </div>

        <FYCalendar />

        <div className="rounded-xl border border-border bg-card/40 p-4 space-y-2">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wide">Quarterly approach:</p>
          {[
            { q: 'Q1 (Apr–Jun)', color: 'text-slate-400', t: 'Review portfolio, identify loss candidates. Don\'t rush.' },
            { q: 'Q2 (Jul–Sep)', color: 'text-slate-400', t: 'Mid-year check — any large losses building up?' },
            { q: 'Q3 (Oct–Dec)', color: 'text-emerald-400', t: 'IDEAL window — enough time, not panicked, market stable.' },
            { q: 'Q4 (Jan–Mar)', color: 'text-amber-400', t: 'Last chance — urgency rises, market may be volatile.' },
          ].map(({ q, color, t }) => (
            <div key={q} className="flex gap-3 text-sm py-1 border-t border-border/30 pt-2">
              <span className={`font-semibold w-28 shrink-0 ${color}`}>{q}</span>
              <span>{t}</span>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-border bg-card/40 p-4 space-y-2">
          <p className="text-foreground font-semibold">The 335–365 day rule</p>
          <p>If a loss position has been held for 11 months — <strong className="text-yellow-400">do NOT harvest yet</strong>. Wait 1–4 more weeks for it to cross 365 days.</p>
          <ul className="space-y-1 mt-1">
            {[
              'It converts from STCL to LTCL',
              'If it\'s a gain stock — you\'ll pay 12.5% instead of 20%',
              'The waiting saves more than the early harvest does',
            ].map(t => (
              <li key={t} className="flex gap-2"><span className="text-primary shrink-0">→</span><span>{t}</span></li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-border bg-card/40 p-4">
          <p className="text-foreground font-semibold mb-2">What NOT to do in the last week of March:</p>
          {[
            'Panic-harvesting illiquid stocks — market impact cost kills savings',
            'Harvesting without checking net saving after brokerage',
            'Selling in last 2 days when T+1 settlement may fall in next FY',
          ].map(t => (
            <div key={t} className="flex gap-2 text-sm py-1">
              <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{t}</span>
            </div>
          ))}
        </div>

        <KT v="green">
          Q3 (Oct–Dec) is the ideal harvest window.
          If a position is near the 365-day mark — always wait for LTCG conversion first.
        </KT>
      </div>
    ),
  },

  {
    id: 'ch9',
    n: '09',
    title: 'Common Mistakes to Avoid',
    teaser: 'Learn from what most investors get wrong — so you don\'t repeat it.',
    readTime: '4 min',
    searchable: 'mistakes errors avoid ltcl stcg over harvest brokerage itr deadline wash sale fno intraday',
    content: (
      <div className="space-y-3 text-sm text-muted-foreground">
        {[
          {
            n: 1, sev: 'high', color: 'border-red-500/30 bg-red-500/[0.06]',
            title: 'Harvesting LTCL when LTCG is under exemption',
            desc: 'Your LTCG gains are ₹80,000 and exemption is ₹1,25,000. LTCG is already tax-free. Harvesting LTCL here helps nothing. You\'re selling for zero benefit and paying brokerage for it.',
          },
          {
            n: 2, sev: 'high', color: 'border-red-500/30 bg-red-500/[0.06]',
            title: 'Using LTCL to offset STCG gains',
            desc: 'LTCL cannot offset STCG gains. Ever. Period. This is the most common and most costly mistake. Check your loss category before harvesting.',
          },
          {
            n: 3, sev: 'med', color: 'border-amber-500/30 bg-amber-500/[0.06]',
            title: 'Over-harvesting',
            desc: 'Calculate exactly how much loss you need. Harvesting ₹2,00,000 when you only need ₹50,000 means unnecessary selling, brokerage, and portfolio disruption.',
          },
          {
            n: 4, sev: 'med', color: 'border-amber-500/30 bg-amber-500/[0.06]',
            title: 'Ignoring brokerage on small losses',
            desc: 'A ₹500 loss saves ₹100 in tax (20%). If brokerage is ₹80 round trip, net saving is ₹20. Focus on losses where net saving is at least ₹500+.',
          },
          {
            n: 5, sev: 'high', color: 'border-red-500/30 bg-red-500/[0.06]',
            title: 'Not filing ITR and losing carry forward',
            desc: 'If you can\'t fully offset losses this year, carry them forward. But you MUST file ITR before July 31. Many people skip filing (no tax due) and permanently lose years of carry forward losses.',
          },
          {
            n: 6, sev: 'med', color: 'border-amber-500/30 bg-amber-500/[0.06]',
            title: 'Rebuying within 30 days',
            desc: 'Selling TMPV at a loss and buying it back the next week can be flagged as a sham transaction by your AO. Wait 30 days or buy a similar stock immediately.',
          },
          {
            n: 7, sev: 'med', color: 'border-amber-500/30 bg-amber-500/[0.06]',
            title: 'Treating F&O losses as delivery losses',
            desc: 'F&O and intraday losses live in a separate bucket. They cannot offset STCG or LTCG gains from delivery trades.',
          },
        ].map(({ n, sev, color, title, desc }) => (
          <div key={n} className={`rounded-xl border ${color} p-4 flex gap-3`}>
            {sev === 'high' ? <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" /> : <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />}
            <div className="space-y-1">
              <p className="font-semibold text-foreground">{n}. {title}</p>
              <p>{desc}</p>
            </div>
          </div>
        ))}

        <KT v="red">
          Two most expensive mistakes:
          (1) LTCL cannot offset STCG — always check categories.
          (2) Missing ITR July 31 deadline = carry forward lost forever.
        </KT>
      </div>
    ),
  },

  {
    id: 'ch10',
    n: '10',
    title: 'How to Harvest Using StockTax Pro',
    teaser: 'Put it all together — a step-by-step walkthrough of the app.',
    readTime: '5 min',
    searchable: 'step by step upload overview stcg ltcg harvest auto select itr execute broker app workflow',
    content: (
      <div className="space-y-1 text-sm text-muted-foreground">
        {[
          {
            n: 1,
            title: 'Upload Your Documents',
            desc: 'Upload broker P&L report (Excel/CSV) + Demat portfolio (PDF). App parses everything automatically.',
            to: '/upload', linkLabel: 'Upload page',
          },
          {
            n: 2,
            title: 'Check Your Tax Situation',
            desc: 'Go to Overview — see current tax liability. Note your STCG gains, LTCG gains, exemption used. This tells you exactly how much to harvest.',
            to: '/dashboard/overview', linkLabel: 'Overview',
          },
          {
            n: 3,
            title: 'Review STCG / LTCG Breakdown',
            desc: 'See all closed trades. Understand which gains are exposed to tax.',
            to: '/dashboard/stcg-ltcg', linkLabel: 'STCG / LTCG',
          },
          {
            n: 4,
            title: 'Run Auto Select Optimal Harvest',
            desc: 'Click "Auto Select Optimal Harvest". Review selected + skipped stocks. Check AI Insights for personalised advice.',
            to: '/dashboard/harvesting', linkLabel: 'Tax Harvesting',
          },
          {
            n: 5,
            title: 'Customise and Confirm',
            desc: 'Adjust quantities if needed. Note rebuy dates on each card. Confirm net saving after brokerage is positive.',
            to: null, linkLabel: null,
          },
          {
            n: 6,
            title: 'Execute and Track',
            desc: 'Place actual sell orders in your broker app. Download Harvest Plan PDF for records. Note safe rebuy dates.',
            to: null, linkLabel: null,
          },
          {
            n: 7,
            title: 'File Your ITR',
            desc: 'After March 31: go to ITR Summary. Schedule 112A includes all harvested trades. File ITR before July 31 to preserve carry forward.',
            to: '/dashboard/itr-summary', linkLabel: 'ITR Summary',
          },
        ].map(({ n, title, desc, to, linkLabel }, idx, arr) => (
          <div key={n} className="flex gap-4">
            <div className="flex flex-col items-center">
              <div className="w-8 h-8 rounded-full bg-primary/15 border border-primary/30 flex items-center justify-center shrink-0">
                <span className="text-xs font-bold text-primary">{n}</span>
              </div>
              {idx < arr.length - 1 && <div className="w-px flex-1 bg-border/40 my-1 min-h-[16px]" />}
            </div>
            <div className={`pb-4 space-y-1 flex-1 ${idx < arr.length - 1 ? '' : 'pb-0'}`}>
              <p className="font-semibold text-foreground flex items-center flex-wrap gap-x-3 gap-y-1">
                {title}
                {to && linkLabel && <GoLink to={to} label={linkLabel} />}
              </p>
              <p>{desc}</p>
            </div>
          </div>
        ))}

        <KT v="green">
          Tax loss harvesting takes 15 minutes to execute but can save thousands in tax.
          Start with Auto Select — the app handles the complex math automatically.
        </KT>
      </div>
    ),
  },
];

export const LEARNING_CHAPTERS = CHAPTERS;

// ─── Quick Reference panel ────────────────────────────────────────────────────
function QuickReferencePanel() {
  const navigate = useNavigate();
  return (
    <div className="space-y-3">
      {/* Tax Rates */}
      <div className="rounded-xl border border-border bg-card/50 p-4 space-y-2">
        <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Tax Rates</p>
        {[
          { label: 'STCG', value: '20%', color: 'text-orange-400' },
          { label: 'LTCG', value: '12.5%', color: 'text-emerald-400' },
          { label: 'LTCG Exemption', value: '₹1,25,000/year', color: 'text-primary' },
        ].map(({ label, value, color }) => (
          <div key={label} className="flex justify-between items-center text-sm">
            <span className="text-muted-foreground">{label}</span>
            <span className={`font-bold ${color}`}>{value}</span>
          </div>
        ))}
      </div>

      {/* Offset mini-matrix */}
      <div className="rounded-xl border border-border bg-card/50 p-4 space-y-2">
        <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Offset Rules</p>
        <div className="space-y-1 font-mono text-xs">
          <div className="flex items-center gap-2"><span className="text-orange-400 w-10 shrink-0">STCL</span><span className="flex items-center gap-1">→ STCG <CheckCircle2 className="w-3 h-3 text-emerald-400" /> LTCG <CheckCircle2 className="w-3 h-3 text-emerald-400" /></span></div>
          <div className="flex items-center gap-2"><span className="text-emerald-400 w-10 shrink-0">LTCL</span><span className="flex items-center gap-1">→ STCG <XCircle className="w-3 h-3 text-red-400" /> LTCG <CheckCircle2 className="w-3 h-3 text-emerald-400" /></span></div>
        </div>
      </div>

      {/* Key Dates */}
      <div className="rounded-xl border border-border bg-card/50 p-4 space-y-2">
        <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Key Dates</p>
        {[
          { label: 'Harvest by',          value: 'March 31',  color: 'text-red-400' },
          { label: 'ITR deadline',        value: 'July 31',   color: 'text-amber-400' },
          { label: 'Carry forward',       value: '8 years',   color: 'text-violet-400' },
        ].map(({ label, value, color }) => (
          <div key={label} className="flex justify-between items-center text-sm">
            <span className="text-muted-foreground">{label}</span>
            <span className={`font-bold ${color}`}>{value}</span>
          </div>
        ))}
      </div>

      {/* Quick Links */}
      <div className="rounded-xl border border-border bg-card/50 p-4 space-y-2">
        <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Quick Links</p>
        {[
          { label: 'Tax Harvesting',  to: '/dashboard/harvesting' },
          { label: 'STCG / LTCG',    to: '/dashboard/stcg-ltcg' },
          { label: 'Carry Forward',  to: '/dashboard/carry-forward' },
          { label: 'ITR Summary',    to: '/dashboard/itr-summary' },
        ].map(({ label, to }) => (
          <button
            key={to}
            onClick={() => navigate(to)}
            className="flex items-center gap-1.5 text-sm text-primary hover:underline w-full text-left"
          >
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────
export default function LearningGuide() {
  const { readIds, markRead } = useGuideProgress();
  const [openItems, setOpenItems] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  // Mark page as visited (remove pulse badge)
  useEffect(() => {
    try { localStorage.setItem(VISITED_KEY, '1'); } catch { /* noop */ }
  }, []);

  const q = search.trim().toLowerCase();

  const filtered = useMemo(() => {
    if (!q) return CHAPTERS;
    return CHAPTERS.filter(ch =>
      ch.title.toLowerCase().includes(q) ||
      ch.teaser.toLowerCase().includes(q) ||
      ch.searchable.includes(q)
    );
  }, [q]);

  const handleValueChange = (values: string[]) => {
    // mark newly opened chapters as read
    values.filter(v => !openItems.includes(v)).forEach(markRead);
    setOpenItems(values);
  };

  const progress = Math.round((readIds.size / CHAPTERS.length) * 100);
  const allDone = readIds.size >= CHAPTERS.length;

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header */}
      <div className="space-y-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center shrink-0 mt-0.5">
            <BookOpen className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold text-foreground leading-tight">Tax Loss Harvesting — Complete Guide</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Everything you need to know about saving tax legally through smart loss harvesting in India
            </p>
          </div>
        </div>

        {/* Progress bar */}
        <div className="rounded-xl border border-border bg-card/40 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground flex items-center gap-2">
              <BookOpen className="w-4 h-4" />
              Reading progress
            </span>
            <span className="text-sm font-semibold text-foreground">{readIds.size} of 10 chapters read</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>
      </div>

      {/* All-done banner */}
      {allDone && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.08] p-5 flex items-start gap-4">
          <Trophy className="w-8 h-8 text-yellow-400 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-bold text-emerald-300 text-base">Guide complete! You're ready to start harvesting.</p>
            <p className="text-sm text-muted-foreground mt-1">
              You now understand every rule needed for tax-optimal investing in India.
            </p>
            <Button
              size="sm"
              className="mt-3 bg-emerald-600 hover:bg-emerald-500 text-white gap-2"
              onClick={() => navigate('/dashboard/harvesting')}
            >
              → Start Tax Harvesting <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      )}

      {/* Search */}
      <div className="space-y-1.5 max-w-lg">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search within guide..."
            className="pl-9 pr-9 bg-card/60 border-border"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        {search && (
          <p className="text-xs text-muted-foreground">
            {filtered.length} chapter{filtered.length !== 1 ? 's' : ''} match{filtered.length === 1 ? 'es' : ''} "{search}"
          </p>
        )}
      </div>

      {/* 2-col layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6 items-start">

        {/* Left — Chapters */}
        <div className="space-y-2">
          {filtered.length === 0 && (
            <p className="text-muted-foreground text-sm text-center py-10">No chapters match "{search}".</p>
          )}

          <Accordion
            type="multiple"
            value={openItems}
            onValueChange={handleValueChange}
            className="space-y-2"
          >
            {filtered.map(ch => {
              const isRead = readIds.has(ch.id);
              const isOpen = openItems.includes(ch.id);
              return (
                <AccordionItem
                  key={ch.id}
                  value={ch.id}
                  className="border border-border rounded-xl overflow-hidden bg-card/40 hover:bg-card/60 transition-colors"
                >
                  <AccordionTrigger className="hover:no-underline px-5 py-4 [&>svg]:hidden">
                    <div className="flex items-center gap-4 w-full">
                      {/* Chapter number */}
                      <span className={`text-3xl font-black leading-none w-12 text-right shrink-0 tabular-nums transition-colors ${isRead ? 'text-emerald-500/60' : 'text-muted-foreground/20'}`}>
                        {ch.n}
                      </span>

                      {/* Title + teaser */}
                      <div className="flex-1 min-w-0 text-left space-y-0.5">
                        <p className="font-semibold text-foreground leading-snug">
                          <H t={ch.title} q={q} />
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          <H t={ch.teaser} q={q} />
                        </p>
                      </div>

                      {/* Badges */}
                      <div className="flex items-center gap-2 shrink-0 ml-2">
                        {isRead && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                        <span className="text-[10px] text-muted-foreground flex items-center gap-1 bg-muted/30 px-2 py-0.5 rounded-full">
                          <Clock className="w-3 h-3" />{ch.readTime}
                        </span>
                        <ChevronDown className="w-4 h-4 text-muted-foreground transition-transform duration-200 [[data-state=open]_&]:rotate-180" />
                      </div>
                    </div>
                  </AccordionTrigger>

                  <AccordionContent className="px-5 pb-5 pt-1 border-t border-border/40">
                    <div className="space-y-4">
                      {isOpen && <LessonVideo lessonNumber={Number(ch.n)} title={ch.title} />}
                      {ch.content}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        </div>

        {/* Right — Sticky Quick Reference */}
        <div className="lg:sticky lg:top-6">
          <QuickReferencePanel />
        </div>

      </div>
    </div>
  );
}
