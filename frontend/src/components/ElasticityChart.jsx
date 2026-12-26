import React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceDot,
} from 'recharts';

function CustomTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  return (
    <div className="rounded-xl border border-[#E6DFAF] bg-white p-3 shadow-elevated text-xs text-[#1F1F1F]">
      <div className="flex items-center justify-between gap-4 mb-1.5">
        <span className="font-bold text-[#202020]">Hour {row.label}</span>
        {row.isBreach && (
          <span className="rounded-full bg-[#FEE2E2] px-2 py-0.5 text-[10px] font-bold text-[#DC2626]">
            SLA Breach
          </span>
        )}
      </div>
      <div className="space-y-1">
        <div className="flex justify-between gap-4">
          <span>Traffic</span>
          <span className="font-semibold">{row.rps} req/s</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[#202020]">Needed Instances</span>
          <span className="font-bold text-[#202020]">{row.neededInstances}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[#DC2626]">Active (1h delay)</span>
          <span className="font-bold text-[#DC2626]">{row.activeInstances}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[#69675F]">Fixed Peak</span>
          <span className="font-semibold">{row.fixedPeakInstances}</span>
        </div>
      </div>
    </div>
  );
}

export default function ElasticityChart({ simulation }) {
  const data = simulation.hourly;
  const breachPoints = data.filter((p) => p.isBreach);

  return (
    <div className="h-80 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 12, right: 16, left: 4, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E8E1BD" />
          <XAxis
            dataKey="label"
            tick={{ fill: '#1F1F1F', fontSize: 10 }}
            interval={2}
            axisLine={{ stroke: '#E6DFAF' }}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: '#69675F', fontSize: 11 }}
            axisLine={{ stroke: '#E6DFAF' }}
            label={{
              value: 'Instances',
              angle: -90,
              position: 'insideLeft',
              fill: '#202020',
              fontSize: 11,
            }}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Area
            type="stepAfter"
            dataKey="fixedPeakInstances"
            name="Fixed Peak Provisioning"
            fill="#FFF4C2"
            stroke="#A78BFA"
            strokeWidth={2}
            strokeDasharray="6 4"
          />
          <Line
            type="stepAfter"
            dataKey="neededInstances"
            name="Instances Needed"
            stroke="#202020"
            strokeWidth={2.5}
            dot={false}
          />
          <Line
            type="stepAfter"
            dataKey="activeInstances"
            name="Active (1h Scale-Up Delay)"
            stroke="#DC2626"
            strokeWidth={2}
            dot={false}
          />
          {breachPoints.map((pt) => (
            <ReferenceDot
              key={pt.hour}
              x={pt.label}
              y={pt.activeInstances}
              r={5}
              fill="#DC2626"
              stroke="#FFFDF4"
              strokeWidth={1.5}
            />
          ))}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
