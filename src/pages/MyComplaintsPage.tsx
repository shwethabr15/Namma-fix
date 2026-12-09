import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FilePlus2, Search, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PriorityText, StatusLabel } from '../components/StatusLabel';
import { COMPLAINT_STATUSES } from '../constants/bangalore';
import { useToast } from '../context/ToastContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { api, extractErrorMessage } from '../services/api';
import { Complaint } from '../types';

export function MyComplaintsPage() {
  const { showToast } = useToast();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Complaint | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'All') params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());
      const res = await api.get<{ complaints: Complaint[] }>(`/complaints?${params.toString()}`);
      setComplaints(res.data.complaints || []);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to fetch complaints.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, showToast]);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/complaints/${deleteTarget._id}`);
      showToast(`Complaint ${deleteTarget.complaintId} withdrawn`, 'success');
      setDeleteTarget(null);
      loadComplaints();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to withdraw complaint.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout
      title="My Complaints"
      breadcrumb="Citizen Portal / Complaint History"
      action={
        <Link
          to="/citizen/submit"
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg whitespace-nowrap"
        >
          <FilePlus2 className="w-4 h-4" />
          <span>New Complaint</span>
        </Link>
      }
    >
      <div className="space-y-5">
        {/* Filter & Search Bar */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {['All', ...COMPLAINT_STATUSES].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-white text-[#0B1F3A] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, title, or area..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
        </div>

        {/* Complaints Table */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {loading ? (
            <div className="p-8 space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-12 bg-slate-100 rounded animate-pulse" />
              ))}
            </div>
          ) : complaints.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm text-slate-600">No complaints match your current filter.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-6">ID</th>
                    <th className="py-3 px-4">Grievance &amp; Ward</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {complaints.map((c) => (
                    <tr key={c._id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-6 font-mono text-xs font-semibold text-[#0B1F3A] whitespace-nowrap">
                        <Link to={`/complaints/${c._id}`} className="hover:underline">
                          {c.complaintId}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4 max-w-sm">
                        <Link
                          to={`/complaints/${c._id}`}
                          className="font-medium text-slate-900 hover:text-emerald-700 block truncate"
                        >
                          {c.title}
                        </Link>
                        <span className="text-xs text-slate-500">
                          {c.category} · {c.area}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {c.assignedDepartment?.departmentName || 'Pending Routing'}
                      </td>
                      <td className="py-3.5 px-4">
                        <PriorityText priority={c.priority} />
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusLabel status={c.status} />
                      </td>
                      <td className="py-3.5 px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-3">
                          <Link
                            to={`/complaints/${c._id}`}
                            className="text-xs font-semibold text-[#0B1F3A] hover:underline"
                          >
                            Track
                          </Link>
                          {c.status === 'Submitted' && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(c)}
                              className="text-slate-400 hover:text-red-700"
                              title="Withdraw complaint"
                              aria-label={`Withdraw ${c.complaintId}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Withdraw Submitted Complaint?"
        description={`Are you sure you want to permanently withdraw ${deleteTarget?.complaintId}? This action cannot be undone.`}
        confirmLabel="Withdraw Complaint"
        destructive
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </DashboardLayout>
  );
}
