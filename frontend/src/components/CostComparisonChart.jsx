import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { formatInr } from '../lib/format';

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  const total = payload.reduce((sum, entry) => sum + Number(entry.value || 0), 0);

  return (
    <div className="rounded-xl border border-[#E6DFAF] bg-white p-3 shadow-elevated text-xs text-[#1F1F1F]">
      <div className="font-bold text-[#202020] mb-1.5">{label}</div>
      <div className="space-y-1">
        {payload.map((item) => (
          <div key={item.dataKey} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-2.5 rounded-sm"
                style={{ backgroundColor: item.color }}
              />
              {item.name}
            </span>
            <span className="font-semibold">{formatInr(item.value)}</span>
          </div>
        ))}
        <div className="border-t border-[#E6DFAF] pt-1 mt-1 flex items-center justify-between font-bold text-[#DC2626]">
          <span>Total / month</span>
          <span>{formatInr(total)}</span>
        </div>
      </div>
    </div>
  );
}

export default function CostComparisonChart({ costComparison }) {
  const data = costComparison.map((item) => ({
    name: item.shortName,
    Compute: item.computeCost,
    Storage: item.storageCost,
    Transfer: item.transferCost,
  }));

  return (
    <div className="h-80 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: 8, bottom: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E8E1BD" />
          <XAxis
            dataKey="name"
            tick={{ fill: '#1F1F1F', fontSize: 11, fontWeight: 600 }}
            axisLine={{ stroke: '#E6DFAF' }}
            interval={0}
            angle={-12}
            textAnchor="end"
            height={48}
          />
          <YAxis
            tick={{ fill: '#69675F', fontSize: 11 }}
            axisLine={{ stroke: '#E6DFAF' }}
            tickFormatter={(v) => `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: 12, color: '#1F1F1F' }} />
          <Bar dataKey="Compute" stackId="cost" fill="#202020" radius={[0, 0, 0, 0]} />
          <Bar dataKey="Storage" stackId="cost" fill="#E8C86A" radius={[0, 0, 0, 0]} />
          <Bar dataKey="Transfer" stackId="cost" fill="#DC2626" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
