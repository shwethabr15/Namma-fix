import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, FilePlus2, ArrowRight, CheckCircle2, Clock, Wrench } from 'lucide-react';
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
import { Complaint, DashboardAnalytics, NotificationItem } from '../types';

export function CitizenDashboardPage() {
  const [analytics, setAnalytics] = useState<DashboardAnalytics | null>(null);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get<DashboardAnalytics>('/analytics/dashboard'),
      api.get<{ complaints: Complaint[] }>('/complaints?limit=6'),
      api.get<{ notifications: NotificationItem[] }>('/notifications'),
    ])
      .then(([analyticsRes, complaintsRes, notifRes]) => {
        setAnalytics(analyticsRes.data);
        setComplaints(complaintsRes.data.complaints || []);
        setNotifications((notifRes.data.notifications || []).slice(0, 5));
      })
      .finally(() => setLoading(false));
  }, []);

  const summary = analytics?.summary;

  return (
    <DashboardLayout
      title="Citizen Overview"
      breadcrumb="Citizen Portal / Dashboard"
      action={
        <Link
          to="/citizen/submit"
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
        >
          <FilePlus2 className="w-4 h-4 shrink-0" />
          <span>Submit Complaint</span>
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
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Total Submitted</p>
              <p className="mt-2 text-3xl font-display font-bold text-[#0B1F3A] font-mono tabular-nums">
                {summary?.total ?? 0}
              </p>
              <p className="mt-2 text-xs text-slate-500">All recorded grievances</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500">Pending Review</p>
                <Clock className="w-4 h-4 text-slate-400" />
              </div>
              <p className="mt-2 text-3xl font-display font-bold text-slate-800 font-mono tabular-nums">
                {summary?.pending ?? 0}
              </p>
              <p className="mt-2 text-xs text-slate-500">Submitted, acknowledged, or assigned</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500">In Progress</p>
                <Wrench className="w-4 h-4 text-amber-600" />
              </div>
              <p className="mt-2 text-3xl font-display font-bold text-amber-700 font-mono tabular-nums">
                {summary?.inProgress ?? 0}
              </p>
              <p className="mt-2 text-xs text-slate-500">Active field work underway</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500">Resolved</p>
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              </div>
              <p className="mt-2 text-3xl font-display font-bold text-emerald-700 font-mono tabular-nums">
                {summary?.resolved ?? 0}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                {summary?.resolutionRate ?? 0}% resolution rate
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Status Distribution Chart */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-bold text-[#0B1F3A]">
                    Complaint Status Distribution
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Live breakdown across all workflow stages
                  </p>
                </div>
              </div>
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
                    <Bar dataKey="count" fill="#0B1F3A" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Recent Notifications */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-[#0B1F3A] flex items-center gap-2">
                  <Bell className="w-4 h-4 text-emerald-700" />
                  <span>Recent Notifications</span>
                </h2>
                <Link
                  to="/notifications"
                  className="text-xs font-semibold text-emerald-700 hover:underline"
                >
                  View all
                </Link>
              </div>

              {notifications.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-sm text-slate-500 py-8">
                  No recent alerts.
                </div>
              ) : (
                <div className="space-y-3">
                  {notifications.map((n) => (
                    <div
                      key={n._id}
                      className={`p-3 rounded-lg border ${
                        n.isRead ? 'border-slate-100 bg-slate-50/60' : 'border-sky-200 bg-sky-50/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-900 truncate">{n.title}</p>
                        <span className="text-[11px] font-mono text-slate-500 shrink-0">
                          {new Date(n.createdAt).toLocaleDateString('en-IN')}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600 line-clamp-2">{n.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Recent Complaints Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#0B1F3A]">Recent Complaints</h2>
                <p className="text-xs text-slate-500">Click any record to inspect timeline and remarks</p>
              </div>
              <Link
                to="/citizen/complaints"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline whitespace-nowrap"
              >
                <span>All My Complaints</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {complaints.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm text-slate-600">You have not submitted any civic complaints yet.</p>
                <Link
                  to="/citizen/submit"
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg"
                >
                  <FilePlus2 className="w-4 h-4" />
                  <span>Submit First Complaint</span>
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-6">Complaint ID</th>
                      <th className="py-3 px-4">Issue &amp; Location</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-6 text-right">Submitted</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {complaints.map((c) => (
                      <tr key={c._id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-6 font-mono text-xs font-semibold text-[#0B1F3A] whitespace-nowrap">
                          <Link to={`/complaints/${c._id}`} className="hover:underline">
                            {c.complaintId}
                          </Link>
                        </td>
                        <td className="py-3.5 px-4 max-w-xs">
                          <Link
                            to={`/complaints/${c._id}`}
                            className="font-medium text-slate-900 hover:text-emerald-700 block truncate"
                          >
                            {c.title}
                          </Link>
                          <span className="text-xs text-slate-500">
                            {c.area} · {c.location}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {c.category}
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusLabel status={c.status} />
                        </td>
                        <td className="py-3.5 px-6 text-right font-mono text-xs tabular-nums text-slate-500 whitespace-nowrap">
                          {new Date(c.createdAt).toLocaleDateString('en-IN')}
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
