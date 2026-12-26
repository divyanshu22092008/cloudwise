import React from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts';
import { formatInr } from '../lib/format';

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;

  return (
    <div className="rounded-xl border border-[#E6DFAF] bg-white p-3 shadow-elevated text-xs text-[#1F1F1F]">
      <div className="font-bold text-[#202020] mb-1.5">
        {label === 'Start' ? 'Month 0 (Upfront)' : `Cumulative Cost at ${label}`}
      </div>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-semibold">{formatInr(entry.value)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function BreakEvenChart({ breakEven }) {
  const marker = breakEven.vsOnDemandIaaS;

  return (
    <div className="h-80 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={breakEven.series} margin={{ top: 12, right: 16, left: 10, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E9D5FF" />
          <XAxis
            dataKey="label"
            tick={{ fill: '#1F1F1F', fontSize: 10 }}
            interval={2}
            axisLine={{ stroke: '#E6DFAF' }}
          />
          <YAxis
            tick={{ fill: '#69675F', fontSize: 11 }}
            axisLine={{ stroke: '#E6DFAF' }}
            tickFormatter={(v) =>
              v >= 100000 ? `₹${(v / 100000).toFixed(1)}L` : `₹${Math.round(v / 1000)}k`
            }
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          {marker && marker.withinHorizon && (
            <ReferenceLine
              x={`M${marker.month}`}
              stroke="#DC2626"
              strokeDasharray="4 4"
              label={{
                value: `Break-even M${marker.month}`,
                position: 'top',
                fill: '#DC2626',
                fontSize: 11,
                fontWeight: 700,
              }}
            />
          )}
          <Line
            type="monotone"
            dataKey="onPremise"
            name="On-Premise (Upfront + Power)"
            stroke="#DC2626"
            strokeWidth={3}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="onDemandIaaS"
            name="On-Demand IaaS"
            stroke="#202020"
            strokeWidth={2.5}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="mixedPlan"
            name="Mixed Plan (Bonus)"
            stroke="#111827"
            strokeWidth={2}
            strokeDasharray="5 3"
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="paas"
            name="PaaS"
            stroke="#A78BFA"
            strokeWidth={2}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
