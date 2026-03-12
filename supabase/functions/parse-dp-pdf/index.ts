import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import pdfParse from "npm:pdf-parse@1.1.1";

interface HoldingLot {
  id: string; 
  isin: string;
  symbol: string;
  quantity: number;
  acquisitionDate: string; 
  costPrice: number | null; 
  currentMarketPrice: number;
  requiresManualInput: boolean;
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const formData = await req.formData();
    const pdfFile = formData.get('file') as File;

    if (!pdfFile) {
      return new Response(JSON.stringify({ error: 'No PDF file provided under "file" key.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const arrayBuffer = await pdfFile.arrayBuffer();
    // Deno runs pdf-parse through npm compatibility layer
    const pdfBuffer = Buffer.from(arrayBuffer); 
    
    const data = await pdfParse(pdfBuffer);
    const text = data.text;
    const lines = text.split('\n').map((l: string) => l.trim()).filter((l: string) => l.length > 0);

    const lots: HoldingLot[] = [];
    
    let currentIsin: string | null = null;
    let currentSymbol: string | null = null;

    const isinRegex = /^(IN[A-Z0-9]{10})/;
    const closingBalanceRegex = /CLOSING BALANCE0*(\d+(?:\.\d+)?)/;
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      const isinMatch = line.match(isinRegex);
      if (isinMatch) {
        currentIsin = isinMatch[1];
        currentSymbol = null;
        for (let j = i + 1; j <= i + 3; j++) {
          if (lines[j] && !lines[j].match(/OPENING|CLOSING/) && lines[j].length > 3) {
            currentSymbol = lines[j];
            break;
          }
        }
        continue;
      }

      if (currentIsin && line.includes('CLOSING BALANCE')) {
        const cbMatch = line.match(closingBalanceRegex);
        if (cbMatch) {
          const qtyStr = cbMatch[1];
          const quantity = parseFloat(qtyStr);
          
          if (quantity > 0) {
            lots.push({
              id: `${currentIsin}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
              isin: currentIsin,
              symbol: currentSymbol || currentIsin,
              quantity: quantity,
              acquisitionDate: new Date().toISOString(),
              costPrice: null,
              currentMarketPrice: 0,
              requiresManualInput: true
            });
          }
        }
        currentIsin = null;
      }
    }

    return new Response(JSON.stringify({ lots }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message || 'Error processing PDF' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
