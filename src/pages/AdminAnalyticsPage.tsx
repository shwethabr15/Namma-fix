import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { api } from '../services/api';
import { DashboardAnalytics } from '../types';

interface CategoryMetric {
  category: string;
  total: number;
  resolved: number;
  pending: number;
}

interface MonthlyMetric {
  month: string;
  submitted: number;
  resolved: number;
  pending: number;
}

const PIE_COLORS = ['#15803D', '#0B1F3A', '#D97706', '#DC2626'];

export function AdminAnalyticsPage() {
  const [dashboard, setDashboard] = useState<DashboardAnalytics | null>(null);
  const [categories, setCategories] = useState<CategoryMetric[]>([]);
  const [monthly, setMonthly] = useState<MonthlyMetric[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get<DashboardAnalytics>('/analytics/dashboard'),
      api.get<{ categories: CategoryMetric[] }>('/analytics/categories'),
      api.get<{ monthly: MonthlyMetric[] }>('/analytics/monthly'),
    ])
      .then(([dashRes, catRes, monthRes]) => {
        setDashboard(dashRes.data);
        setCategories(catRes.data.categories || []);
        setMonthly(monthRes.data.monthly || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const summary = dashboard?.summary;
  const resolvedVsPending = summary
    ? [
        { name: 'Resolved', value: summary.resolved },
        { name: 'Pending Queue', value: summary.pending },
        { name: 'In Progress', value: summary.inProgress },
        { name: 'Rejected', value: summary.rejected },
      ].filter((d) => d.value > 0)
    : [];

  const exportCsvReport = () => {
    if (!dashboard) return;
    const rows = [
      ['Department Code', 'Department Name', 'Total', 'Resolved', 'In Progress', 'Pending', 'Resolution Rate %'],
      ...dashboard.departmentPerformance.map((d) => [
        d.code,
        `"${d.departmentName}"`,
        String(d.total),
        String(d.resolved),
        String(d.inProgress),
        String(d.pending),
        String(d.resolutionRate),
      ]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nammafix-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardLayout
      title="Citywide Analytics & Reports"
      breadcrumb="Admin Portal / Data Intelligence"
      action={
        <button
          type="button"
          onClick={exportCsvReport}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-slate-900 rounded-lg whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          <span>Export CSV Report</span>
        </button>
      }
    >
      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-72 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Summary Strip */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-2 lg:grid-cols-5 gap-6">
            <div>
              <p className="text-xs text-slate-500">Total Complaints</p>
              <p className="mt-1 text-2xl font-display font-bold text-[#0B1F3A] font-mono tabular-nums">
                {summary?.total ?? 0}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Resolved</p>
              <p className="mt-1 text-2xl font-display font-bold text-emerald-700 font-mono tabular-nums">
                {summary?.resolved ?? 0}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Active / Pending</p>
              <p className="mt-1 text-2xl font-display font-bold text-amber-700 font-mono tabular-nums">
                {(summary?.pending ?? 0) + (summary?.inProgress ?? 0)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Overdue SLA</p>
              <p className="mt-1 text-2xl font-display font-bold text-red-700 font-mono tabular-nums">
                {summary?.overdue ?? 0}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Avg Resolution Time</p>
              <p className="mt-1 text-2xl font-display font-bold text-[#0B1F3A] font-mono tabular-nums">
                {summary?.avgResolutionHours ?? 0}h
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Complaints by Category */}
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="text-base font-bold text-[#0B1F3A] mb-1">Complaints by Category</h2>
              <p className="text-xs text-slate-500 mb-4">
                Aggregated directly from MongoDB complaint records
              </p>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={categories}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 20, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                    <YAxis
                      type="category"
                      dataKey="category"
                      width={150}
                      tick={{ fontSize: 11, fill: '#334155' }}
                    />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="resolved" name="Resolved" stackId="a" fill="#16A34A" />
                    <Bar dataKey="pending" name="Open" stackId="a" fill="#0B1F3A" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Complaints by Bengaluru Area */}
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="text-base font-bold text-[#0B1F3A] mb-1">
                Complaints by Bengaluru Area
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Ward-level volume across Bengaluru neighborhoods
              </p>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={dashboard?.areaBreakdown || []}
                    margin={{ top: 8, right: 12, left: -18, bottom: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis
                      dataKey="area"
                      angle={-25}
                      textAnchor="end"
                      height={54}
                      tick={{ fontSize: 11, fill: '#334155' }}
                    />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="total" name="Total" fill="#0B1F3A" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="resolved" name="Resolved" fill="#16A34A" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Monthly Complaint Trends */}
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="text-base font-bold text-[#0B1F3A] mb-1">Monthly Complaint Trends</h2>
              <p className="text-xs text-slate-500 mb-4">
                Submitted vs. Resolved volume over recent months
              </p>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={monthly} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#334155' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="submitted"
                      name="Submitted"
                      stroke="#0B1F3A"
                      strokeWidth={2.5}
                    />
                    <Line
                      type="monotone"
                      dataKey="resolved"
                      name="Resolved"
                      stroke="#16A34A"
                      strokeWidth={2.5}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Resolved vs Pending */}
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="text-base font-bold text-[#0B1F3A] mb-1">
                Resolved vs. Pending Distribution
              </h2>
              <p className="text-xs text-slate-500 mb-4">Citywide grievance closure share</p>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={resolvedVsPending}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={95}
                      paddingAngle={2}
                      label
                    >
                      {resolvedVsPending.map((entry, idx) => (
                        <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Department Performance Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-bold text-[#0B1F3A]">
                Department SLA &amp; Resolution Scorecard
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-6">Code</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4 text-right">Total</th>
                    <th className="py-3 px-4 text-right">Pending</th>
                    <th className="py-3 px-4 text-right">In Progress</th>
                    <th className="py-3 px-4 text-right">Resolved</th>
                    <th className="py-3 px-6 text-right">Resolution Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {(dashboard?.departmentPerformance || []).map((d) => (
                    <tr key={d.departmentId}>
                      <td className="py-3.5 px-6 font-mono text-xs font-semibold text-[#0B1F3A]">
                        {d.code}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-900">
                        {d.departmentName}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums">{d.total}</td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums">{d.pending}</td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-amber-700">
                        {d.inProgress}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-emerald-700 font-semibold">
                        {d.resolved}
                      </td>
                      <td className="py-3.5 px-6 text-right font-mono tabular-nums font-semibold">
                        {d.resolutionRate}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
