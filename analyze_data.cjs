const fs = require('fs');
const path = require('path');
const xlsx = require('xlsx');
const pdfParse = require('pdf-parse');

async function analyze() {
  const excelPath = path.join(__dirname, 'public', 'ProfitLoss_Statement_D362171.xlsx');
  try {
    const workbook = xlsx.readFile(excelPath);
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    // Convert to JSON
    const data = xlsx.utils.sheet_to_json(sheet, { defval: null });
    
    fs.writeFileSync(
      path.join(__dirname, 'excel_dump.json'), 
      JSON.stringify(data.slice(0, 50), null, 2),
      'utf8'
    );
  } catch (err) {
    console.error('Error Excel:', err);
  }

  const pdfPath = path.join(__dirname, 'public', 'DP Transaction Cum Holding Statement of D362171.pdf');
  try {
    const dataBuffer = fs.readFileSync(pdfPath);
    const pdfData = await pdfParse(dataBuffer);
    
    fs.writeFileSync(
      path.join(__dirname, 'pdf_dump.json'), 
      JSON.stringify({ text: pdfData.text.substring(0, 3000) }, null, 2),
      'utf8'
    );
  } catch (err) {
    console.error('Error PDF:', err);
  }
}

analyze().then(() => process.exit(0));
