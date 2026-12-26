import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FolderKanban,
  Trash2,
  ExternalLink,
  GitCompareArrows,
  Plus,
  Users,
  Activity,
  ShieldAlert,
} from 'lucide-react';
import { api } from '../lib/api';
import { formatInr, formatDate } from '../lib/format';
import LoadingState from '../components/LoadingState';
import ErrorBanner from '../components/ErrorBanner';

export default function SavedScenariosPage() {
  const [scenarios, setScenarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  async function loadScenarios() {
    setLoading(true);
    setError(null);
    try {
      const res = await api.listScenarios();
      setScenarios(res.scenarios || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadScenarios();
  }, []);

  async function handleDelete(id, name) {
    if (!window.confirm(`Delete saved scenario "${name}"? This cannot be undone.`)) {
      return;
    }
    setDeletingId(id);
    setError(null);
    try {
      await api.deleteScenario(id);
      setScenarios((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#202020] flex items-center gap-2.5">
            <FolderKanban className="h-7 w-7" />
            <span>Saved Scenarios</span>
          </h1>
          <p className="text-sm text-[#69675F] mt-1">
            Open any scenario with its shareable URL, export a PDF report, or compare two scenarios side by side.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/compare" className="cw-btn-secondary">
            <GitCompareArrows className="h-4 w-4" />
            <span>Compare Two</span>
          </Link>
          <Link to="/" className="cw-btn-primary">
            <Plus className="h-4 w-4" />
            <span>New Scenario</span>
          </Link>
        </div>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError(null)} />

      {loading ? (
        <LoadingState message="Loading saved scenarios from database..." />
      ) : scenarios.length === 0 ? (
        <div className="cw-card p-10 text-center">
          <FolderKanban className="h-10 w-10 text-[#202020]/50 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-[#202020]">No saved scenarios yet</h2>
          <p className="text-sm text-[#69675F] mt-1">
            Analyze a workload on the Advisor page and click Save Scenario to create a shareable link.
          </p>
          <Link to="/" className="cw-btn-primary mt-4">
            <Plus className="h-4 w-4" />
            <span>Go to Advisor</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {scenarios.map((s) => (
            <div key={s.id} className="cw-card cw-card-hover p-5 flex flex-col">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link
                    to={`/scenario/${s.id}`}
                    className="text-base font-extrabold text-[#202020] hover:text-[#DC2626] transition-colors line-clamp-1"
                  >
                    {s.name}
                  </Link>
                  <div className="text-[11px] text-[#69675F] mt-0.5">
                    ID: <code className="font-semibold text-[#1F1F1F]">{s.id}</code>
                  </div>
                </div>
                <span className="cw-badge-neutral shrink-0">{s.recommendedService}</span>
              </div>

              <div className="flex flex-wrap gap-1.5 mt-3">
                <span className="cw-badge-red">{s.recommendedDeployment}</span>
                <span className="rounded-full bg-[#FFFDF4] border border-[#E6DFAF] px-2.5 py-0.5 text-[11px] font-semibold text-[#1F1F1F] uppercase">
                  VM {s.vmSize}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 my-4 text-[11px]">
                <div className="rounded-lg bg-[#FFF4C2]/50 p-2">
                  <div className="flex items-center gap-1 text-[#69675F]">
                    <Users className="h-3 w-3" />
                    <span>Users</span>
                  </div>
                  <div className="font-bold text-[#1F1F1F] mt-0.5">{s.users.toLocaleString('en-IN')}</div>
                </div>
                <div className="rounded-lg bg-[#FFF4C2]/50 p-2">
                  <div className="flex items-center gap-1 text-[#69675F]">
                    <Activity className="h-3 w-3" />
                    <span>Peak</span>
                  </div>
                  <div className="font-bold text-[#1F1F1F] mt-0.5">{s.peakRps} req/s</div>
                </div>
                <div className={`rounded-lg p-2 ${s.slaBreachCount > 0 ? 'bg-[#FEE2E2]/60' : 'bg-[#FFF4C2]/50'}`}>
                  <div className="flex items-center gap-1 text-[#69675F]">
                    <ShieldAlert className="h-3 w-3 text-[#DC2626]" />
                    <span>Breach</span>
                  </div>
                  <div className={`font-bold mt-0.5 ${s.slaBreachCount > 0 ? 'text-[#DC2626]' : 'text-[#1F1F1F]'}`}>
                    {s.slaBreachCount} hr(s)
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-[#FFFDF4] border border-[#E6DFAF] p-3 mb-4">
                <div className="text-[11px] text-[#69675F] font-medium">
                  Lowest Option ({s.lowestCostOptionName})
                </div>
                <div className="text-lg font-extrabold text-[#DC2626]">
                  {formatInr(s.lowestMonthlyCost)} / mo
                </div>
              </div>

              <div className="mt-auto flex items-center justify-between gap-2 pt-3 border-t border-[#E6DFAF]/70">
                <span className="text-[10px] text-[#69675F]">{formatDate(s.createdAt)}</span>
                <div className="flex items-center gap-1.5">
                  <Link
                    to={`/scenario/${s.id}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#202020] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#111827] transition-colors"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Open</span>
                  </Link>
                  <button
                    type="button"
                    disabled={deletingId === s.id}
                    onClick={() => handleDelete(s.id, s.name)}
                    className="inline-flex items-center justify-center rounded-lg bg-[#FEE2E2] p-1.5 text-[#DC2626] hover:bg-[#DC2626] hover:text-white transition-colors disabled:opacity-50"
                    aria-label={`Delete ${s.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
