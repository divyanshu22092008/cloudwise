import React, { useState } from 'react';
import { Activity, SlidersHorizontal, Table2, TrendingUp } from 'lucide-react';
import { formatHour } from '../lib/format';

export default function TrafficCurveEditor({
  trafficCurve,
  onChange,
  templates = [],
  activeTemplate,
  onApplyTemplate,
  error,
}) {
  const [viewMode, setViewMode] = useState('visual');
  const peak = Math.max(...trafficCurve, 1);
  const avg = Math.round(trafficCurve.reduce((a, b) => a + Number(b || 0), 0) / 24);

  function updateHour(index, value) {
    const parsed = value === '' ? 0 : Math.max(0, Math.min(100000, Number(value)));
    if (Number.isNaN(parsed)) return;
    const next = [...trafficCurve];
    next[index] = parsed;
    onChange(next);
  }

  function applyScale(factor) {
    const next = trafficCurve.map((v) => Math.max(0, Math.round(Number(v) * factor)));
    onChange(next);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <label className="cw-label flex items-center gap-2 mb-0.5">
            <Activity className="h-4 w-4 text-[#202020]" />
            <span>24-Hour Traffic Curve (requests/sec)</span>
          </label>
          <p className="text-xs text-[#69675F]">
            Pick a starter template or adjust individual hourly traffic values (00:00 to 23:00).
          </p>
        </div>

        <div className="flex items-center gap-1.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('visual')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              viewMode === 'visual'
                ? 'bg-[#202020] text-white'
                : 'bg-[#202020] text-white hover:bg-[#111827]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Bars</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              viewMode === 'grid'
                ? 'bg-[#202020] text-white'
                : 'bg-[#202020] text-white hover:bg-[#111827]'
            }`}
          >
            <Table2 className="h-3.5 w-3.5" />
            <span>Numbers</span>
          </button>
        </div>
      </div>

      {/* Template Quick Selector */}
      {templates.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {templates.map((tpl) => {
            const isSelected = activeTemplate === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onApplyTemplate(tpl)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold border transition-all duration-150 ${
                  isSelected
                    ? 'border-[#991B1B] bg-[#991B1B] text-white shadow-sm'
                    : 'border-[#111827] bg-[#202020] text-white hover:border-[#202020] hover:bg-[#111827]'
                }`}
              >
                {tpl.name}
              </button>
            );
          })}
        </div>
      )}

      {/* Quick Stats + Scale Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FFF4C2]/60 border border-[#E6DFAF] px-3.5 py-2 text-xs">
        <div className="flex items-center gap-4 font-semibold text-[#1F1F1F]">
          <span className="flex items-center gap-1">
            <TrendingUp className="h-3.5 w-3.5 text-[#DC2626]" />
            Peak: <span className="text-[#DC2626]">{peak} req/s</span>
          </span>
          <span>
            Average: <span className="text-[#202020]">{avg} req/s</span>
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => applyScale(0.75)}
            className="rounded-lg border border-[#111827] bg-[#202020] px-2 py-1 text-[11px] font-semibold text-white hover:bg-[#111827]"
          >
            -25%
          </button>
          <button
            type="button"
            onClick={() => applyScale(1.25)}
            className="rounded-lg border border-[#111827] bg-[#202020] px-2 py-1 text-[11px] font-semibold text-white hover:bg-[#111827]"
          >
            +25%
          </button>
          <button
            type="button"
            onClick={() => applyScale(2)}
            className="rounded-lg border border-[#991B1B] bg-[#991B1B] px-2 py-1 text-[11px] font-semibold text-white hover:bg-[#7F1D1D]"
          >
            2x Spike
          </button>
        </div>
      </div>

      {/* Interactive Bars View */}
      {viewMode === 'visual' ? (
        <div className="rounded-2xl border border-[#E6DFAF] bg-[#FFFDF4] p-3 sm:p-4">
          <div className="grid grid-cols-12 sm:grid-cols-24 gap-1 items-end h-36 pt-2">
            {trafficCurve.map((val, h) => {
              const pct = Math.max(4, Math.round((Number(val || 0) / peak) * 100));
              const isPeak = Number(val) === peak && peak > 0;
              return (
                <div
                  key={h}
                  className="flex flex-col items-center justify-end h-full group relative"
                  title={`${formatHour(h)}: ${val} req/s`}
                >
                  <div
                    className={`w-full rounded-t-md transition-all duration-200 ${
                      isPeak ? 'bg-[#DC2626]' : 'bg-[#202020] group-hover:bg-[#111827]'
                    }`}
                    style={{ height: `${pct}%` }}
                  />
                  <span className="mt-1 text-[9px] font-medium text-[#69675F] select-none hidden sm:block">
                    {h % 3 === 0 ? String(h).padStart(2, '0') : ''}
                  </span>
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-[11px] text-[#69675F]">
            Red bar marks the peak traffic hour. Switch to <span className="font-semibold text-[#202020]">Numbers</span> to edit exact hourly values.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 rounded-2xl border border-[#E6DFAF] bg-[#FFFDF4] p-3">
          {trafficCurve.map((val, h) => (
            <div key={h} className="space-y-1">
              <label
                htmlFor={`hour-${h}`}
                className={`block text-[11px] font-semibold ${
                  Number(val) === peak && peak > 0 ? 'text-[#DC2626]' : 'text-[#69675F]'
                }`}
              >
                {formatHour(h)}
              </label>
              <input
                id={`hour-${h}`}
                type="number"
                min="0"
                max="100000"
                step="1"
                value={val}
                onChange={(e) => updateHour(h, e.target.value)}
                className="w-full rounded-lg border border-[#E6DFAF] bg-white px-2 py-1.5 text-xs font-medium text-[#1F1F1F] focus:border-[#202020] focus:outline-none focus:ring-2 focus:ring-[#202020]/20"
              />
            </div>
          ))}
        </div>
      )}

      {error && <p className="text-xs font-semibold text-[#DC2626]">{error}</p>}
    </div>
  );
}
