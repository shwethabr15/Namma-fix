import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { PriorityText, StatusLabel } from '../components/StatusLabel';
import {
  BANGALORE_AREAS,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  DEFAULT_CATEGORIES,
} from '../constants/bangalore';
import { useToast } from '../context/ToastContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { api, extractErrorMessage } from '../services/api';
import { Complaint } from '../types';

export function OfficialComplaintsPage() {
  const { showToast } = useToast();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  const [status, setStatus] = useState('All');
  const [category, setCategory] = useState('All');
  const [area, setArea] = useState('All');
  const [priority, setPriority] = useState('All');
  const [search, setSearch] = useState('');

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (status !== 'All') params.set('status', status);
      if (category !== 'All') params.set('category', category);
      if (area !== 'All') params.set('area', area);
      if (priority !== 'All') params.set('priority', priority);
      if (search.trim()) params.set('search', search.trim());
      const res = await api.get<{ complaints: Complaint[] }>(`/complaints?${params.toString()}`);
      setComplaints(res.data.complaints || []);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to fetch assigned complaints.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [status, category, area, priority, search, showToast]);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  return (
    <DashboardLayout
      title="Assigned Complaints"
      breadcrumb="Official Portal / Complaint Management"
    >
      <div className="space-y-5">
        <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID or street..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="All">All Statuses</option>
            {COMPLAINT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="All">All Categories</option>
            {DEFAULT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={area}
            onChange={(e) => setArea(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="All">All Bengaluru Areas</option>
            {BANGALORE_AREAS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>

          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="All">All Priorities</option>
            {COMPLAINT_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p} Priority
              </option>
            ))}
          </select>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {loading ? (
            <div className="p-8 space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-12 bg-slate-100 rounded animate-pulse" />
              ))}
            </div>
          ) : complaints.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-600">
              No complaints match your filter selection.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-6">ID</th>
                    <th className="py-3 px-4">Grievance &amp; Address</th>
                    <th className="py-3 px-4">Citizen</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">SLA Due</th>
                    <th className="py-3 px-6 text-right">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {complaints.map((c) => {
                    const isOverdue =
                      new Date(c.dueAt).getTime() < Date.now() &&
                      c.status !== 'Resolved' &&
                      c.status !== 'Rejected';

                    return (
                      <tr key={c._id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 px-6 font-mono text-xs font-semibold text-[#0B1F3A] whitespace-nowrap">
                          {c.complaintId}
                        </td>
                        <td className="py-3.5 px-4 max-w-xs">
                          <p className="font-medium text-slate-900 truncate">{c.title}</p>
                          <p className="text-xs text-slate-500">
                            {c.area} · {c.location}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {c.citizenId?.name}
                        </td>
                        <td className="py-3.5 px-4">
                          <PriorityText priority={c.priority} />
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusLabel status={c.status} />
                        </td>
                        <td
                          className={`py-3.5 px-4 font-mono text-xs tabular-nums whitespace-nowrap ${
                            isOverdue ? 'text-red-700 font-semibold' : 'text-slate-500'
                          }`}
                        >
                          {new Date(c.dueAt).toLocaleDateString('en-IN')}
                          {isOverdue ? ' (Overdue)' : ''}
                        </td>
                        <td className="py-3.5 px-6 text-right whitespace-nowrap">
                          <Link
                            to={`/complaints/${c._id}`}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-slate-900 rounded-md"
                          >
                            Update
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
