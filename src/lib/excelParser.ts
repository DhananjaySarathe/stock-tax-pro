import * as xlsx from 'xlsx';
import { RealizedGain } from '../types/tax';

export const parseExcelPnL = async (file: File): Promise<RealizedGain[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const buffer = e.target?.result;
        if (!buffer) throw new Error('Failed to read file buffer');

        const workbook = xlsx.read(buffer, { type: 'buffer' });
        const sheetName = workbook.SheetNames[0]; 
        const sheet = workbook.Sheets[sheetName];
        const data = xlsx.utils.sheet_to_json<any>(sheet, { defval: null });

        const gains: RealizedGain[] = [];
        
        let isDataRow = false;
        let symbolKey = '__EMPTY';
        let stcgKey = '__EMPTY_19';
        let ltcgKey = '__EMPTY_18';

        for (const row of data) {
          const values = Object.values(row) as any[];
          if (!isDataRow) {
            if (values.includes('Scrip Symbol') && values.includes('Short term PnL')) {
              isDataRow = true;
              
              for (const [key, value] of Object.entries(row)) {
                if (value === 'Scrip Symbol') symbolKey = key;
                if (value === 'Short term PnL') stcgKey = key;
                if (value === 'Long term PnL') ltcgKey = key;
              }
            }
            continue;
          }

          const symbol = row[symbolKey];
          if (!symbol || symbol.toString().trim() === 'Total' || symbol.toString().trim() === '') {
            continue; 
          }

          const stcg = parseFloat(row[stcgKey]);
          const ltcg = parseFloat(row[ltcgKey]);

          if (!isNaN(stcg) && stcg !== 0) {
            gains.push({
              isin: symbol, 
              symbol: symbol,
              amount: stcg,
              type: 'STCG'
            });
          }

          if (!isNaN(ltcg) && ltcg !== 0) {
            gains.push({
              isin: symbol,
              symbol: symbol,
              amount: ltcg,
              type: 'LTCG'
            });
          }
        }

        resolve(gains);
      } catch (err) {
        reject(err);
      }
    };

    reader.onerror = (err) => reject(err);
    reader.readAsArrayBuffer(file);
  });
};
