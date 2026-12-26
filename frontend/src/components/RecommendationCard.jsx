import React from 'react';
import { Link } from 'react-router-dom';
import { Layers, Globe2, ArrowRight, CheckCircle2 } from 'lucide-react';
import { formatInr } from '../lib/format';

export default function RecommendationCard({ recommendation, lowestCostOption }) {
  return (
    <div className="cw-card overflow-hidden animate-fade-up">
      <div className="bg-[#202020] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-[#FFF4C2]">
            CloudWise Recommendation
          </div>
          <h3 className="text-xl font-extrabold text-white mt-0.5">
            {recommendation.serviceModel} on {recommendation.deploymentModel} Cloud
          </h3>
        </div>
        <Link
          to="/how-we-decide"
          className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/25 transition-colors self-start sm:self-auto"
        >
          <span>See all decision rules</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      <div className="h-[3px] bg-[#DC2626]" />

      <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-[#E6DFAF] bg-[#FFF4C2]/50 p-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#202020]">
              <Layers className="h-4 w-4" />
              <span>Service Model</span>
            </div>
            <span className="cw-badge-neutral">Rule {recommendation.serviceRuleId}</span>
          </div>
          <div className="text-2xl font-extrabold text-[#1F1F1F]">
            {recommendation.serviceModel}
          </div>
          <p className="text-xs text-[#1F1F1F]/85 mt-2 leading-relaxed">
            {recommendation.serviceReason}
          </p>
          {recommendation.serviceRuleCondition && (
            <p className="text-[11px] text-[#69675F] mt-2 border-t border-[#E6DFAF] pt-2">
              <strong>Rule condition:</strong> {recommendation.serviceRuleCondition}
            </p>
          )}
        </div>

        <div className="rounded-xl border border-[#E6DFAF] bg-[#FFFDF4] p-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#202020]">
              <Globe2 className="h-4 w-4" />
              <span>Deployment Model</span>
            </div>
            <span className="cw-badge-red">Rule {recommendation.deploymentRuleId}</span>
          </div>
          <div className="text-2xl font-extrabold text-[#1F1F1F]">
            {recommendation.deploymentModel}
          </div>
          <p className="text-xs text-[#1F1F1F]/85 mt-2 leading-relaxed">
            {recommendation.deploymentReason}
          </p>
          {recommendation.deploymentRuleCondition && (
            <p className="text-[11px] text-[#69675F] mt-2 border-t border-[#E6DFAF] pt-2">
              <strong>Rule condition:</strong> {recommendation.deploymentRuleCondition}
            </p>
          )}
        </div>
      </div>

      {lowestCostOption && (
        <div className="border-t border-[#E6DFAF] bg-[#FFF4C2]/35 px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-[#1F1F1F] font-medium">
            <CheckCircle2 className="h-4 w-4 text-[#202020] shrink-0" />
            <span>
              Lowest simulated monthly total:{' '}
              <strong className="text-[#202020]">{lowestCostOption.name}</strong>
            </span>
          </div>
          <span className="text-sm font-extrabold text-[#DC2626]">
            {formatInr(lowestCostOption.totalMonthlyCost)} / month
          </span>
        </div>
      )}
    </div>
  );
}
