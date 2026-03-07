import { Holding } from '@/lib/types';
import { TaxBadge } from './TaxBadge';
import { MoneyDisplay } from './MoneyDisplay';
import { useStore } from '@/store/useStore';
import { calculateHarvestSaving } from '@/lib/taxEngine';

interface HarvestSliderProps {
  holding: Holding;
}

export function HarvestSlider({ holding }: HarvestSliderProps) {
  const { simulationState, setSimulationQty, computedTax } = useStore();
  const qty = simulationState[holding.symbol] || 0;
  const saving = calculateHarvestSaving(holding, qty, computedTax);
  const bookedLoss = qty > 0 ? (holding.currentPrice - holding.avgBuyPrice) * qty : 0;
  const isLoss = holding.unrealizedPnL < 0;

  return (
    <div className={`card-finance p-4 transition-all ${!isLoss ? 'opacity-50' : ''}`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-foreground">{holding.symbol}</span>
          <span className="text-xs px-1.5 py-0.5 rounded bg-muted text-muted-foreground">NSE</span>
          <TaxBadge category={holding.category} />
        </div>
      </div>

      <div className="flex gap-4 text-xs text-muted-foreground mb-3">
        <span>Qty: {holding.quantity}</span>
        <span>Avg: <span className="font-mono">₹{holding.avgBuyPrice.toLocaleString('en-IN')}</span></span>
        <span>CMP: <span className="font-mono">₹{holding.currentPrice.toLocaleString('en-IN')}</span></span>
      </div>

      <div className="mb-3">
        <span className="text-xs text-muted-foreground">Unrealized P&L: </span>
        <MoneyDisplay value={holding.unrealizedPnL} showSign className="text-sm" />
      </div>

      {isLoss && (
        <>
          <div className="flex items-center gap-3 mb-2">
            <span className="text-xs text-muted-foreground w-6">{0}</span>
            <input
              type="range"
              min={0}
              max={holding.quantity}
              value={qty}
              onChange={(e) => setSimulationQty(holding.symbol, parseInt(e.target.value))}
              className="flex-1 h-2 rounded-full appearance-none cursor-pointer
                [&::-webkit-slider-track]:rounded-full [&::-webkit-slider-track]:bg-muted
                [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5
                [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary
                [&::-webkit-slider-thumb]:shadow-[0_0_10px_hsl(163,100%,42%,0.4)]
                [&::-webkit-slider-thumb]:transition-all [&::-webkit-slider-thumb]:hover:scale-110"
            />
            <span className="text-xs text-muted-foreground w-10 text-right">{holding.quantity}</span>
          </div>

          {qty > 0 && (
            <div className="bg-muted/50 rounded-lg p-3 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Selling {qty} shares</span>
                <span className="text-muted-foreground">→</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Booking loss</span>
                <MoneyDisplay value={bookedLoss} className="text-xs" />
              </div>
              <div className="flex justify-between font-medium">
                <span className="text-primary">Tax saving</span>
                <span className="text-primary font-mono">₹{Math.round(saving).toLocaleString('en-IN')}</span>
              </div>
            </div>
          )}
        </>
      )}

      {!isLoss && (
        <p className="text-xs text-muted-foreground italic">No saving potential</p>
      )}
    </div>
  );
}
