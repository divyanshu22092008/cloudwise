import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Cloud, ArrowRight } from 'lucide-react';
import { api } from '../lib/api';
import WorkloadForm from '../components/WorkloadForm';
import ResultsDashboard from '../components/ResultsDashboard';
import ErrorBanner from '../components/ErrorBanner';
import LoadingState from '../components/LoadingState';

const DEFAULT_WORKLOAD = {
  name: 'Campus Food Delivery App',
  description: '',
  templateUsed: 'food-delivery',
  users: 600,
  storageGb: 80,
  dataOutGb: 450,
  osControl: false,
  dataOnCampus: false,
  communityShared: false,
  vmSize: 'medium',
  trafficCurve: [
    35, 20, 15, 12, 12, 20,
    40, 75, 95, 110, 160, 320,
    490, 440, 220, 140, 170, 260,
    410, 560, 520, 360, 180, 80,
  ],
};

export default function AdvisorPage() {
  const [templates, setTemplates] = useState([]);
  const [workload, setWorkload] = useState(DEFAULT_WORKLOAD);
  const [estimate, setEstimate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [parsingAi, setParsingAi] = useState(false);
  const [aiNote, setAiNote] = useState(null);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [savedScenario, setSavedScenario] = useState(null);

  const runEstimate = useCallback(async (payload) => {
    setError(null);
    setFieldErrors({});
    setSubmitting(true);
    try {
      const result = await api.estimate(payload);
      setEstimate(result);
    } catch (err) {
      setError(err.message);
      setFieldErrors(err.fields || {});
    } finally {
      setSubmitting(false);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    async function boot() {
      try {
        const cfg = await api.getConfig();
        setTemplates(cfg.templates || []);
      } catch {
        // Proceed even if template metadata fetch fails momentarily
      }
      await runEstimate(DEFAULT_WORKLOAD);
    }
    boot();
  }, [runEstimate]);

  function handleApplyTemplate(tpl) {
    const next = {
      name: tpl.name,
      description: tpl.description || '',
      templateUsed: tpl.id,
      users: tpl.users,
      storageGb: tpl.storageGb,
      dataOutGb: tpl.dataOutGb,
      osControl: tpl.osControl,
      dataOnCampus: tpl.dataOnCampus,
      communityShared: tpl.communityShared || false,
      vmSize: tpl.vmSize,
      trafficCurve: [...tpl.trafficCurve],
    };
    setWorkload(next);
    setSavedScenario(null);
    setAiNote(null);
    runEstimate(next);
  }

  async function handleAiParse(description) {
    setParsingAi(true);
    setError(null);
    setAiNote(null);
    try {
      const result = await api.parseDescription(description);
      setWorkload(result.workload);
      setSavedScenario(null);
      setAiNote(
        `${result.modelUsed}: ${result.notes?.join(' ') || 'Form fields updated automatically.'}`
      );
      await runEstimate(result.workload);
    } catch (err) {
      setError(err.message);
    } finally {
      setParsingAi(false);
    }
  }

  async function handleSaveScenario() {
    setSaving(true);
    setError(null);
    setFieldErrors({});
    try {
      const saved = await api.saveScenario({
        ...workload,
        name: workload.name?.trim() || 'Untitled Workload',
      });
      setSavedScenario(saved);
    } catch (err) {
      setError(err.message);
      setFieldErrors(err.fields || {});
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Clean Hero Header */}
      <section className="rounded-2xl border border-[#E6DFAF] bg-gradient-to-r from-[#FFF4C2] via-white to-[#FFFDF4] p-6 sm:p-8 shadow-card">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#FEE2E2] px-3 py-1 text-xs font-bold text-[#DC2626] mb-3">
              <Cloud className="h-3.5 w-3.5" />
              <span>ABES Cloud Rate Card Simulator</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-[#202020] tracking-tight">
              Choose the right cloud model and estimate your real cost.
            </h1>
            <p className="text-sm sm:text-base text-[#1F1F1F]/85 mt-2.5 leading-relaxed">
              Enter your startup workload below to get a clear service and deployment recommendation, a 30-day cost comparison, an elasticity simulator with SLA breach detection, the optimal mixed plan, and an on-premise break-even chart.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link to="/scenarios" className="cw-btn-secondary">
              <span>Saved Scenarios</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/how-we-decide" className="cw-btn-primary">
              <span>How We Decide</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Error Banner */}
      <ErrorBanner
        message={error}
        fields={fieldErrors}
        onDismiss={() => {
          setError(null);
          setFieldErrors({});
        }}
      />

      {/* Saved Confirmation Toast */}
      {savedScenario && (
        <div className="rounded-2xl border border-[#202020]/40 bg-[#FFF4C2] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-up">
          <div className="flex items-start gap-2.5 text-sm text-[#1F1F1F]">
            <CheckCircle2 className="h-5 w-5 text-[#202020] shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-[#202020]">Scenario saved: </span>
              <span>{savedScenario.name}</span>
              <div className="text-xs text-[#69675F] mt-0.5">
                Shareable URL: <code className="font-semibold text-[#DC2626]">{savedScenario.shareUrl}</code>
              </div>
            </div>
          </div>
          <Link to={savedScenario.shareUrl} className="cw-btn-primary text-xs py-2 px-4 whitespace-nowrap">
            <span>Open Shareable Page</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Workload Form */}
      <WorkloadForm
        workload={workload}
        onChange={(next) => {
          setWorkload(next);
          setSavedScenario(null);
        }}
        onSubmit={() => runEstimate(workload)}
        onApplyTemplate={handleApplyTemplate}
        onAiParse={handleAiParse}
        templates={templates}
        fieldErrors={fieldErrors}
        isSubmitting={submitting}
        isParsingAi={parsingAi}
        aiNote={aiNote}
      />

      {/* Results Dashboard */}
      {loading ? (
        <LoadingState message="Running initial estimate with ABES Cloud rate card..." />
      ) : (
        estimate && (
          <ResultsDashboard
            estimate={estimate}
            onSaveScenario={handleSaveScenario}
            isSaving={saving}
            savedUrl={savedScenario?.shareUrl || null}
          />
        )
      )}
    </div>
  );
}
