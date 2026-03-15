import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer';
import type { TaxSummary } from '@/lib/types';

// ─── Design tokens ────────────────────────────────────────────────────────────
const TEAL   = '#00D4AA';
const DARK   = '#1E293B';
const MUTED  = '#64748B';
const LIGHT  = '#F8FAFC';
const BORDER = '#E2E8F0';
const RED    = '#F43F5E';
const GREEN  = '#10B981';
const AMBER  = '#F59E0B';

const s = StyleSheet.create({
  page: {
    paddingTop: 44, paddingBottom: 44, paddingLeft: 44, paddingRight: 44,
    fontFamily: 'Helvetica', fontSize: 9, color: DARK, backgroundColor: '#FFFFFF',
  },
  fixedHeader: {
    position: 'absolute', top: 16, left: 44, right: 44,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    borderBottomWidth: 1, borderBottomColor: BORDER, paddingBottom: 6,
  },
  fixedFooter: {
    position: 'absolute', bottom: 16, left: 44, right: 44,
    flexDirection: 'row', justifyContent: 'space-between',
    borderTopWidth: 1, borderTopColor: BORDER, paddingTop: 6,
    fontSize: 7, color: MUTED,
  },
  headerBrand: { fontSize: 10, fontFamily: 'Helvetica-Bold', color: TEAL },
  headerRight: { fontSize: 8, color: MUTED },

  // Cover section
  coverBrand:  { fontSize: 13, fontFamily: 'Helvetica-Bold', color: TEAL, marginBottom: 40 },
  coverTitle:  { fontSize: 26, fontFamily: 'Helvetica-Bold', color: DARK, marginBottom: 5 },
  coverSub:    { fontSize: 10, color: MUTED, marginBottom: 32 },

  // Savings hero box
  heroBox: {
    backgroundColor: TEAL, borderRadius: 8,
    paddingTop: 20, paddingBottom: 20, paddingLeft: 24, paddingRight: 24,
    alignSelf: 'flex-start', marginBottom: 28,
  },
  heroLabel: { fontSize: 8, color: '#FFFFFF', marginBottom: 4 },
  heroValue: { fontSize: 32, fontFamily: 'Helvetica-Bold', color: '#FFFFFF' },
  heroSub:   { fontSize: 8, color: '#CFFEF3', marginTop: 4 },

  // Grid
  grid2: { flexDirection: 'row', gap: 12, marginBottom: 20 },
  gridItem: { flex: 1, borderWidth: 1, borderColor: BORDER, borderRadius: 6, padding: 12 },
  gridLabel: { fontSize: 7, color: MUTED, marginBottom: 6, fontFamily: 'Helvetica-Bold' },

  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  rowLabel: { fontSize: 8, color: MUTED },
  rowValue: { fontSize: 8, fontFamily: 'Helvetica-Bold', color: DARK },
  divider:  { borderTopWidth: 1, borderTopColor: BORDER, marginTop: 6, marginBottom: 6 },

  // Table
  tableHead: {
    flexDirection: 'row', backgroundColor: DARK,
    paddingTop: 6, paddingBottom: 6, paddingLeft: 8, paddingRight: 8,
    borderRadius: 3, marginBottom: 1,
  },
  tableHeadCell: { fontSize: 7, fontFamily: 'Helvetica-Bold', color: '#FFFFFF' },
  tableRow: {
    flexDirection: 'row',
    paddingTop: 5, paddingBottom: 5, paddingLeft: 8, paddingRight: 8,
    borderBottomWidth: 1, borderBottomColor: BORDER,
  },
  tableRowEven: { backgroundColor: LIGHT },
  tableCell:    { fontSize: 7.5, color: DARK },
  tableCellRed: { fontSize: 7.5, color: RED, fontFamily: 'Helvetica-Bold' },
  tableCellGreen: { fontSize: 7.5, color: GREEN, fontFamily: 'Helvetica-Bold' },
  tableCellAmber: { fontSize: 7.5, color: AMBER, fontFamily: 'Helvetica-Bold' },
  tableFooter: {
    paddingTop: 5, paddingBottom: 5, paddingLeft: 8, paddingRight: 8,
    backgroundColor: LIGHT,
  },

  // Info box
  infoBox: {
    backgroundColor: '#EFF9F6', borderRadius: 4,
    paddingTop: 10, paddingBottom: 10, paddingLeft: 12, paddingRight: 12,
    borderLeftWidth: 3, borderLeftColor: TEAL, marginBottom: 16,
  },
  dangerBox: {
    backgroundColor: '#FFF1F2', borderRadius: 6,
    paddingTop: 10, paddingBottom: 10, paddingLeft: 12, paddingRight: 12,
    borderWidth: 1, borderColor: '#FECDD3', marginTop: 8,
  },
  sectionTitle: { fontSize: 11, fontFamily: 'Helvetica-Bold', color: DARK, marginBottom: 10 },
});

// ─── Helpers ──────────────────────────────────────────────────────────────────
const rs  = (n: number) => `Rs.${Math.round(Math.abs(n)).toLocaleString('en-IN')}`;
const pct = (n: number) => `${(n * 100).toFixed(1)}%`;
const today = () =>
  new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

// ─── Types ────────────────────────────────────────────────────────────────────
export interface HarvestRow {
  symbol: string;
  category: 'STCG' | 'LTCG';
  qty: number;
  totalLoss: number;
  taxSaving: number;
  brokerage: number;
}

export interface HarvestPdfProps {
  selectedFY: string;
  computedTax: TaxSummary;
  stats: {
    totalHarvested: number;
    totalTaxSaved: number;
    totalBrokerage: number;
    netSaving: number;
    carryForwardCreated: number;
    stcgTaxAfter: number;
    ltcgTaxAfter: number;
    selectedStocks: number;
  };
  rows: HarvestRow[];
}

// ─── Fixed header / footer ────────────────────────────────────────────────────
const PageHeader = ({ fy }: { fy: string }) => (
  <View style={s.fixedHeader} fixed>
    <Text style={s.headerBrand}>StockTax Pro</Text>
    <Text style={s.headerRight}>Tax Loss Harvest Plan • FY {fy}</Text>
  </View>
);

const PageFooter = ({ fy }: { fy: string }) => (
  <View style={s.fixedFooter} fixed>
    <Text>StockTax Pro — Tax Loss Harvest Plan FY {fy}</Text>
    <Text>Generated on {today()}</Text>
  </View>
);

// ─── Main PDF document ────────────────────────────────────────────────────────
export function HarvestPdfDocument({ selectedFY, computedTax, stats, rows }: HarvestPdfProps) {
  const taxAfterTotal = stats.stcgTaxAfter + stats.ltcgTaxAfter;
  const saving = computedTax.totalTaxLiability - taxAfterTotal;
  const savingPct = computedTax.totalTaxLiability > 0
    ? saving / computedTax.totalTaxLiability
    : 0;

  const stclRows = rows.filter(r => r.category === 'STCG');
  const ltclRows = rows.filter(r => r.category === 'LTCG');

  return (
    <Document
      title={`Harvest Plan FY ${selectedFY}`}
      author="StockTax Pro"
      subject={`Tax Loss Harvest Plan for FY ${selectedFY}`}
    >
      {/* ════ Page 1: Summary ════ */}
      <Page size="A4" style={s.page}>
        <Text style={s.coverBrand}>StockTax Pro</Text>
        <Text style={s.coverTitle}>Tax Loss Harvest Plan</Text>
        <Text style={s.coverSub}>Financial Year {selectedFY}  •  Generated on {today()}</Text>

        {/* Savings hero */}
        <View style={s.heroBox}>
          <Text style={s.heroLabel}>Estimated Tax Saving</Text>
          <Text style={s.heroValue}>{rs(saving)}</Text>
          <Text style={s.heroSub}>
            {pct(savingPct)} reduction  •  Net of brokerage: {rs(stats.netSaving)}
          </Text>
        </View>

        {/* Before / After grid */}
        <View style={s.grid2}>
          {/* Before */}
          <View style={s.gridItem}>
            <Text style={s.gridLabel}>BEFORE HARVEST</Text>
            <View style={s.row}>
              <Text style={s.rowLabel}>STCG Tax (20%)</Text>
              <Text style={s.rowValue}>{rs(computedTax.stcgTax)}</Text>
            </View>
            <View style={s.row}>
              <Text style={s.rowLabel}>LTCG Tax (12.5%)</Text>
              <Text style={s.rowValue}>{rs(computedTax.ltcgTax)}</Text>
            </View>
            <View style={s.divider} />
            <View style={s.row}>
              <Text style={{ fontSize: 9, fontFamily: 'Helvetica-Bold', color: RED }}>Total</Text>
              <Text style={{ fontSize: 9, fontFamily: 'Helvetica-Bold', color: RED }}>
                {rs(computedTax.totalTaxLiability)}
              </Text>
            </View>
          </View>

          {/* After */}
          <View style={s.gridItem}>
            <Text style={s.gridLabel}>AFTER HARVEST</Text>
            <View style={s.row}>
              <Text style={s.rowLabel}>STCG Tax (20%)</Text>
              <Text style={{ ...s.rowValue, color: GREEN }}>{rs(stats.stcgTaxAfter)}</Text>
            </View>
            <View style={s.row}>
              <Text style={s.rowLabel}>LTCG Tax (12.5%)</Text>
              <Text style={{ ...s.rowValue, color: GREEN }}>{rs(stats.ltcgTaxAfter)}</Text>
            </View>
            <View style={s.divider} />
            <View style={s.row}>
              <Text style={{ fontSize: 9, fontFamily: 'Helvetica-Bold', color: GREEN }}>Total</Text>
              <Text style={{ fontSize: 9, fontFamily: 'Helvetica-Bold', color: GREEN }}>
                {rs(taxAfterTotal)}
              </Text>
            </View>
          </View>
        </View>

        {/* Harvest summary stats */}
        <View style={{ ...s.infoBox, marginBottom: 20 }}>
          <View style={s.row}>
            <Text style={s.rowLabel}>Stocks to Sell</Text>
            <Text style={s.rowValue}>{stats.selectedStocks}</Text>
          </View>
          <View style={s.row}>
            <Text style={s.rowLabel}>Total Loss to Harvest</Text>
            <Text style={s.rowValue}>{rs(stats.totalHarvested)}</Text>
          </View>
          <View style={s.row}>
            <Text style={s.rowLabel}>Estimated Brokerage + STT</Text>
            <Text style={{ ...s.rowValue, color: RED }}>- {rs(stats.totalBrokerage)}</Text>
          </View>
          <View style={s.divider} />
          <View style={s.row}>
            <Text style={{ fontSize: 9, fontFamily: 'Helvetica-Bold', color: DARK }}>Net Tax Saving</Text>
            <Text style={{ fontSize: 9, fontFamily: 'Helvetica-Bold', color: TEAL }}>{rs(stats.netSaving)}</Text>
          </View>
          {stats.carryForwardCreated > 0 && (
            <View style={{ marginTop: 6 }}>
              <Text style={{ fontSize: 7.5, color: AMBER }}>
                LTCL Carry Forward created: {rs(stats.carryForwardCreated)} (eligible for next 8 FYs)
              </Text>
            </View>
          )}
        </View>

        {/* Offset rules reminder */}
        <View style={s.dangerBox}>
          <Text style={{ fontSize: 8, color: '#92400E', fontFamily: 'Helvetica-Bold', marginBottom: 5 }}>
            Important: India's Tax Loss Offset Rules (Section 70/71)
          </Text>
          <Text style={{ fontSize: 7.5, color: MUTED, lineHeight: 1.6 }}>
            • STCL (Short-Term Capital Loss) — offsets STCG first, then remaining STCL can offset LTCG.{'\n'}
            • LTCL (Long-Term Capital Loss) — can only offset LTCG, never STCG.{'\n'}
            • LTCG of up to Rs.1,25,000 is exempt under Section 112A — harvest LTCL only beyond this threshold.{'\n'}
            • You must execute the sell orders through your broker before March 31 of FY {selectedFY}.
          </Text>
        </View>

        <PageFooter fy={selectedFY} />
      </Page>

      {/* ════ Page 2: Stock-by-stock harvest list ════ */}
      <Page size="A4" style={[s.page, { paddingTop: 56 }]}>
        <PageHeader fy={selectedFY} />

        {/* STCL table */}
        {stclRows.length > 0 && (
          <View style={{ marginBottom: 24 }}>
            <Text style={s.sectionTitle}>
              Short-Term Loss Holdings to Harvest (STCL — Offsets STCG & LTCG)
            </Text>

            <View style={s.tableHead}>
              <Text style={[s.tableHeadCell, { width: 80 }]}>Symbol</Text>
              <Text style={[s.tableHeadCell, { width: 55, textAlign: 'center' }]}>Type</Text>
              <Text style={[s.tableHeadCell, { width: 50, textAlign: 'right' }]}>Qty</Text>
              <Text style={[s.tableHeadCell, { flex: 1, textAlign: 'right' }]}>Loss Amount</Text>
              <Text style={[s.tableHeadCell, { flex: 1, textAlign: 'right' }]}>Tax Saving</Text>
              <Text style={[s.tableHeadCell, { width: 70, textAlign: 'right' }]}>Brokerage</Text>
            </View>

            {stclRows.map((r, i) => (
              <View key={r.symbol} style={i % 2 === 1 ? { ...s.tableRow, ...s.tableRowEven } : s.tableRow}>
                <Text style={{ ...s.tableCell, width: 80, fontFamily: 'Helvetica-Bold' }}>{r.symbol}</Text>
                <Text style={{ ...s.tableCellAmber, width: 55, textAlign: 'center' }}>STCL</Text>
                <Text style={{ ...s.tableCell, width: 50, textAlign: 'right' }}>{r.qty}</Text>
                <Text style={{ ...s.tableCellRed, flex: 1, textAlign: 'right' }}>
                  - {rs(r.totalLoss)}
                </Text>
                <Text style={{ ...s.tableCellGreen, flex: 1, textAlign: 'right' }}>
                  + {rs(r.taxSaving)}
                </Text>
                <Text style={{ ...s.tableCell, width: 70, textAlign: 'right', color: MUTED }}>
                  {rs(r.brokerage)}
                </Text>
              </View>
            ))}

            {/* STCL totals */}
            <View style={s.tableFooter}>
              <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 16 }}>
                <Text style={{ fontSize: 8, fontFamily: 'Helvetica-Bold', color: RED }}>
                  Total Loss: - {rs(stclRows.reduce((s, r) => s + r.totalLoss, 0))}
                </Text>
                <Text style={{ fontSize: 8, fontFamily: 'Helvetica-Bold', color: GREEN }}>
                  Total Saving: + {rs(stclRows.reduce((s, r) => s + r.taxSaving, 0))}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* LTCL table */}
        {ltclRows.length > 0 && (
          <View>
            <Text style={s.sectionTitle}>
              Long-Term Loss Holdings to Harvest (LTCL — Offsets LTCG Only)
            </Text>

            <View style={s.tableHead}>
              <Text style={[s.tableHeadCell, { width: 80 }]}>Symbol</Text>
              <Text style={[s.tableHeadCell, { width: 55, textAlign: 'center' }]}>Type</Text>
              <Text style={[s.tableHeadCell, { width: 50, textAlign: 'right' }]}>Qty</Text>
              <Text style={[s.tableHeadCell, { flex: 1, textAlign: 'right' }]}>Loss Amount</Text>
              <Text style={[s.tableHeadCell, { flex: 1, textAlign: 'right' }]}>Tax Saving</Text>
              <Text style={[s.tableHeadCell, { width: 70, textAlign: 'right' }]}>Brokerage</Text>
            </View>

            {ltclRows.map((r, i) => (
              <View key={r.symbol} style={i % 2 === 1 ? { ...s.tableRow, ...s.tableRowEven } : s.tableRow}>
                <Text style={{ ...s.tableCell, width: 80, fontFamily: 'Helvetica-Bold' }}>{r.symbol}</Text>
                <Text style={{ ...s.tableCellGreen, width: 55, textAlign: 'center' }}>LTCL</Text>
                <Text style={{ ...s.tableCell, width: 50, textAlign: 'right' }}>{r.qty}</Text>
                <Text style={{ ...s.tableCellRed, flex: 1, textAlign: 'right' }}>
                  - {rs(r.totalLoss)}
                </Text>
                <Text style={{ ...s.tableCellGreen, flex: 1, textAlign: 'right' }}>
                  + {rs(r.taxSaving)}
                </Text>
                <Text style={{ ...s.tableCell, width: 70, textAlign: 'right', color: MUTED }}>
                  {rs(r.brokerage)}
                </Text>
              </View>
            ))}

            <View style={s.tableFooter}>
              <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 16 }}>
                <Text style={{ fontSize: 8, fontFamily: 'Helvetica-Bold', color: RED }}>
                  Total Loss: - {rs(ltclRows.reduce((s, r) => s + r.totalLoss, 0))}
                </Text>
                <Text style={{ fontSize: 8, fontFamily: 'Helvetica-Bold', color: GREEN }}>
                  Total Saving: + {rs(ltclRows.reduce((s, r) => s + r.taxSaving, 0))}
                </Text>
              </View>
            </View>
          </View>
        )}

        {rows.length === 0 && (
          <View style={s.infoBox}>
            <Text style={{ fontSize: 9, color: MUTED }}>No stocks selected for harvesting.</Text>
          </View>
        )}

        <PageFooter fy={selectedFY} />
      </Page>
    </Document>
  );
}
