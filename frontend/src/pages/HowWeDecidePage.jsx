import React, { useEffect, useState } from 'react';
import { BookOpen, Sliders, IndianRupee, Layers, Globe2, Code2 } from 'lucide-react';
import { api } from '../lib/api';
import { formatInr } from '../lib/format';
import LoadingState from '../components/LoadingState';
import ErrorBanner from '../components/ErrorBanner';

export default function HowWeDecidePage() {
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await api.getConfig();
        setConfig(res);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return <LoadingState message="Loading system rules and ABES Cloud rate card..." />;
  }

  if (error || !config) {
    return <ErrorBanner message={error || 'Unable to load configuration.'} />;
  }

  const { systemParameters, rateCard, rules } = config;

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#202020] flex items-center gap-2.5">
          <BookOpen className="h-7 w-7" />
          <span>How We Decide</span>
        </h1>
        <p className="text-sm text-[#69675F] mt-1">
          Every formula, system parameter, fictional ABES Cloud price, and recommendation rule is loaded directly from a single config file (<code className="font-semibold text-[#DC2626]">backend/src/config/cloudParams.js</code>).
        </p>
      </div>

      {/* System Parameters */}
      <section className="cw-card overflow-hidden">
        <div className="bg-[#202020] px-5 py-3.5 text-white flex items-center gap-2 font-bold text-sm">
          <Sliders className="h-4 w-4" />
          <span>System Parameters (Single Source of Truth)</span>
        </div>
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-[#E6DFAF] bg-[#FFF4C2]/55 p-4">
              <div className="text-xs font-semibold text-[#69675F]">Target Utilisation</div>
              <div className="text-2xl font-extrabold text-[#202020] mt-1">
                {Math.round(systemParameters.targetUtilisation * 100)}%
              </div>
              <div className="text-[11px] text-[#69675F]">Per instance effective threshold</div>
            </div>
            <div className="rounded-xl border border-[#E6DFAF] bg-[#FFF4C2]/55 p-4">
              <div className="text-xs font-semibold text-[#69675F]">Minimum Instances</div>
              <div className="text-2xl font-extrabold text-[#202020] mt-1">
                {systemParameters.minInstances}
              </div>
              <div className="text-[11px] text-[#69675F]">At every hour of the day</div>
            </div>
            <div className="rounded-xl border border-[#DC2626]/30 bg-[#FEE2E2]/45 p-4">
              <div className="text-xs font-semibold text-[#DC2626]">Scale-Up Delay</div>
              <div className="text-2xl font-extrabold text-[#DC2626] mt-1">
                {systemParameters.scaleUpDelayHours} hour
              </div>
              <div className="text-[11px] text-[#1F1F1F]">New instances serve from next hour</div>
            </div>
          </div>

          <div className="rounded-xl bg-[#FFFDF4] border border-[#E6DFAF] p-4 flex items-start gap-3">
            <Code2 className="h-5 w-5 text-[#202020] shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-[#1F1F1F]">
              <div className="font-bold text-[#202020]">Core Sizing Formula</div>
              <code className="block mt-1 font-mono text-xs bg-white border border-[#E6DFAF] rounded-lg px-3 py-2 text-[#1F1F1F]">
                instancesNeeded(h) = max({systemParameters.minInstances}, ceil(reqPerSec(h) / (instanceCapacity * {systemParameters.targetUtilisation})))
              </code>
            </div>
          </div>
        </div>
      </section>

      {/* ABES Cloud Rate Card */}
      <section className="cw-card overflow-hidden">
        <div className="bg-[#202020] px-5 py-3.5 text-white flex items-center gap-2 font-bold text-sm">
          <IndianRupee className="h-4 w-4" />
          <span>ABES Cloud Rate Card (Fictional Simulated Pricing)</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-[#FFF4C2] text-[#202020]">
              <tr>
                <th className="px-4 py-3 font-bold">Option</th>
                <th className="px-4 py-3 font-bold">Price</th>
                <th className="px-4 py-3 font-bold">Capacity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6DFAF]/70 bg-white">
              {Object.values(rateCard.iaasVms).map((vm) => (
                <tr key={vm.id}>
                  <td className="px-4 py-2.5 font-semibold">
                    {vm.label} <span className="text-[#69675F] font-normal">({vm.specs})</span>
                  </td>
                  <td className="px-4 py-2.5">{formatInr(vm.hourlyRate)} per hour</td>
                  <td className="px-4 py-2.5">{vm.capacityRps} req/s</td>
                </tr>
              ))}
              <tr>
                <td className="px-4 py-2.5 font-semibold">Reserved IaaS (any size)</td>
                <td className="px-4 py-2.5">
                  {Math.round(rateCard.reservedIaaS.discountRate * 100)}% off, charged for all {rateCard.reservedIaaS.billingHours} hours/month
                </td>
                <td className="px-4 py-2.5">Same as on-demand</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-semibold">{rateCard.paas.label}</td>
                <td className="px-4 py-2.5">{formatInr(rateCard.paas.hourlyRate)} per hour (scales 1 instance at a time)</td>
                <td className="px-4 py-2.5">{rateCard.paas.capacityRps} req/s</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-semibold">{rateCard.saas.label}</td>
                <td className="px-4 py-2.5">{formatInr(rateCard.saas.monthlyPerUser)} per user per month</td>
                <td className="px-4 py-2.5">Unlimited</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-semibold">{rateCard.onPremise.label} (= VM Large)</td>
                <td className="px-4 py-2.5">
                  {formatInr(rateCard.onPremise.upfrontPerServer)} one-time over {rateCard.onPremise.amortizationMonths} months + {formatInr(rateCard.onPremise.monthlyPowerAndUpkeepPerServer)}/mo power and upkeep
                </td>
                <td className="px-4 py-2.5">{rateCard.onPremise.capacityRps} req/s</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-semibold">Storage</td>
                <td className="px-4 py-2.5">{formatInr(rateCard.storage.monthlyPerGb)} per GB-month</td>
                <td className="px-4 py-2.5">-</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-semibold">Data Transfer Out</td>
                <td className="px-4 py-2.5">{formatInr(rateCard.dataTransferOut.perGb)} per GB</td>
                <td className="px-4 py-2.5">-</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Service Model Rules */}
      <section className="cw-card overflow-hidden">
        <div className="bg-[#202020] px-5 py-3.5 text-white flex items-center gap-2 font-bold text-sm">
          <Layers className="h-4 w-4" />
          <span>Service Model Decision Rules (Evaluated Top to Bottom)</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-[#FFF4C2] text-[#202020]">
              <tr>
                <th className="px-4 py-3 font-bold w-20">Rule</th>
                <th className="px-4 py-3 font-bold">Condition</th>
                <th className="px-4 py-3 font-bold w-28">Outcome</th>
                <th className="px-4 py-3 font-bold">Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6DFAF]/70 bg-white">
              {rules.serviceRules.map((rule) => (
                <tr key={rule.id}>
                  <td className="px-4 py-2.5">
                    <span className="cw-badge-neutral">{rule.id}</span>
                  </td>
                  <td className="px-4 py-2.5 font-medium">{rule.condition}</td>
                  <td className="px-4 py-2.5 font-extrabold text-[#202020]">{rule.outcome}</td>
                  <td className="px-4 py-2.5 text-[#69675F]">{rule.rationale}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Deployment Model Rules */}
      <section className="cw-card overflow-hidden">
        <div className="bg-[#DC2626] px-5 py-3.5 text-white flex items-center gap-2 font-bold text-sm">
          <Globe2 className="h-4 w-4" />
          <span>Deployment Model Decision Rules (Evaluated Top to Bottom)</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-[#FEE2E2] text-[#DC2626]">
              <tr>
                <th className="px-4 py-3 font-bold w-20">Rule</th>
                <th className="px-4 py-3 font-bold">Condition</th>
                <th className="px-4 py-3 font-bold w-28">Outcome</th>
                <th className="px-4 py-3 font-bold">Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DC2626]/15 bg-white">
              {rules.deploymentRules.map((rule) => (
                <tr key={rule.id}>
                  <td className="px-4 py-2.5">
                    <span className="cw-badge-red">{rule.id}</span>
                  </td>
                  <td className="px-4 py-2.5 font-medium">{rule.condition}</td>
                  <td className="px-4 py-2.5 font-extrabold text-[#DC2626]">{rule.outcome}</td>
                  <td className="px-4 py-2.5 text-[#69675F]">{rule.rationale}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
