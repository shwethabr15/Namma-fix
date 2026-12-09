import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, CheckCircle2, ClipboardList, Clock, Users } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { StatusLabel } from '../components/StatusLabel';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { api } from '../services/api';
import { ActivityLogItem, Complaint, DashboardAnalytics } from '../types';

export function AdminDashboardPage() {
  const [analytics, setAnalytics] = useState<DashboardAnalytics | null>(null);
  const [overdueComplaints, setOverdueComplaints] = useState<Complaint[]>([]);
  const [logs, setLogs] = useState<ActivityLogItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get<DashboardAnalytics>('/analytics/dashboard'),
      api.get<{ complaints: Complaint[] }>('/complaints?overdue=true&limit=6'),
      api.get<{ logs: ActivityLogItem[] }>('/analytics/logs?limit=8'),
    ])
      .then(([analyticsRes, overdueRes, logsRes]) => {
        setAnalytics(analyticsRes.data);
        setOverdueComplaints(overdueRes.data.complaints || []);
        setLogs(logsRes.data.logs || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const summary = analytics?.summary;

  return (
    <DashboardLayout
      title="Administrator Command Center"
      breadcrumb="Admin Portal / System Overview"
      action={
        <Link
          to="/admin/analytics"
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg whitespace-nowrap"
        >
          <span>Full Reports</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      }
    >
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {/* System KPI Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500">Total Grievances</p>
                <ClipboardList className="w-4 h-4 text-[#0B1F3A]" />
              </div>
              <p className="mt-2 text-3xl font-display font-bold text-[#0B1F3A] font-mono tabular-nums">
                {summary?.total ?? 0}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                {summary?.pending ?? 0} pending · {summary?.inProgress ?? 0} in progress
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500">Overdue SLA Alerts</p>
                <AlertTriangle className="w-4 h-4 text-red-700" />
              </div>
              <p className="mt-2 text-3xl font-display font-bold text-red-700 font-mono tabular-nums">
                {summary?.overdue ?? 0}
              </p>
              <p className="mt-2 text-xs text-slate-500">Unresolved past department deadline</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500">Resolution Rate</p>
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              </div>
              <p className="mt-2 text-3xl font-display font-bold text-emerald-700 font-mono tabular-nums">
                {summary?.resolutionRate ?? 0}%
              </p>
              <p className="mt-2 text-xs text-slate-500 font-mono">
                Avg time: {summary?.avgResolutionHours ?? 0} hrs
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500">Registered Accounts</p>
                <Users className="w-4 h-4 text-[#0B1F3A]" />
              </div>
              <p className="mt-2 text-3xl font-display font-bold text-[#0B1F3A] font-mono tabular-nums">
                {(analytics?.userCounts?.citizen ?? 0) +
                  (analytics?.userCounts?.official ?? 0) +
                  (analytics?.userCounts?.admin ?? 0)}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                {analytics?.userCounts?.citizen ?? 0} citizens ·{' '}
                {analytics?.userCounts?.official ?? 0} officials
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-[#0B1F3A]">
                  Department Resolution Performance
                </h2>
                <Link
                  to="/admin/departments"
                  className="text-xs font-semibold text-emerald-700 hover:underline"
                >
                  Manage Departments
                </Link>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analytics?.departmentPerformance || []}
                    margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="code" tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                    <Tooltip />
                    <Bar dataKey="resolved" name="Resolved" fill="#16A34A" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="pending" name="Pending" fill="#0B1F3A" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-[#0B1F3A] flex items-center gap-2">
                  <Clock className="w-4 h-4 text-emerald-700" />
                  <span>System Activity Logs</span>
                </h2>
              </div>
              <div className="space-y-3 overflow-y-auto max-h-64 pr-1">
                {logs.map((log) => (
                  <div key={log._id} className="pb-3 border-b border-slate-100 last:border-b-0">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-semibold text-[#0B1F3A]">{log.action}</span>
                      <span className="font-mono text-slate-400">
                        {new Date(log.timestamp).toLocaleDateString('en-IN')}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600">{log.details}</p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      By {log.userId?.name || 'System'} ({log.userId?.role || 'system'})
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Unresolved & Overdue Escalation Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#0B1F3A]">
                  Unresolved &amp; Overdue Complaints
                </h2>
                <p className="text-xs text-slate-500">
                  Requires urgent department escalation or reassignment
                </p>
              </div>
              <Link
                to="/admin/complaints"
                className="text-xs font-semibold text-emerald-700 hover:underline"
              >
                View All Complaints &rarr;
              </Link>
            </div>

            {overdueComplaints.length === 0 ? (
              <div className="p-8 text-center text-sm text-emerald-800 bg-emerald-50/40">
                No complaints are currently past their SLA deadline.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-6">ID</th>
                      <th className="py-3 px-4">Grievance &amp; Area</th>
                      <th className="py-3 px-4">Department</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">SLA Expired</th>
                      <th className="py-3 px-6 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {overdueComplaints.map((c) => (
                      <tr key={c._id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 px-6 font-mono text-xs font-semibold text-[#0B1F3A]">
                          {c.complaintId}
                        </td>
                        <td className="py-3.5 px-4 max-w-xs">
                          <p className="font-medium text-slate-900 truncate">{c.title}</p>
                          <p className="text-xs text-slate-500">{c.area}</p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600">
                          {c.assignedDepartment?.departmentName || 'Unassigned'}
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusLabel status={c.status} />
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-red-700 font-semibold">
                          {new Date(c.dueAt).toLocaleDateString('en-IN')}
                        </td>
                        <td className="py-3.5 px-6 text-right">
                          <Link
                            to={`/complaints/${c._id}`}
                            className="text-xs font-semibold text-[#0B1F3A] hover:underline"
                          >
                            Assign / Manage
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
