import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { GitCompareArrows, ArrowRightLeft } from 'lucide-react';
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
import { api } from '../lib/api';
import { formatInr } from '../lib/format';
import LoadingState from '../components/LoadingState';
import ErrorBanner from '../components/ErrorBanner';

export default function ComparePage() {
  const [searchParams] = useSearchParams();
  const [scenarios, setScenarios] = useState([]);
  const [idA, setIdA] = useState(searchParams.get('a') || '');
  const [idB, setIdB] = useState(searchParams.get('b') || '');
  const [comparison, setComparison] = useState(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingCompare, setLoadingCompare] = useState(false);
  const [error, setError] = useState(null);

  const runCompare = useCallback(async (a, b) => {
    if (!a || !b) return;
    setLoadingCompare(true);
    setError(null);
    try {
      const res = await api.compareScenarios(a, b);
      setComparison(res);
    } catch (err) {
      setComparison(null);
      setError(err.message);
    } finally {
      setLoadingCompare(false);
    }
  }, []);

  useEffect(() => {
    async function boot() {
      setLoadingList(true);
      try {
        const res = await api.listScenarios();
        const list = res.scenarios || [];
        setScenarios(list);
        if (list.length >= 2) {
          const initialA = searchParams.get('a') || list[0].id;
          const initialB =
            searchParams.get('b') || (list[1].id !== initialA ? list[1].id : list[0].id);
          setIdA(initialA);
          setIdB(initialB);
          if (initialA !== initialB) {
            await runCompare(initialA, initialB);
          }
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoadingList(false);
      }
    }
    boot();
  }, [runCompare, searchParams]);

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#202020] flex items-center gap-2.5">
          <GitCompareArrows className="h-7 w-7" />
          <span>Side-by-Side Scenario Comparison</span>
        </h1>
        <p className="text-sm text-[#69675F] mt-1">
          Select any two saved scenarios to compare recommendations, monthly costs, elasticity waste, and SLA breaches.
        </p>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError(null)} />

      {loadingList ? (
        <LoadingState message="Loading saved scenarios..." />
      ) : scenarios.length < 2 ? (
        <div className="cw-card p-8 text-center">
          <h2 className="text-lg font-bold text-[#202020]">Save at least 2 scenarios to compare</h2>
          <p className="text-sm text-[#69675F] mt-1">
            You currently have {scenarios.length} saved scenario(s).
          </p>
          <Link to="/" className="cw-btn-primary mt-4">
            Create Another Scenario
          </Link>
        </div>
      ) : (
        <>
          {/* Picker */}
          <div className="cw-card p-5 grid grid-cols-1 md:grid-cols-[1fr_auto_1fr_auto] gap-3 items-end">
            <div>
              <label htmlFor="cmp-a" className="cw-label">
                Scenario A (Primary)
              </label>
              <select
                id="cmp-a"
                value={idA}
                onChange={(e) => setIdA(e.target.value)}
                className="cw-input bg-white"
              >
                {scenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.recommendedService} / {s.recommendedDeployment})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => {
                setIdA(idB);
                setIdB(idA);
                if (idA && idB && idA !== idB) runCompare(idB, idA);
              }}
              className="cw-btn-secondary py-2.5 px-3"
              aria-label="Swap Scenario A and B"
            >
              <ArrowRightLeft className="h-4 w-4" />
            </button>

            <div>
              <label htmlFor="cmp-b" className="cw-label">
                Scenario B (Red)
              </label>
              <select
                id="cmp-b"
                value={idB}
                onChange={(e) => setIdB(e.target.value)}
                className="cw-input bg-white"
              >
                {scenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.recommendedService} / {s.recommendedDeployment})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => runCompare(idA, idB)}
              disabled={loadingCompare || !idA || !idB}
              className="cw-btn-primary py-2.5 px-5"
            >
              Compare
            </button>
          </div>

          {loadingCompare && <LoadingState message="Comparing scenarios..." />}

          {comparison && !loadingCompare && (
            <div className="space-y-6 animate-fade-up">
              {/* Overview Table */}
              <div className="cw-card overflow-hidden">
                <div className="bg-[#202020] px-5 py-3.5 text-white font-bold text-sm">
                  Architecture and Workload Summary
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-[#FFF4C2] text-[#202020]">
                      <tr>
                        <th className="px-4 py-3 font-bold">Metric</th>
                        <th className="px-4 py-3 font-bold text-[#202020]">
                          {comparison.scenarioA.name}
                        </th>
                        <th className="px-4 py-3 font-bold text-[#DC2626]">
                          {comparison.scenarioB.name}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6DFAF]/70 bg-white">
                      <tr>
                        <td className="px-4 py-2.5 font-semibold">Service / Deployment</td>
                        <td className="px-4 py-2.5 font-bold text-[#202020]">
                          {comparison.scenarioA.recommendedService} / {comparison.scenarioA.recommendedDeployment}
                        </td>
                        <td className="px-4 py-2.5 font-bold text-[#DC2626]">
                          {comparison.scenarioB.recommendedService} / {comparison.scenarioB.recommendedDeployment}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2.5 font-semibold">Users</td>
                        <td className="px-4 py-2.5">{comparison.scenarioA.workload.users.toLocaleString('en-IN')}</td>
                        <td className="px-4 py-2.5">{comparison.scenarioB.workload.users.toLocaleString('en-IN')}</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2.5 font-semibold">Peak Traffic</td>
                        <td className="px-4 py-2.5">{comparison.scenarioA.estimate.trafficStats.peakRps} req/s</td>
                        <td className="px-4 py-2.5">{comparison.scenarioB.estimate.trafficStats.peakRps} req/s</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2.5 font-semibold">Storage / Transfer Out</td>
                        <td className="px-4 py-2.5">
                          {comparison.scenarioA.workload.storageGb} GB / {comparison.scenarioA.workload.dataOutGb} GB
                        </td>
                        <td className="px-4 py-2.5">
                          {comparison.scenarioB.workload.storageGb} GB / {comparison.scenarioB.workload.dataOutGb} GB
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2.5 font-semibold">VM Size</td>
                        <td className="px-4 py-2.5 uppercase font-semibold">{comparison.scenarioA.workload.vmSize}</td>
                        <td className="px-4 py-2.5 uppercase font-semibold">{comparison.scenarioB.workload.vmSize}</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2.5 font-semibold">Lowest Monthly Cost</td>
                        <td className="px-4 py-2.5 font-extrabold text-[#202020]">
                          {formatInr(comparison.scenarioA.lowestMonthlyCost)}
                        </td>
                        <td className="px-4 py-2.5 font-extrabold text-[#DC2626]">
                          {formatInr(comparison.scenarioB.lowestMonthlyCost)}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2.5 font-semibold">Over-Provisioning Waste Avoided</td>
                        <td className="px-4 py-2.5">
                          {comparison.scenarioA.estimate.elasticity.selected.overProvisioningWastePct}%
                        </td>
                        <td className="px-4 py-2.5">
                          {comparison.scenarioB.estimate.elasticity.selected.overProvisioningWastePct}%
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2.5 font-semibold">SLA Breach Hours (1h delay)</td>
                        <td className="px-4 py-2.5">
                          {comparison.scenarioA.estimate.elasticity.selected.slaBreachCount} hr(s)
                        </td>
                        <td className="px-4 py-2.5">
                          {comparison.scenarioB.estimate.elasticity.selected.slaBreachCount} hr(s)
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Cost Comparison Chart */}
              <div className="cw-card p-5 sm:p-6 space-y-4">
                <h2 className="text-base font-bold text-[#202020]">
                  Monthly Cost Comparison Across All Options
                </h2>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={comparison.costComparison} margin={{ top: 10, right: 16, left: 8, bottom: 12 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E9D5FF" />
                      <XAxis
                        dataKey="name"
                        tick={{ fill: '#1F1F1F', fontSize: 11, fontWeight: 600 }}
                        axisLine={{ stroke: '#E6DFAF' }}
                      />
                      <YAxis
                        tick={{ fill: '#69675F', fontSize: 11 }}
                        tickFormatter={(v) => `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`}
                      />
                      <Tooltip formatter={(val) => formatInr(val)} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar
                        dataKey="scenarioA"
                        name={comparison.scenarioA.name}
                        fill="#202020"
                        radius={[6, 6, 0, 0]}
                      />
                      <Bar
                        dataKey="scenarioB"
                        name={comparison.scenarioB.name}
                        fill="#DC2626"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Detailed Cost Delta Table */}
                <div className="overflow-x-auto rounded-xl border border-[#E6DFAF]">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-[#FFF4C2] text-[#202020]">
                      <tr>
                        <th className="px-4 py-2.5 font-bold">Option</th>
                        <th className="px-4 py-2.5 font-bold">Scenario A</th>
                        <th className="px-4 py-2.5 font-bold">Scenario B</th>
                        <th className="px-4 py-2.5 font-bold">Difference (B - A)</th>
                        <th className="px-4 py-2.5 font-bold">Cheaper</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6DFAF]/70 bg-white">
                      {comparison.costComparison.map((row) => (
                        <tr key={row.id}>
                          <td className="px-4 py-2.5 font-semibold">{row.name}</td>
                          <td className="px-4 py-2.5">{formatInr(row.scenarioA)}</td>
                          <td className="px-4 py-2.5">{formatInr(row.scenarioB)}</td>
                          <td
                            className={`px-4 py-2.5 font-bold ${
                              row.differenceBMinusA > 0
                                ? 'text-[#DC2626]'
                                : row.differenceBMinusA < 0
                                  ? 'text-[#202020]'
                                  : 'text-[#69675F]'
                            }`}
                          >
                            {row.differenceBMinusA > 0 ? '+' : ''}
                            {formatInr(row.differenceBMinusA)}
                          </td>
                          <td className="px-4 py-2.5">
                            {row.cheaper === 'Tie' ? (
                              <span className="text-[#69675F]">Tie</span>
                            ) : (
                              <span className={row.cheaper === 'A' ? 'cw-badge-neutral' : 'cw-badge-red'}>
                                Scenario {row.cheaper}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
