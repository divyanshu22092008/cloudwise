import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Calendar, Share2, GitCompareArrows } from 'lucide-react';
import { api } from '../lib/api';
import { formatDate } from '../lib/format';
import ResultsDashboard from '../components/ResultsDashboard';
import LoadingState from '../components/LoadingState';
import ErrorBanner from '../components/ErrorBanner';

export default function ScenarioDetailPage() {
  const { id } = useParams();
  const [scenario, setScenario] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await api.getScenario(id);
        setScenario(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  if (loading) {
    return <LoadingState message={`Loading saved scenario "${id}"...`} />;
  }

  if (error || !scenario) {
    return (
      <div className="space-y-4">
        <ErrorBanner message={error || 'Scenario not found.'} />
        <Link to="/scenarios" className="cw-btn-secondary">
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Saved Scenarios</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Link
            to="/scenarios"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#202020] hover:text-[#DC2626] mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Saved Scenarios</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#202020]">
            {scenario.name}
          </h1>
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#69675F] mt-1">
            <span className="inline-flex items-center gap-1">
              <Share2 className="h-3.5 w-3.5 text-[#DC2626]" />
              Share URL: <code className="font-semibold text-[#1F1F1F]">/scenario/{scenario.id}</code>
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-[#202020]" />
              Saved {formatDate(scenario.createdAt)}
            </span>
          </div>
        </div>

        <Link to={`/compare?a=${encodeURIComponent(scenario.id)}`} className="cw-btn-secondary">
          <GitCompareArrows className="h-4 w-4" />
          <span>Compare with Another</span>
        </Link>
      </div>

      <ResultsDashboard
        estimate={scenario.estimate}
        scenarioMeta={{ id: scenario.id, name: scenario.name }}
        savedUrl={scenario.shareUrl}
      />
    </div>
  );
}
