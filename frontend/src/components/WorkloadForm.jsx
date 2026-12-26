import React, { useState } from 'react';
import {
  Users,
  HardDrive,
  ArrowUpRight,
  Cpu,
  ShieldAlert,
  Building2,
  Server,
  Calculator,
  Sparkles,
  Loader2,
} from 'lucide-react';
import TrafficCurveEditor from './TrafficCurveEditor';

const VM_OPTIONS = [
  { id: 'small', label: 'Small', meta: '2 vCPU, 4 GB, 100 req/s, ₹4/hr' },
  { id: 'medium', label: 'Medium', meta: '4 vCPU, 8 GB, 200 req/s, ₹8/hr' },
  { id: 'large', label: 'Large', meta: '8 vCPU, 16 GB, 400 req/s, ₹16/hr' },
];

export default function WorkloadForm({
  workload,
  onChange,
  onSubmit,
  onApplyTemplate,
  onAiParse,
  templates = [],
  fieldErrors = {},
  isSubmitting = false,
  isParsingAi = false,
  aiNote = null,
}) {
  const [aiPrompt, setAiPrompt] = useState('');

  function updateField(key, value) {
    onChange({ ...workload, [key]: value });
  }

  async function handleAiSubmit(e) {
    e.preventDefault();
    if (!aiPrompt.trim() || !onAiParse) return;
    await onAiParse(aiPrompt.trim());
  }

  return (
    <div className="space-y-5">
      {/* Optional AI Plain-English Helper */}
      <div className="cw-card p-4 sm:p-5 bg-gradient-to-br from-[#FFF4C2]/90 to-white">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="h-4 w-4 text-[#DC2626]" />
          <h2 className="text-sm font-bold text-[#202020]">
            Describe Your Workload in Plain English (Optional)
          </h2>
        </div>
        <p className="text-xs text-[#69675F] mb-3">
          Type a quick summary and CloudWise will auto-fill the form below. Example: "Food delivery app for 800 users, peak 500 req/s, 100 GB storage, 500 GB transfer."
        </p>
        <form onSubmit={handleAiSubmit} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder="Describe your app, users, peak traffic, storage, or campus constraints..."
            className="cw-input bg-white flex-1"
            aria-label="Plain-English workload description"
          />
          <button
            type="submit"
            disabled={isParsingAi || aiPrompt.trim().length < 5}
            className="cw-btn-secondary whitespace-nowrap"
          >
            {isParsingAi ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Filling Form...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 text-[#DC2626]" />
                <span>Auto-Fill</span>
              </>
            )}
          </button>
        </form>
        {aiNote && (
          <p className="mt-2.5 text-xs font-medium text-[#202020] bg-white/80 rounded-lg px-3 py-1.5 border border-[#E6DFAF]">
            {aiNote}
          </p>
        )}
      </div>

      {/* Main Workload Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
        className="cw-card p-5 sm:p-6 space-y-6"
        noValidate
      >
        <div className="border-b border-[#E6DFAF] pb-3">
          <h2 className="text-lg font-bold text-[#202020]">Workload Details</h2>
          <p className="text-xs text-[#69675F] mt-0.5">
            Enter your expected users, data volume, constraints, and 24-hour traffic curve.
          </p>
        </div>

        {/* Scenario Name */}
        <div>
          <label htmlFor="cw-name" className="cw-label">
            Workload Name
          </label>
          <input
            id="cw-name"
            type="text"
            value={workload.name}
            onChange={(e) => updateField('name', e.target.value)}
            placeholder="e.g., Campus Food Delivery App"
            className={`cw-input ${fieldErrors.name ? 'border-[#DC2626]' : ''}`}
          />
          {fieldErrors.name && (
            <p className="mt-1 text-xs font-semibold text-[#DC2626]">{fieldErrors.name}</p>
          )}
        </div>

        {/* Numeric Inputs Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="cw-users" className="cw-label flex items-center gap-1.5">
              <Users className="h-4 w-4 text-[#202020]" />
              <span>Total Users</span>
            </label>
            <input
              id="cw-users"
              type="number"
              min="1"
              max="1000000"
              value={workload.users}
              onChange={(e) => updateField('users', e.target.value === '' ? '' : Number(e.target.value))}
              className={`cw-input ${fieldErrors.users ? 'border-[#DC2626]' : ''}`}
            />
            {fieldErrors.users && (
              <p className="mt-1 text-xs font-semibold text-[#DC2626]">{fieldErrors.users}</p>
            )}
          </div>

          <div>
            <label htmlFor="cw-storage" className="cw-label flex items-center gap-1.5">
              <HardDrive className="h-4 w-4 text-[#202020]" />
              <span>Storage (GB)</span>
            </label>
            <input
              id="cw-storage"
              type="number"
              min="0"
              max="1000000"
              value={workload.storageGb}
              onChange={(e) => updateField('storageGb', e.target.value === '' ? '' : Number(e.target.value))}
              className={`cw-input ${fieldErrors.storageGb ? 'border-[#DC2626]' : ''}`}
            />
            <p className="mt-1 text-[11px] text-[#69675F]">Rate: ₹2 per GB-month</p>
            {fieldErrors.storageGb && (
              <p className="mt-1 text-xs font-semibold text-[#DC2626]">{fieldErrors.storageGb}</p>
            )}
          </div>

          <div>
            <label htmlFor="cw-transfer" className="cw-label flex items-center gap-1.5">
              <ArrowUpRight className="h-4 w-4 text-[#202020]" />
              <span>Data Transfer Out (GB)</span>
            </label>
            <input
              id="cw-transfer"
              type="number"
              min="0"
              max="1000000"
              value={workload.dataOutGb}
              onChange={(e) => updateField('dataOutGb', e.target.value === '' ? '' : Number(e.target.value))}
              className={`cw-input ${fieldErrors.dataOutGb ? 'border-[#DC2626]' : ''}`}
            />
            <p className="mt-1 text-[11px] text-[#69675F]">Rate: ₹5 per GB outbound</p>
            {fieldErrors.dataOutGb && (
              <p className="mt-1 text-xs font-semibold text-[#DC2626]">{fieldErrors.dataOutGb}</p>
            )}
          </div>
        </div>

        {/* VM Size Selector */}
        <div>
          <span className="cw-label flex items-center gap-1.5">
            <Server className="h-4 w-4 text-[#202020]" />
            <span>IaaS Virtual Machine Size</span>
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {VM_OPTIONS.map((opt) => {
              const selected = workload.vmSize === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateField('vmSize', opt.id)}
                  className={`rounded-xl border p-3 text-left transition-all duration-150 ${
                    selected
                      ? 'border-[#991B1B] bg-[#991B1B] ring-1 ring-[#DC2626]/40'
                      : 'border-[#111827] bg-[#202020] hover:border-[#202020] hover:bg-[#111827]'
                  }`}
                >
                  <div className={`text-sm font-bold ${selected ? 'text-white' : 'text-white'}`}>
                    VM {opt.label}
                  </div>
                  <div className="text-[11px] text-white/75 mt-0.5">{opt.meta}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Toggle Constraints */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label
            className={`flex items-start gap-2.5 rounded-xl border p-3 cursor-pointer transition-colors ${
              workload.osControl
                ? 'border-[#DC2626] bg-[#FEE2E2]/40'
                : 'border-[#E6DFAF] bg-[#FFFDF4]/60 hover:bg-[#FFF4C2]/40'
            }`}
          >
            <input
              type="checkbox"
              checked={workload.osControl}
              onChange={(e) => updateField('osControl', e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-[#202020] text-[#202020] accent-[#202020]"
            />
            <div>
              <div className="text-xs font-bold text-[#1F1F1F] flex items-center gap-1">
                <Cpu className="h-3.5 w-3.5 text-[#202020]" />
                <span>OS-Level Control</span>
              </div>
              <p className="text-[11px] text-[#69675F] mt-0.5">
                Need root access, custom OS, or kernel settings.
              </p>
            </div>
          </label>

          <label
            className={`flex items-start gap-2.5 rounded-xl border p-3 cursor-pointer transition-colors ${
              workload.dataOnCampus
                ? 'border-[#DC2626] bg-[#FEE2E2]/40'
                : 'border-[#E6DFAF] bg-[#FFFDF4]/60 hover:bg-[#FFF4C2]/40'
            }`}
          >
            <input
              type="checkbox"
              checked={workload.dataOnCampus}
              onChange={(e) => updateField('dataOnCampus', e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-[#202020] text-[#202020] accent-[#DC2626]"
            />
            <div>
              <div className="text-xs font-bold text-[#1F1F1F] flex items-center gap-1">
                <ShieldAlert className="h-3.5 w-3.5 text-[#DC2626]" />
                <span>Data Must Stay on Campus</span>
              </div>
              <p className="text-[11px] text-[#69675F] mt-0.5">
                Strict campus data residency or compliance rule.
              </p>
            </div>
          </label>

          <label
            className={`flex items-start gap-2.5 rounded-xl border p-3 cursor-pointer transition-colors ${
              workload.communityShared
                ? 'border-[#DC2626] bg-[#FEE2E2]/40'
                : 'border-[#E6DFAF] bg-[#FFFDF4]/60 hover:bg-[#FFF4C2]/40'
            }`}
          >
            <input
              type="checkbox"
              checked={workload.communityShared}
              onChange={(e) => updateField('communityShared', e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-[#202020] text-[#202020] accent-[#202020]"
            />
            <div>
              <div className="text-xs font-bold text-[#1F1F1F] flex items-center gap-1">
                <Building2 className="h-3.5 w-3.5 text-[#202020]" />
                <span>Shared Partner Cloud</span>
              </div>
              <p className="text-[11px] text-[#69675F] mt-0.5">
                Shared across colleges, labs, or partner startups.
              </p>
            </div>
          </label>
        </div>

        {/* 24-Hour Traffic Curve Editor */}
        <TrafficCurveEditor
          trafficCurve={workload.trafficCurve}
          onChange={(curve) => updateField('trafficCurve', curve)}
          templates={templates}
          activeTemplate={workload.templateUsed}
          onApplyTemplate={onApplyTemplate}
          error={fieldErrors.trafficCurve}
        />

        {/* Submit */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#E6DFAF]">
          <p className="text-xs text-[#69675F]">
            Target utilisation: 70% per instance, minimum 1 instance, 1-hour scale-up delay.
          </p>
          <button
            type="submit"
            disabled={isSubmitting}
            className="cw-btn-primary px-6 py-3 text-sm"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Analyzing...</span>
              </>
            ) : (
              <>
                <Calculator className="h-4 w-4" />
                <span>Analyze Workload</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
