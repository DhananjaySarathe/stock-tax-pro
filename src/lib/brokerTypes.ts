import { PnLSummary, Holding } from './types';

export type BrokerType = 'angelone' | 'kite' | 'upstox';

export interface BrokerInfo {
  id: BrokerType;
  name: string;
  color: string;
  description: string;
  pnlLabel: string;
  holdingsLabel: string;
  pnlAccept: string;
  holdingsAccept: string;
  pnlHelp: string[];
  holdingsHelp: string[];
}

export const BROKERS: Record<BrokerType, BrokerInfo> = {
  angelone: {
    id: 'angelone',
    name: 'Angel One',
    color: 'hsl(210, 100%, 50%)',
    description: 'Tax P&L Statement + Holding Details',
    pnlLabel: 'Tax P&L Statement (.xlsx)',
    holdingsLabel: 'Holding Details (.xlsx)',
    pnlAccept: '.xlsx,.xls',
    holdingsAccept: '.xlsx,.xls,.csv',
    pnlHelp: [
      'Log in to AngelOne web → My Account → Tax P&L',
      'Select the Financial Year',
      'Click "Download" to get the .xlsx file',
    ],
    holdingsHelp: [
      'Go to Portfolio → Holdings',
      'Click "Download" or "Export" to get your holding details Excel',
      'File may be password-protected with your PAN number',
    ],
  },
  kite: {
    id: 'kite',
    name: 'Kite (Zerodha)',
    color: 'hsl(140, 70%, 45%)',
    description: 'Tax P&L Report + Holdings CSV',
    pnlLabel: 'Tax P&L Report (.xlsx)',
    holdingsLabel: 'Holdings Export (.csv)',
    pnlAccept: '.xlsx,.xls',
    holdingsAccept: '.csv,.xlsx,.xls',
    pnlHelp: [
      'Log in to Zerodha Console → Reports → Tax P&L',
      'Select the Financial Year',
      'Click "Download" to get the .xlsx file',
    ],
    holdingsHelp: [
      'Log in to Kite → Portfolio → Holdings',
      'Click the download/export icon to get your holdings CSV',
    ],
  },
  upstox: {
    id: 'upstox',
    name: 'Upstox',
    color: 'hsl(270, 70%, 55%)',
    description: 'Tax Report + Holdings Report',
    pnlLabel: 'Tax Report (.xlsx)',
    holdingsLabel: 'Holdings Report (.xlsx)',
    pnlAccept: '.xlsx,.xls',
    holdingsAccept: '.xlsx,.xls',
    pnlHelp: [
      'Log in to Upstox web → Reports → Tax Report',
      'Select the Financial Year',
      'Click "Download" to get the .xlsx file',
    ],
    holdingsHelp: [
      'Go to Portfolio → Holdings',
      'Click "Download" to get the holdings report',
    ],
  },
};

export interface BrokerData {
  broker: BrokerType;
  pnl: PnLSummary | null;
  holdings: Holding[];
  pnlFileName: string;
  holdingsFileName: string;
}

/** Auto-detect broker from file content (best effort) */
export function detectBroker(buffer: ArrayBuffer): BrokerType | null {
  try {
    const XLSX = require('xlsx');
    const wb = XLSX.read(buffer, { type: 'array' });
    const firstSheet = wb.Sheets[wb.SheetNames[0]];
    const data: (string | number)[][] = XLSX.utils.sheet_to_json(firstSheet, { header: 1, defval: '' });
    
    for (let i = 0; i < Math.min(data.length, 15); i++) {
      const rowStr = data[i].map(c => String(c).toLowerCase()).join(' ');
      if (rowStr.includes('angel') || rowStr.includes('angelone')) return 'angelone';
      if (rowStr.includes('zerodha') || rowStr.includes('kite')) return 'kite';
      if (rowStr.includes('upstox') || rowStr.includes('rksv')) return 'upstox';
    }
  } catch {
    // ignore
  }
  return null;
}
