import React, { useState } from 'react';
import {
  IndianRupee,
  Activity,
  TrendingUp,
  Layers,
  AlertTriangle,
  CheckCircle2,
  FileDown,
  Save,
  Copy,
  Check,
  ShieldAlert,
} from 'lucide-react';
import RecommendationCard from './RecommendationCard';
import CostComparisonChart from './CostComparisonChart';
import ElasticityChart from './ElasticityChart';
import BreakEvenChart from './BreakEvenChart';
import MixedPlanCard from './MixedPlanCard';
import { formatInr } from '../lib/format';
import { exportScenarioPdf } from '../lib/pdfExport';

const TABS = [
  { id: 'costs', label: 'Cost Comparison', icon: IndianRupee },
  { id: 'elasticity', label: 'Elasticity Simulator', icon: Activity },
  { id: 'mixed', label: 'Mixed Plan', icon: Layers },
  { id: 'breakeven', label: 'Break-Even Chart', icon: TrendingUp },
];

export default function ResultsDashboard({
  estimate,
  scenarioMeta = null,
  onSaveScenario = null,
  isSaving = false,
  savedUrl = null,
}) {
  const [activeTab, setActiveTab] = useState('costs');
  const [elasticityOption, setElasticityOption] = useState(
    estimate?.workload?.vmSize || 'medium'
  );
  const [copied, setCopied] = useState(false);

  if (!estimate) return null;

  const currentSim =
    estimate.elasticity?.byOption?.[elasticityOption] || estimate.elasticity.selected;
  const beOnDemand = estimate.breakEven.vsOnDemandIaaS;
  const beReserved = estimate.breakEven.vsReservedIaaS;
  const beMixed = estimate.breakEven.vsMixedPlan;

  function handleCopyLink() {
    const fullUrl = savedUrl
      ? `${window.location.origin}${savedUrl}`
      : window.location.href;
    navigator.clipboard?.writeText(fullUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 cw-card p-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-[#69675F]">
            Analysis Results
          </div>
          <h2 className="text-lg font-extrabold text-[#202020]">
            {scenarioMeta?.name || estimate.workload.name}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={() => exportScenarioPdf(estimate, scenarioMeta)}
            className="cw-btn-secondary"
          >
            <FileDown className="h-4 w-4" />
            <span>Export PDF</span>
          </button>

          {onSaveScenario && (
            <button
              type="button"
              onClick={onSaveScenario}
              disabled={isSaving}
              className="cw-btn-primary"
            >
              <Save className="h-4 w-4" />
              <span>{isSaving ? 'Saving...' : 'Save Scenario'}</span>
            </button>
          )}

          {(savedUrl || scenarioMeta?.id) && (
            <button
              type="button"
              onClick={handleCopyLink}
              className="cw-btn-primary"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              <span>{copied ? 'Link Copied' : 'Copy Share Link'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Recommendation Card */}
      <RecommendationCard
        recommendation={estimate.recommendation}
        lowestCostOption={estimate.lowestCostOption}
      />

      {/* Quick KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="cw-card p-4">
          <div className="text-xs font-semibold text-[#69675F]">Lowest Monthly Cost</div>
          <div className="text-xl font-extrabold text-[#202020] mt-1">
            {formatInr(estimate.lowestCostOption.totalMonthlyCost)}
          </div>
          <div className="text-[11px] text-[#1F1F1F] mt-0.5 truncate">
            {estimate.lowestCostOption.name}
          </div>
        </div>

        <div className="cw-card p-4">
          <div className="text-xs font-semibold text-[#69675F]">Over-Provisioning Waste</div>
          <div className="text-xl font-extrabold text-[#202020] mt-1">
            {currentSim.overProvisioningWastePct}%
          </div>
          <div className="text-[11px] text-[#69675F] mt-0.5">
            Avoided by elastic scaling
          </div>
        </div>

        <div className="cw-card p-4">
          <div className="text-xs font-semibold text-[#69675F]">Money Saved by Scaling</div>
          <div className="text-xl font-extrabold text-[#202020] mt-1">
            {formatInr(currentSim.moneySavedByScalingMonthly)}
          </div>
          <div className="text-[11px] text-[#69675F] mt-0.5">
            Per month vs fixed peak
          </div>
        </div>

        <div
          className={`cw-card p-4 ${
            currentSim.slaBreachCount > 0 ? 'border-[#DC2626]/50 bg-[#FEE2E2]/35' : ''
          }`}
        >
          <div className="text-xs font-semibold text-[#69675F]">SLA Breach Hours</div>
          <div
            className={`text-xl font-extrabold mt-1 ${
              currentSim.slaBreachCount > 0 ? 'text-[#DC2626]' : 'text-[#202020]'
            }`}
          >
            {currentSim.slaBreachCount} / 24 hrs
          </div>
          <div className="text-[11px] text-[#69675F] mt-0.5">
            Due to 1-hour scale-up delay
          </div>
        </div>
      </div>

      {/* Interactive Tabs */}
      <div className="cw-card overflow-hidden">
        <div className="flex flex-wrap border-b border-[#E6DFAF] bg-[#FFF4C2]/45 p-2 gap-1.5 no-print">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all duration-150 ${
                  active
                    ? 'bg-[#202020] text-white shadow-sm ring-1 ring-[#DC2626]/60'
                    : 'bg-[#202020]/90 text-white hover:bg-[#111827]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <div className="p-5 sm:p-6">
          {/* Tab 1: Monthly Cost Comparison */}
          {activeTab === 'costs' && (
            <div className="space-y-6 animate-fade-up">
              <div>
                <h3 className="text-base font-bold text-[#202020]">
                  30-Day Monthly Cost Breakdown (Simulated)
                </h3>
                <p className="text-xs text-[#69675F] mt-0.5">
                  Compute, storage (₹2/GB-month), and outbound transfer (₹5/GB) shown separately for every option.
                </p>
              </div>

              <CostComparisonChart costComparison={estimate.costComparison} />

              <div className="overflow-x-auto rounded-xl border border-[#E6DFAF]">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[#202020] text-white">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Cloud Option</th>
                      <th className="px-4 py-3 font-semibold">Compute / Sub</th>
                      <th className="px-4 py-3 font-semibold">Storage</th>
                      <th className="px-4 py-3 font-semibold">Transfer Out</th>
                      <th className="px-4 py-3 font-semibold">Monthly Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6DFAF]/70 bg-white">
                    {estimate.costComparison.map((row) => {
                      const isLowest = row.id === estimate.lowestCostOption.id;
                      return (
                        <tr key={row.id} className={isLowest ? 'bg-[#FEE2E2]/35' : 'hover:bg-[#FFF4C2]/30'}>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-[#1F1F1F]">{row.name}</span>
                              {isLowest && <span className="cw-badge-red">Lowest</span>}
                            </div>
                            <div className="text-[11px] text-[#69675F] mt-0.5">{row.specs}</div>
                          </td>
                          <td className="px-4 py-3 font-medium">{formatInr(row.computeCost)}</td>
                          <td className="px-4 py-3 font-medium">{formatInr(row.storageCost)}</td>
                          <td className="px-4 py-3 font-medium">{formatInr(row.transferCost)}</td>
                          <td className={`px-4 py-3 font-extrabold ${isLowest ? 'text-[#DC2626]' : 'text-[#202020]'}`}>
                            {formatInr(row.totalMonthlyCost)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* VM Size Mini Comparison */}
              <div className="rounded-xl border border-[#E6DFAF] bg-[#FFFDF4] p-4">
                <h4 className="text-sm font-bold text-[#202020] mb-2">
                  Quick IaaS VM Size Comparison (Same Traffic Curve)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {estimate.vmSizeSummary.map((vm) => (
                    <div
                      key={vm.vmSize}
                      className={`rounded-xl border p-3 ${
                        vm.vmSize === estimate.workload.vmSize
                          ? 'border-[#DC2626] bg-[#FEE2E2]/30'
                          : 'border-[#E6DFAF] bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#1F1F1F]">{vm.label}</span>
                        {vm.vmSize === estimate.workload.vmSize && (
                          <span className="text-[10px] font-bold text-[#DC2626]">Selected</span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#69675F] mt-0.5">{vm.specs}</div>
                      <div className="text-sm font-extrabold text-[#202020] mt-2">
                        {formatInr(vm.onDemandMonthlyCost)} / mo
                      </div>
                      <div className="text-[11px] text-[#69675F]">
                        Mixed: {formatInr(vm.mixedPlanMonthlyCost)} | {vm.slaBreachCount} breach hr(s)
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Elasticity Simulator */}
          {activeTab === 'elasticity' && (
            <div className="space-y-5 animate-fade-up">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-[#202020]">
                    24-Hour Elasticity and Scale-Up Delay Simulator
                  </h3>
                  <p className="text-xs text-[#69675F] mt-0.5">
                    Compares hourly elastic demand against fixed peak provisioning and shows every SLA breach caused by the 1-hour boot delay.
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'small', label: 'VM Small' },
                    { id: 'medium', label: 'VM Medium' },
                    { id: 'large', label: 'VM Large' },
                    { id: 'paas', label: 'PaaS' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setElasticityOption(opt.id)}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold border transition-colors ${
                        elasticityOption === opt.id
                          ? 'border-[#DC2626] bg-[#FEE2E2] text-[#DC2626]'
                        : 'border-[#111827] bg-[#202020] text-white hover:border-[#202020] hover:bg-[#111827]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <ElasticityChart simulation={currentSim} />

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="rounded-xl bg-[#FFF4C2]/60 border border-[#E6DFAF] p-3">
                  <div className="text-[#69675F] font-medium">Fixed Peak Cost / Mo</div>
                  <div className="text-base font-extrabold text-[#1F1F1F] mt-0.5">
                    {formatInr(currentSim.monthlyFixedComputeCost)}
                  </div>
                </div>
                <div className="rounded-xl bg-[#FFF4C2]/60 border border-[#E6DFAF] p-3">
                  <div className="text-[#69675F] font-medium">Elastic Cost / Mo</div>
                  <div className="text-base font-extrabold text-[#202020] mt-0.5">
                    {formatInr(currentSim.monthlyElasticComputeCost)}
                  </div>
                </div>
                <div className="rounded-xl bg-[#FFFDF4] border border-[#E6DFAF] p-3">
                  <div className="text-[#69675F] font-medium">Waste Avoided</div>
                  <div className="text-base font-extrabold text-[#202020] mt-0.5">
                    {currentSim.overProvisioningWastePct}%
                  </div>
                </div>
                <div className="rounded-xl bg-[#FEE2E2]/55 border border-[#DC2626]/30 p-3">
                  <div className="text-[#DC2626] font-medium">Wasted Inst-Hrs / Day</div>
                  <div className="text-base font-extrabold text-[#DC2626] mt-0.5">
                    {currentSim.wastedInstanceHoursDay} hrs
                  </div>
                </div>
              </div>

              {/* SLA Breach Hours List */}
              {currentSim.slaBreaches.length > 0 ? (
                <div className="rounded-xl border border-[#DC2626]/40 bg-[#FEE2E2]/35 overflow-hidden">
                  <div className="flex items-center gap-2 bg-[#DC2626] px-4 py-2.5 text-white text-xs font-bold">
                    <ShieldAlert className="h-4 w-4" />
                    <span>
                      {currentSim.slaBreaches.length} SLA Breach Hour(s) Detected ({currentSim.optionLabel})
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#FEE2E2] text-[#DC2626] font-bold">
                        <tr>
                          <th className="px-3 py-2">Hour</th>
                          <th className="px-3 py-2">Traffic</th>
                          <th className="px-3 py-2">Active / Needed</th>
                          <th className="px-3 py-2">Shortfall</th>
                          <th className="px-3 py-2">Explanation</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#DC2626]/15 bg-white">
                        {currentSim.slaBreaches.map((b) => (
                          <tr key={b.hour}>
                            <td className="px-3 py-2 font-bold text-[#DC2626] whitespace-nowrap">{b.label}</td>
                            <td className="px-3 py-2 whitespace-nowrap">{b.rps} req/s</td>
                            <td className="px-3 py-2 whitespace-nowrap font-semibold">
                              {b.activeInstances} / {b.neededInstances}
                            </td>
                            <td className="px-3 py-2 whitespace-nowrap text-[#DC2626] font-semibold">
                              -{b.deficitInstances} inst ({b.targetDemandGapRps} req/s)
                            </td>
                            <td className="px-3 py-2 text-[#1F1F1F]">{b.reason}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2.5 rounded-xl border border-[#E6DFAF] bg-[#FFF4C2]/60 p-4 text-sm font-medium text-[#202020]">
                  <CheckCircle2 className="h-5 w-5 shrink-0" />
                  <span>
                    Zero SLA breach hours for {currentSim.optionLabel}. Active capacity stays at or above the 70% target every hour.
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Bonus Mixed Plan */}
          {activeTab === 'mixed' && (
            <div className="space-y-4 animate-fade-up">
              <div>
                <h3 className="text-base font-bold text-[#202020]">
                  Optimal Mixed Plan (Reserved Base + On-Demand Peaks)
                </h3>
                <p className="text-xs text-[#69675F] mt-0.5">
                  Automatically tests every integer split of reserved instances (40% off, 720 hrs/mo) and on-demand instances for burst peaks to find the lowest total compute cost.
                </p>
              </div>
              <MixedPlanCard mixedPlan={estimate.mixedPlan} />
            </div>
          )}

          {/* Tab 4: Bonus Break-Even Chart */}
          {activeTab === 'breakeven' && (
            <div className="space-y-5 animate-fade-up">
              <div>
                <h3 className="text-base font-bold text-[#202020]">
                  On-Premise vs Cloud Break-Even Timeline ({estimate.breakEven.horizonMonths} Months)
                </h3>
                <p className="text-xs text-[#69675F] mt-0.5">
                  On-premise starts with {formatInr(estimate.breakEven.onPremUpfront)} upfront hardware cost plus {formatInr(estimate.breakEven.onPremRecurringMonthly)}/month recurring power, upkeep, and outbound transfer.
                </p>
              </div>

              <BreakEvenChart breakEven={estimate.breakEven} />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                {[
                  { label: 'vs On-Demand IaaS', data: beOnDemand },
                  { label: 'vs Reserved IaaS', data: beReserved },
                  { label: 'vs Mixed Plan', data: beMixed },
                ].map(({ label, data }) => (
                  <div
                    key={label}
                    className={`rounded-xl border p-4 ${
                      data && data.withinHorizon
                        ? 'border-[#DC2626]/40 bg-[#FEE2E2]/40'
                        : 'border-[#E6DFAF] bg-[#FFF4C2]/45'
                    }`}
                  >
                    <div className="font-semibold text-[#69675F]">Break-Even {label}</div>
                    <div className="text-lg font-extrabold text-[#1F1F1F] mt-1">
                      {!data ? (
                        'Never breaks even'
                      ) : data.withinHorizon ? (
                        <span className="text-[#DC2626]">Month {data.month}</span>
                      ) : (
                        `Month ${data.month}+`
                      )}
                    </div>
                    <div className="text-[11px] text-[#69675F] mt-0.5">
                      {!data
                        ? 'Monthly cloud cost stays lower than ongoing power and upkeep.'
                        : `Exact intersection: ${data.exactMonth} months`}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-start gap-2 rounded-xl border border-[#E6DFAF] bg-[#FFFDF4] p-3 text-xs text-[#69675F]">
                <AlertTriangle className="h-4 w-4 text-[#DC2626] shrink-0 mt-0.5" />
                <span>
                  Note: On-premise servers require upfront capital and physical campus space, and cannot scale elastically during sudden bursts without purchasing additional hardware.
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
