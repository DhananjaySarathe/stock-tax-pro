import { describe, it } from 'vitest';
import * as XLSX from 'xlsx';
import * as fs from 'fs';
import * as path from 'path';

describe('Portfolio inspection', () => {
  it('inspects the file', () => {
    const buffer = fs.readFileSync(path.join(__dirname, 'sample-portfolio.xlsx'));
    const wb = XLSX.read(buffer, { type: 'buffer' });

    console.log('Sheet names:', wb.SheetNames);

    for (const name of wb.SheetNames) {
      const ws = wb.Sheets[name];
      const data: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
      console.log(`\n=== Sheet: ${name} (${data.length} rows) ===`);
      for (let i = 0; i < Math.min(20, data.length); i++) {
        console.log(`Row ${i}:`, JSON.stringify(data[i]));
      }
    }
  });
});
