import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer';
import type { Trade, CarryForwardLoss, TaxSummary } from '@/lib/types';
import { fmtDateStr, getIsin } from '@/lib/itrExportUtils';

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
  // Page
  page: {
    paddingTop: 44, paddingBottom: 44, paddingLeft: 44, paddingRight: 44,
    fontFamily: 'Helvetica', fontSize: 9, color: DARK, backgroundColor: '#FFFFFF',
  },
  // Fixed header / footer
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
  headerRight:  { fontSize: 8, color: MUTED },
  // Cover
  coverBrand:    { fontSize: 14, fontFamily: 'Helvetica-Bold', color: TEAL, marginBottom: 52 },
  coverTitle:    { fontSize: 28, fontFamily: 'Helvetica-Bold', color: DARK, marginBottom: 6 },
  coverSub:      { fontSize: 11, color: MUTED, marginBottom: 36 },
  coverFormBox:  {
    backgroundColor: TEAL, borderRadius: 8,
    paddingTop: 22, paddingBottom: 22, paddingLeft: 28, paddingRight: 28,
    alignItems: 'center', marginBottom: 32, alignSelf: 'flex-start',
  },
  coverFormLabel: { fontSize: 9, color: '#FFFFFF', marginBottom: 4 },
  coverFormValue: { fontSize: 34, fontFamily: 'Helvetica-Bold', color: '#FFFFFF' },
  // Summary grid (2 cols)
  summaryGrid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 20 },
  summaryItem: { width: '50%', paddingRight: 10, marginBottom: 12 },
  summaryLabel: { fontSize: 7, color: MUTED, marginBottom: 2 },
  summaryValue: { fontSize: 11, fontFamily: 'Helvetica-Bold', color: DARK },
  // Sections
  section: { marginBottom: 20 },
  sectionTitle: { fontSize: 11, fontFamily: 'Helvetica-Bold', color: DARK, marginBottom: 3 },
  sectionNote:  { fontSize: 7, color: MUTED, marginBottom: 10 },
  // Info / warning boxes
  infoBox: {
    backgroundColor: '#EFF9F6', borderRadius: 4,
    paddingTop: 10, paddingBottom: 10, paddingLeft: 12, paddingRight: 12,
    borderLeftWidth: 3, borderLeftColor: TEAL,
  },
  warnBox: {
    backgroundColor: '#FFFBEB', borderRadius: 4,
    paddingTop: 10, paddingBottom: 10, paddingLeft: 12, paddingRight: 12,
    borderLeftWidth: 3, borderLeftColor: AMBER,
  },
  dangerBox: {
    backgroundColor: '#FFF1F2', borderRadius: 6,
    paddingTop: 12, paddingBottom: 12, paddingLeft: 14, paddingRight: 14,
    borderWidth: 1, borderColor: '#FECDD3',
    marginTop: 8,
  },
  // Rows
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  rowLabel: { fontSize: 8, color: MUTED },
  rowValue: { fontSize: 8, fontFamily: 'Helvetica-Bold', color: DARK },
  divider: { borderTopWidth: 1, borderTopColor: BORDER, marginTop: 6, marginBottom: 6 },
  // Table
  tableHead: {
    flexDirection: 'row',
    backgroundColor: DARK,
    paddingTop: 6, paddingBottom: 6, paddingLeft: 8, paddingRight: 8,
    borderRadius: 3,
    marginBottom: 1,
  },
  tableHeadCell: { fontSize: 7, fontFamily: 'Helvetica-Bold', color: '#FFFFFF' },
  tableRow: {
    flexDirection: 'row',
    paddingTop: 5, paddingBottom: 5, paddingLeft: 8, paddingRight: 8,
    borderBottomWidth: 1, borderBottomColor: BORDER,
  },
  tableRowEven: { backgroundColor: LIGHT },
  tableCell:      { fontSize: 7.5, color: DARK },
  tableCellMono:  { fontSize: 7.5, color: MUTED, fontFamily: 'Helvetica' },
  tableCellGreen: { fontSize: 7.5, color: GREEN, fontFamily: 'Helvetica-Bold' },
  tableCellRed:   { fontSize: 7.5, color: RED,   fontFamily: 'Helvetica-Bold' },
  tableFooter: {
    paddingTop: 5, paddingBottom: 5, paddingLeft: 8, paddingRight: 8,
    backgroundColor: LIGHT,
  },
  // Totals box
  totalsBox: {
    alignSelf: 'flex-end', width: 230,
    backgroundColor: LIGHT, borderRadius: 4,
    paddingTop: 10, paddingBottom: 10, paddingLeft: 12, paddingRight: 12,
    marginTop: 10,
  },
});

// ─── Helpers ──────────────────────────────────────────────────────────────────
const rs = (n: number) => `Rs.${Math.round(Math.abs(n)).toLocaleString('en-IN')}`;
const today = () =>
  new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

// ─── Fixed header/footer (rendered on every page) ────────────────────────────
const PageHeader = ({ fy }: { fy: string }) => (
  <View style={s.fixedHeader} fixed>
    <Text style={s.headerBrand}>StockTax Pro</Text>
    <Text style={s.headerRight}>ITR Summary • FY {fy}</Text>
  </View>
);

const PageFooter = ({ fy }: { fy: string }) => (
  <View style={s.fixedFooter} fixed>
    <Text>StockTax Pro — ITR Summary FY {fy}</Text>
    <Text>Generated on {today()}</Text>
  </View>
);

// ─── Column widths for 112A / STCG tables ────────────────────────────────────
// A4 content width = 595.28 − 88 = 507.28pt
const COL = { sym: 68, isin: 88, date: 58, cost: 72, sale: 72 }; // gain = flex 1

// ─── Reusable trade table ─────────────────────────────────────────────────────
function TradeTable({ trades }: { trades: Trade[] }) {
  return (
    <View>
      <View style={s.tableHead}>
        <Text style={[s.tableHeadCell, { width: COL.sym }]}>Symbol</Text>
        <Text style={[s.tableHeadCell, { width: COL.isin }]}>ISIN</Text>
        <Text style={[s.tableHeadCell, { width: COL.date }]}>Buy Date</Text>
        <Text style={[s.tableHeadCell, { width: COL.date }]}>Sell Date</Text>
        <Text style={[s.tableHeadCell, { width: COL.cost, textAlign: 'right' }]}>Cost (Rs.)</Text>
        <Text style={[s.tableHeadCell, { width: COL.sale, textAlign: 'right' }]}>Sale (Rs.)</Text>
        <Text style={[s.tableHeadCell, { flex: 1, textAlign: 'right' }]}>Gain/(Loss)</Text>
      </View>
      {trades.map((t, i) => {
        const gain = (t.sellPrice! - t.buyPrice) * t.quantity - t.brokerage;
        const even = i % 2 === 1;
        return (
          <View key={t.id} wrap={false} style={even ? { ...s.tableRow, ...s.tableRowEven } : s.tableRow}>
            <Text style={{ ...s.tableCell, width: COL.sym, fontFamily: 'Helvetica-Bold' }}>{t.symbol}</Text>
            <Text style={{ ...s.tableCellMono, width: COL.isin }}>{getIsin(t.symbol)}</Text>
            <Text style={{ ...s.tableCellMono, width: COL.date }}>{fmtDateStr(t.buyDate)}</Text>
            <Text style={{ ...s.tableCellMono, width: COL.date }}>{fmtDateStr(t.sellDate)}</Text>
            <Text style={{ ...s.tableCell, width: COL.cost, textAlign: 'right' }}>
              {Math.round(t.buyPrice * t.quantity).toLocaleString('en-IN')}
            </Text>
            <Text style={{ ...s.tableCell, width: COL.sale, textAlign: 'right' }}>
              {Math.round(t.sellPrice! * t.quantity).toLocaleString('en-IN')}
            </Text>
            <Text style={{ ...(gain >= 0 ? s.tableCellGreen : s.tableCellRed), flex: 1, textAlign: 'right' }}>
              {gain >= 0 ? '' : '-'}{Math.abs(Math.round(gain)).toLocaleString('en-IN')}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

// ─── Main PDF document ────────────────────────────────────────────────────────
interface Props {
  selectedFY: string;
  itrForm: string;
  ltcgTrades: Trade[];
  stcgTrades: Trade[];
  computedTax: TaxSummary;
  carryForwardLosses: CarryForwardLoss[];
  hasFNO: boolean;
  hasIntraday: boolean;
}

export function ItrPdfDocument({
  selectedFY, itrForm, ltcgTrades, stcgTrades,
  computedTax, carryForwardLosses, hasFNO, hasIntraday,
}: Props) {
  const netSTCG = computedTax.stcgGains - computedTax.stcgLosses;
  const netLTCG = computedTax.ltcgGains - computedTax.ltcgLosses;

  return (
    <Document
      title={`ITR Summary FY ${selectedFY}`}
      author="StockTax Pro"
      subject={`Income Tax Return Summary for FY ${selectedFY}`}
    >
      {/* ════ Page 1: Cover ════ */}
      <Page size="A4" style={s.page}>
        <Text style={s.coverBrand}>StockTax Pro</Text>
        <Text style={s.coverTitle}>ITR Summary</Text>
        <Text style={s.coverSub}>Financial Year {selectedFY}  •  Client Copy</Text>

        <View style={s.coverFormBox}>
          <Text style={s.coverFormLabel}>Recommended Filing Form</Text>
          <Text style={s.coverFormValue}>{itrForm}</Text>
        </View>

        {/* Key metrics 2-col grid */}
        <View style={s.summaryGrid}>
          <View style={s.summaryItem}>
            <Text style={s.summaryLabel}>STCG Net Gain</Text>
            <Text style={{ ...s.summaryValue, color: netSTCG >= 0 ? GREEN : RED }}>{rs(netSTCG)}</Text>
          </View>
          <View style={s.summaryItem}>
            <Text style={s.summaryLabel}>LTCG Net Gain</Text>
            <Text style={{ ...s.summaryValue, color: netLTCG >= 0 ? GREEN : RED }}>{rs(netLTCG)}</Text>
          </View>
          <View style={s.summaryItem}>
            <Text style={s.summaryLabel}>STCG Tax (Section 111A @ 20%)</Text>
            <Text style={s.summaryValue}>{rs(computedTax.stcgTax)}</Text>
          </View>
          <View style={s.summaryItem}>
            <Text style={s.summaryLabel}>LTCG Tax (Section 112A @ 12.5%)</Text>
            <Text style={s.summaryValue}>{rs(computedTax.ltcgTax)}</Text>
          </View>
          <View style={s.summaryItem}>
            <Text style={s.summaryLabel}>Total Estimated Tax Liability</Text>
            <Text style={{ ...s.summaryValue, color: RED, fontSize: 14 }}>
              {rs(computedTax.totalTaxLiability)}
            </Text>
          </View>
          <View style={s.summaryItem}>
            <Text style={s.summaryLabel}>LTCG Trades (Schedule 112A)</Text>
            <Text style={s.summaryValue}>{ltcgTrades.length} entries</Text>
          </View>
        </View>

        <View style={s.infoBox}>
          <Text style={{ fontSize: 8, color: '#065F46', lineHeight: 1.6 }}>
            This ITR summary is generated by StockTax Pro based on your imported trade data.
            All figures are approximate. LTCG gains up to Rs.1,25,000 are exempt under Section 112A.
            Please verify with a Chartered Accountant before filing.
          </Text>
        </View>

        <PageFooter fy={selectedFY} />
      </Page>

      {/* ════ Page 2: Schedule 112A ════ */}
      <Page size="A4" style={[s.page, { paddingTop: 56 }]}>
        <PageHeader fy={selectedFY} />

        <View style={s.section}>
          <Text style={s.sectionTitle}>Schedule 112A — Long Term Capital Gains</Text>
          <Text style={s.sectionNote}>
            Enter in ITR → Schedule CG → Section 112A  |  Equity / Equity MF held more than 12 months
          </Text>

          {ltcgTrades.length === 0 ? (
            <View style={s.infoBox}>
              <Text style={{ fontSize: 8, color: MUTED }}>
                No LTCG trades found for FY {selectedFY}.
              </Text>
            </View>
          ) : (
            <TradeTable trades={ltcgTrades} />
          )}

          {/* LTCG totals box */}
          <View wrap={false} style={s.totalsBox}>
            <View style={s.row}>
              <Text style={s.rowLabel}>Total LTCG Gains</Text>
              <Text style={{ ...s.rowValue, color: GREEN }}>{rs(computedTax.ltcgGains)}</Text>
            </View>
            <View style={s.row}>
              <Text style={s.rowLabel}>LTCG Losses Offset</Text>
              <Text style={{ ...s.rowValue, color: RED }}>− {rs(computedTax.ltcgLosses)}</Text>
            </View>
            <View style={s.row}>
              <Text style={s.rowLabel}>Section 112A Exemption</Text>
              <Text style={{ ...s.rowValue, color: TEAL }}>− Rs.1,25,000</Text>
            </View>
            <View style={s.divider} />
            <View style={s.row}>
              <Text style={{ fontSize: 9, fontFamily: 'Helvetica-Bold', color: DARK }}>
                LTCG Tax Payable
              </Text>
              <Text style={{ fontSize: 9, fontFamily: 'Helvetica-Bold', color: RED }}>
                {rs(computedTax.ltcgTax)}
              </Text>
            </View>
          </View>
        </View>

        <PageFooter fy={selectedFY} />
      </Page>

      {/* ════ Page 3: Schedule CG + CF + Tax Summary ════ */}
      <Page size="A4" style={[s.page, { paddingTop: 56 }]}>
        <PageHeader fy={selectedFY} />

        {/* Schedule CG — STCG */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Schedule CG — Short Term Capital Gains (Section 111A)</Text>
          <Text style={s.sectionNote}>
            Enter in ITR → Schedule CG → Row 5(a)  |  Equity delivery trades held ≤ 12 months
          </Text>

          {/* STCG summary card */}
          <View wrap={false} style={{ ...s.infoBox, marginBottom: 12 }}>
            <View style={s.row}>
              <Text style={s.rowLabel}>STCG Gross Gains</Text>
              <Text style={{ ...s.rowValue, color: GREEN }}>{rs(computedTax.stcgGains)}</Text>
            </View>
            <View style={s.row}>
              <Text style={s.rowLabel}>STCG Losses Offset</Text>
              <Text style={{ ...s.rowValue, color: RED }}>− {rs(computedTax.stcgLosses)}</Text>
            </View>
            <View style={s.divider} />
            <View style={s.row}>
              <Text style={s.rowLabel}>STCG Net Taxable</Text>
              <Text style={s.rowValue}>{rs(netSTCG)}</Text>
            </View>
            <View style={s.row}>
              <Text style={{ fontSize: 9, fontFamily: 'Helvetica-Bold', color: DARK }}>
                STCG Tax Payable (@ 20%)
              </Text>
              <Text style={{ fontSize: 9, fontFamily: 'Helvetica-Bold', color: RED }}>
                {rs(computedTax.stcgTax)}
              </Text>
            </View>
          </View>

          {/* Top 20 STCG trades */}
          {stcgTrades.length > 0 && (
            <>
              <TradeTable trades={stcgTrades.slice(0, 20)} />
              {stcgTrades.length > 20 && (
                <View style={s.tableFooter}>
                  <Text style={{ fontSize: 7, color: MUTED, textAlign: 'center' }}>
                    … and {stcgTrades.length - 20} more trades — see Excel export for the complete list
                  </Text>
                </View>
              )}
            </>
          )}
        </View>

        {/* Business Income (F&O / Intraday) */}
        {(hasFNO || hasIntraday) && (
          <View wrap={false} style={[s.warnBox, s.section]}>
            <Text style={{ fontSize: 9, fontFamily: 'Helvetica-Bold', color: '#92400E', marginBottom: 8 }}>
              PGBP — Business Income (Profits & Gains from Business / Profession)
            </Text>
            {hasFNO && (
              <View style={s.row}>
                <Text style={s.rowLabel}>F&O Income (Non-Speculative)</Text>
                <Text style={s.rowValue}>{rs(computedTax.fnoIncome)}</Text>
              </View>
            )}
            {hasIntraday && (
              <View style={s.row}>
                <Text style={s.rowLabel}>Intraday Income (Speculative)</Text>
                <Text style={s.rowValue}>{rs(computedTax.intradayIncome)}</Text>
              </View>
            )}
            <Text style={{ fontSize: 7, color: MUTED, marginTop: 4 }}>
              Taxed at applicable slab rate. Report under PGBP schedule in {itrForm}.
            </Text>
          </View>
        )}

        {/* Carry Forward Losses */}
        {carryForwardLosses.length > 0 && (
          <View wrap={false} style={s.section}>
            <Text style={s.sectionTitle}>Carry Forward Losses</Text>
            <Text style={s.sectionNote}>
              Prior-year losses eligible to offset current-year gains
            </Text>
            <View style={s.tableHead}>
              <Text style={[s.tableHeadCell, { width: 55 }]}>FY</Text>
              <Text style={[s.tableHeadCell, { flex: 1 }]}>STCL</Text>
              <Text style={[s.tableHeadCell, { flex: 1 }]}>LTCL</Text>
              <Text style={[s.tableHeadCell, { flex: 1 }]}>Speculative</Text>
              <Text style={[s.tableHeadCell, { flex: 1 }]}>Non-Spec</Text>
              <Text style={[s.tableHeadCell, { width: 60 }]}>Expires FY</Text>
            </View>
            {carryForwardLosses.map((l, i) => (
              <View key={l.fy} style={i % 2 === 1 ? { ...s.tableRow, ...s.tableRowEven } : s.tableRow}>
                <Text style={{ ...s.tableCell, width: 55, fontFamily: 'Helvetica-Bold' }}>FY {l.fy}</Text>
                <Text style={{ ...s.tableCellRed, flex: 1 }}>{l.stcl.toLocaleString('en-IN')}</Text>
                <Text style={{ ...s.tableCellRed, flex: 1 }}>{l.ltcl.toLocaleString('en-IN')}</Text>
                <Text style={{ ...s.tableCell, flex: 1 }}>{l.speculativeLoss.toLocaleString('en-IN')}</Text>
                <Text style={{ ...s.tableCell, flex: 1 }}>{l.nonSpeculativeLoss.toLocaleString('en-IN')}</Text>
                <Text style={{ ...s.tableCellMono, width: 60 }}>{l.expiryFY}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Total tax liability box */}
        <View wrap={false} style={s.dangerBox}>
          <Text style={{ fontSize: 10, fontFamily: 'Helvetica-Bold', color: '#9F1239', marginBottom: 10 }}>
            Total Estimated Tax Liability
          </Text>
          <View style={s.row}>
            <Text style={s.rowLabel}>STCG Tax (20%)</Text>
            <Text style={s.rowValue}>{rs(computedTax.stcgTax)}</Text>
          </View>
          <View style={s.row}>
            <Text style={s.rowLabel}>LTCG Tax (12.5%)</Text>
            <Text style={s.rowValue}>{rs(computedTax.ltcgTax)}</Text>
          </View>
          {(hasFNO || hasIntraday) && (
            <View style={s.row}>
              <Text style={s.rowLabel}>Business Income Tax (est. @ 30%)</Text>
              <Text style={s.rowValue}>
                {rs((computedTax.fnoIncome + computedTax.intradayIncome) * 0.3)}
              </Text>
            </View>
          )}
          <View style={s.divider} />
          <View style={s.row}>
            <Text style={{ fontSize: 11, fontFamily: 'Helvetica-Bold', color: DARK }}>
              TOTAL ESTIMATED TAX
            </Text>
            <Text style={{ fontSize: 11, fontFamily: 'Helvetica-Bold', color: RED }}>
              {rs(computedTax.totalTaxLiability)}
            </Text>
          </View>
          <Text style={{ fontSize: 7, color: MUTED, marginTop: 8, lineHeight: 1.5 }}>
            Approximate figure only. Does not include surcharge, cess, or advance tax interest (Sec 234B/234C).
            Please consult a Chartered Accountant before filing.
          </Text>
        </View>

        <PageFooter fy={selectedFY} />
      </Page>
    </Document>
  );
}
