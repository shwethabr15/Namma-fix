import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock, Wrench } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PriorityText, StatusLabel } from '../components/StatusLabel';
import { useAuth } from '../context/AuthContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { api } from '../services/api';
import { Complaint, DashboardAnalytics } from '../types';

export function OfficialDashboardPage() {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState<DashboardAnalytics | null>(null);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get<DashboardAnalytics>('/analytics/dashboard'),
      api.get<{ complaints: Complaint[] }>('/complaints?limit=8'),
    ])
      .then(([analyticsRes, complaintsRes]) => {
        setAnalytics(analyticsRes.data);
        setComplaints(complaintsRes.data.complaints || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const summary = analytics?.summary;

  return (
    <DashboardLayout
      title="Department Official Dashboard"
      breadcrumb={`Official Portal / ${user?.department?.departmentName || 'Assigned Operations'}`}
      action={
        <Link
          to="/official/complaints"
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-slate-900 rounded-lg whitespace-nowrap"
        >
          <span>Manage Queue</span>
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Department Workload</p>
              <p className="mt-2 text-3xl font-display font-bold text-[#0B1F3A] font-mono tabular-nums">
                {summary?.total ?? 0}
              </p>
              <p className="mt-2 text-xs text-slate-500">Total assigned complaints</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500">Pending Action</p>
                <Clock className="w-4 h-4 text-slate-500" />
              </div>
              <p className="mt-2 text-3xl font-display font-bold text-slate-800 font-mono tabular-nums">
                {summary?.pending ?? 0}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                {summary?.overdue ?? 0} overdue beyond SLA
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500">In Progress</p>
                <Wrench className="w-4 h-4 text-amber-600" />
              </div>
              <p className="mt-2 text-3xl font-display font-bold text-amber-700 font-mono tabular-nums">
                {summary?.inProgress ?? 0}
              </p>
              <p className="mt-2 text-xs text-slate-500">Field teams currently active</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500">Completed &amp; Resolved</p>
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              </div>
              <p className="mt-2 text-3xl font-display font-bold text-emerald-700 font-mono tabular-nums">
                {summary?.resolved ?? 0}
              </p>
              <p className="mt-2 text-xs text-slate-500 font-mono">
                Avg resolution: {summary?.avgResolutionHours ?? 0} hrs
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="text-base font-bold text-[#0B1F3A] mb-4">
                Department Status Distribution
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analytics?.statusDistribution || []}
                    margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="status" tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#15803D" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="text-base font-bold text-[#0B1F3A] mb-4">
                Complaints by Bengaluru Ward
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analytics?.areaBreakdown || []}
                    margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="area" tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                    <Tooltip />
                    <Bar dataKey="pending" name="Pending" fill="#0B1F3A" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="resolved" name="Resolved" fill="#16A34A" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0B1F3A]">Assigned &amp; Department Queue</h2>
              <Link
                to="/official/complaints"
                className="text-xs font-semibold text-emerald-700 hover:underline"
              >
                Filter &amp; Update All &rarr;
              </Link>
            </div>

            {complaints.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-600">
                No complaints are currently assigned to your department.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-6">Complaint ID</th>
                      <th className="py-3 px-4">Issue &amp; Area</th>
                      <th className="py-3 px-4">Priority</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-6 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {complaints.map((c) => (
                      <tr key={c._id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 px-6 font-mono text-xs font-semibold text-[#0B1F3A] whitespace-nowrap">
                          {c.complaintId}
                        </td>
                        <td className="py-3.5 px-4 max-w-sm">
                          <p className="font-medium text-slate-900 truncate">{c.title}</p>
                          <p className="text-xs text-slate-500">
                            {c.area} · {c.category}
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          <PriorityText priority={c.priority} />
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusLabel status={c.status} />
                        </td>
                        <td className="py-3.5 px-6 text-right whitespace-nowrap">
                          <Link
                            to={`/complaints/${c._id}`}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md"
                          >
                            Manage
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
