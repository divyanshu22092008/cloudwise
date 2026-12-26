import React from 'react';
import { Sparkles, CheckCircle2, TrendingDown } from 'lucide-react';
import { formatInr } from '../lib/format';

export default function MixedPlanCard({ mixedPlan }) {
  const candidates = mixedPlan.candidates || [];
  const maxCompute = Math.max(...candidates.map((c) => c.computeCost), 1);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="rounded-xl border border-[#E6DFAF] bg-[#FFF4C2]/60 p-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#202020]">
            <Sparkles className="h-4 w-4" />
            <span>Optimal Base + Burst Split</span>
          </div>
          <div className="text-xl font-extrabold text-[#1F1F1F] mt-1">
            {mixedPlan.reservedInstances} Reserved + {mixedPlan.maxOnDemandBurstInstances} Burst
          </div>
          <p className="text-[11px] text-[#69675F] mt-1">
            {mixedPlan.vmLabel} (₹{mixedPlan.reservedHourlyRate}/hr reserved, ₹{mixedPlan.onDemandHourlyRate}/hr on-demand)
          </p>
        </div>

        <div className="rounded-xl border border-[#E6DFAF] bg-white p-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#202020]">
            <CheckCircle2 className="h-4 w-4" />
            <span>Mixed Plan Monthly Total</span>
          </div>
          <div className="text-xl font-extrabold text-[#202020] mt-1">
            {formatInr(mixedPlan.totalMonthlyCost)}
          </div>
          <p className="text-[11px] text-[#69675F] mt-1">
            Compute {formatInr(mixedPlan.computeCost)} + Storage {formatInr(mixedPlan.storageCost)} + Transfer {formatInr(mixedPlan.transferCost)}
          </p>
        </div>

        <div className="rounded-xl border border-[#DC2626]/30 bg-[#FEE2E2]/45 p-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#DC2626]">
            <TrendingDown className="h-4 w-4" />
            <span>Savings vs Pure Plans</span>
          </div>
          <div className="text-base font-extrabold text-[#DC2626] mt-1">
            {formatInr(mixedPlan.savingsVsPureOnDemand)} vs On-Demand
          </div>
          <p className="text-[11px] text-[#1F1F1F] mt-1 font-medium">
            {formatInr(mixedPlan.savingsVsPureReserved)} saved vs pure Reserved ({mixedPlan.savingsPctVsReserved}%)
          </p>
        </div>
      </div>

      {/* Candidate Table */}
      <div className="overflow-x-auto rounded-xl border border-[#E6DFAF]">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#FFF4C2] text-[#202020] font-bold">
            <tr>
              <th className="px-3 py-2.5">Reserved Base</th>
              <th className="px-3 py-2.5">Max Burst VMs</th>
              <th className="px-3 py-2.5">Burst Hrs/Mo</th>
              <th className="px-3 py-2.5">Compute Cost</th>
              <th className="px-3 py-2.5 w-40">Relative Cost</th>
              <th className="px-3 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E6DFAF]/60 bg-white">
            {candidates.map((row) => {
              const isBest = row.reservedInstances === mixedPlan.reservedInstances;
              const widthPct = Math.round((row.computeCost / maxCompute) * 100);
              return (
                <tr key={row.reservedInstances} className={isBest ? 'bg-[#FEE2E2]/35' : ''}>
                  <td className="px-3 py-2 font-semibold">{row.reservedInstances} VM(s)</td>
                  <td className="px-3 py-2">{row.maxOnDemandBurstInstances} VM(s)</td>
                  <td className="px-3 py-2">{row.onDemandBurstHoursMonth.toLocaleString('en-IN')}</td>
                  <td className="px-3 py-2 font-bold text-[#1F1F1F]">{formatInr(row.computeCost)}</td>
                  <td className="px-3 py-2">
                    <div className="h-2.5 w-full rounded-full bg-[#FFF4C2] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${isBest ? 'bg-[#DC2626]' : 'bg-[#202020]'}`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    {isBest ? (
                      <span className="cw-badge-red">Cheapest Mix</span>
                    ) : (
                      <span className="text-[#69675F]">Alternative</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
