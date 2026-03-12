import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { supabase } from '../lib/supabase'; // Assuming a generic supabase client
import { parseExcelPnL } from '../lib/excelParser';
import { generateTaxStrategy } from '../lib/taxEngine';
import { TaxEngineOutput, HoldingLot, RealizedGain } from '../types/tax';
import { Upload, File, AlertCircle, RefreshCw, Calculator, IndianRupee } from 'lucide-react';

export const TaxHarvestingDashboard = () => {
  const [pnlFile, setPnlFile] = useState<File | null>(null);
  const [holdingFile, setHoldingFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TaxEngineOutput | null>(null);
  const [unresolvedLots, setUnresolvedLots] = useState<HoldingLot[]>([]);

  const onDropPnL = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) setPnlFile(acceptedFiles[0]);
  }, []);

  const onDropHolding = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) setHoldingFile(acceptedFiles[0]);
  }, []);

  const { getRootProps: getRootPnL, getInputProps: getInputPnL } = useDropzone({
    onDrop: onDropPnL,
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls']
    },
    maxFiles: 1
  });

  const { getRootProps: getRootHolding, getInputProps: getInputHolding } = useDropzone({
    onDrop: onDropHolding,
    accept: {
      'application/pdf': ['.pdf']
    },
    maxFiles: 1
  });

  const processFiles = async () => {
    if (!pnlFile || !holdingFile) {
      setError('Please upload both the Realized P&L Excel and DP Holdings PDF.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // 1. Process Excel
      const gains = await parseExcelPnL(pnlFile);

      // 2. Process PDF via Supabase Edge Function
      const formData = new FormData();
      formData.append('file', holdingFile);
      
      const { data: pdfResponse, error: pdfError } = await supabase.functions.invoke('parse-dp-pdf', {
        body: formData,
      });

      if (pdfError || !pdfResponse?.lots) {
        throw new Error(pdfError?.message || 'Failed to parse PDF.');
      }

      const rawHoldings: HoldingLot[] = pdfResponse.lots;
      
      // 3. Generate Tax Strategy 
      // Initially, cost prices are null, so we'll collect the unresolved lots.
      const strategyOutput = generateTaxStrategy(gains, rawHoldings);
      setResult(strategyOutput);
      
      const unresolved = rawHoldings.filter(r => r.requiresManualInput);
      setUnresolvedLots(unresolved);

    } catch (err: any) {
      console.error(err);
      setError(err.message || 'An unexpected error occurred during processing.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto p-6 space-y-8 bg-gray-50 min-h-screen">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Tax Loss Harvesting Engine</h1>
        <p className="text-gray-500">Upload your AngelOne statements to calculate strict IT Act offset permutations.</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* P&L Upload */}
        <div 
          {...getRootPnL()} 
          className={`p-8 border-2 border-dashed rounded-xl flex flex-col items-center justify-center cursor-pointer transition-colors ${
            pnlFile ? 'border-green-500 bg-green-50' : 'border-gray-300 hover:border-indigo-400 hover:bg-indigo-50'
          }`}
        >
          <input {...getInputPnL()} />
          <Upload className="w-10 h-10 text-gray-400 mb-4" />
          {pnlFile ? (
            <div className="text-center">
              <p className="text-sm font-medium text-green-700">{pnlFile.name}</p>
              <p className="text-xs text-green-500 mt-1">Ready</p>
            </div>
          ) : (
            <div className="text-center">
              <p className="text-sm font-medium text-gray-700">Upload Realized P&L</p>
              <p className="text-xs text-gray-400 mt-1">Excel formats only (.xlsx)</p>
            </div>
          )}
        </div>

        {/* DP Holdings Upload */}
        <div 
          {...getRootHolding()} 
          className={`p-8 border-2 border-dashed rounded-xl flex flex-col items-center justify-center cursor-pointer transition-colors ${
            holdingFile ? 'border-green-500 bg-green-50' : 'border-gray-300 hover:border-indigo-400 hover:bg-indigo-50'
          }`}
        >
          <input {...getInputHolding()} />
          <File className="w-10 h-10 text-gray-400 mb-4" />
          {holdingFile ? (
            <div className="text-center">
              <p className="text-sm font-medium text-green-700">{holdingFile.name}</p>
              <p className="text-xs text-green-500 mt-1">Ready</p>
            </div>
          ) : (
            <div className="text-center">
              <p className="text-sm font-medium text-gray-700">Upload DP Holding Statement</p>
              <p className="text-xs text-gray-400 mt-1">PDF format only (.pdf)</p>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-red-50 text-red-700 p-4 rounded-lg flex items-start space-x-3">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <p className="text-sm font-medium">{error}</p>
        </div>
      )}

      <div className="flex justify-center">
        <button
          onClick={processFiles}
          disabled={!pnlFile || !holdingFile || loading}
          className="flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-3 rounded-xl font-medium shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? (
            <RefreshCw className="w-5 h-5 animate-spin" />
          ) : (
            <Calculator className="w-5 h-5" />
          )}
          <span>{loading ? 'Crunching Numbers...' : 'Generate Tax Strategy'}</span>
        </button>
      </div>

      {result && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
            <h2 className="text-xl font-semibold text-gray-800">Current Tax Liability</h2>
            <div className="flex items-center space-x-1 text-2xl font-bold text-red-600">
              <IndianRupee className="w-6 h-6" />
              <span>{result.currentTaxLiability.totalTax.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-6">
            <div className="space-y-1">
              <p className="text-xs text-gray-500 uppercase font-semibold">Total STCG</p>
              <p className="text-lg font-medium text-gray-900">₹{result.currentTaxLiability.totalSTCG.toLocaleString()}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-gray-500 uppercase font-semibold">Total LTCG</p>
              <p className="text-lg font-medium text-gray-900">₹{result.currentTaxLiability.totalLTCG.toLocaleString()}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-gray-500 uppercase font-semibold">STCG Tax (20%)</p>
              <p className="text-lg font-medium text-red-600">₹{result.currentTaxLiability.stcgTax.toLocaleString()}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-gray-500 uppercase font-semibold">LTCG Tax (&gt;1.25L)</p>
              <p className="text-lg font-medium text-red-600">₹{result.currentTaxLiability.ltcgTax.toLocaleString()}</p>
            </div>
          </div>
        </div>
      )}

      {unresolvedLots.length > 0 && (
        <div className="bg-amber-50 rounded-2xl border border-amber-200 p-6 space-y-4">
          <div className="flex items-center space-x-3 text-amber-800">
            <AlertCircle className="w-6 h-6" />
            <h3 className="font-semibold text-lg">Action Required: Input Cost Basis</h3>
          </div>
          <p className="text-sm text-amber-700">
            The DP Holding Statement does not contain cost prices. In order to recommend tax loss harvesting trades, we need the average current cost price for the following {unresolvedLots.length} holdings.
          </p>
          {/* Note: In a full app, this would be a large data table form mapping unresolvedLots.map() with input fields. */}
        </div>
      )}
      
      {result && result.recommendedTrades.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-green-50/50">
            <h2 className="text-xl font-semibold text-gray-800">Harvesting Strategy</h2>
            <div className="flex items-center space-x-1 text-2xl font-bold text-green-600">
              <IndianRupee className="w-6 h-6" />
              <span>{result.totalPotentialSavings.toLocaleString('en-IN', { maximumFractionDigits: 0 })} Saved</span>
            </div>
          </div>
          <div className="p-0">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-gray-500 uppercase bg-gray-50">
                <tr>
                  <th className="px-6 py-3">Scrip Symbol</th>
                  <th className="px-6 py-3">Suggested Sale Qty</th>
                  <th className="px-6 py-3">Loss Type</th>
                  <th className="px-6 py-3">Expected Realized Loss</th>
                  <th className="px-6 py-3 text-right">Tax Saved</th>
                </tr>
              </thead>
              <tbody>
                {result.recommendedTrades.map((trade, idx) => (
                  <tr key={idx} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50">
                    <td className="px-6 py-4 font-medium text-gray-900">{trade.symbol}</td>
                    <td className="px-6 py-4">{trade.quantityToSell}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${trade.lossType === 'STCL' ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'}`}>
                        {trade.lossType}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-red-600 font-medium">₹{trade.realizedLoss.toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
                    <td className="px-6 py-4 text-right text-green-600 font-medium">₹{trade.taxSaved.toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
