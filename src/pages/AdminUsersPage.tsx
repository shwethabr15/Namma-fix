import React, { useCallback, useEffect, useState } from 'react';
import { Search, ShieldCheck, Trash2, UserCheck, UserPlus, UserX } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { BANGALORE_AREAS } from '../constants/bangalore';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { api, extractErrorMessage } from '../services/api';
import { DepartmentRef, User, UserRole } from '../types';

export function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [users, setUsers] = useState<User[]>([]);
  const [departments, setDepartments] = useState<DepartmentRef[]>([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('All');
  const [search, setSearch] = useState('');

  // Create Official/Admin/Citizen modal state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<UserRole>('official');
  const [departmentId, setDepartmentId] = useState('');
  const [wardArea, setWardArea] = useState<string>('Indiranagar');
  const [creating, setCreating] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (roleFilter !== 'All') params.set('role', roleFilter);
      if (search.trim()) params.set('search', search.trim());

      const [usersRes, deptRes] = await Promise.all([
        api.get<{ users: User[] }>(`/users?${params.toString()}`),
        api.get<{ departments: DepartmentRef[] }>('/departments'),
      ]);

      setUsers(usersRes.data.users || []);
      const depts = deptRes.data.departments || [];
      setDepartments(depts);
      if (!departmentId && depts.length > 0) {
        setDepartmentId(depts[0]._id);
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load users.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [roleFilter, search, departmentId, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await api.post('/users', {
        name: name.trim(),
        email: email.trim(),
        password,
        phone: phone.trim(),
        role,
        department: role === 'official' ? departmentId : null,
        wardArea,
      });
      showToast(`Created ${role} account for ${name}`, 'success');
      setShowCreateForm(false);
      setName('');
      setEmail('');
      setPassword('');
      setPhone('');
      loadData();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not create user.'), 'error');
    } finally {
      setCreating(false);
    }
  };

  const toggleActive = async (target: User) => {
    try {
      await api.put(`/users/${target._id}`, { isActive: !target.isActive });
      showToast(
        `${target.name} ${target.isActive ? 'deactivated' : 'reactivated'}`,
        'success'
      );
      loadData();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not update account status.'), 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/users/${deleteTarget._id}`);
      showToast(`Deleted account ${deleteTarget.email}`, 'success');
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to delete user.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout
      title="User & Role Management"
      breadcrumb="Admin Portal / Accounts & Officials"
      action={
        <button
          type="button"
          onClick={() => setShowCreateForm((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg whitespace-nowrap"
        >
          <UserPlus className="w-4 h-4" />
          <span>{showCreateForm ? 'Close Form' : 'Create Official / User'}</span>
        </button>
      }
    >
      <div className="space-y-6">
        {showCreateForm && (
          <form
            onSubmit={handleCreateUser}
            className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
          >
            <h2 className="text-base font-bold text-[#0B1F3A]">
              Provision New Official or User Account
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Officer name"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="officer@nammafix.in"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Initial Password (min 8 chars)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="official">Government Official</option>
                  <option value="citizen">Citizen</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>

              {role === 'official' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Department
                  </label>
                  <select
                    required
                    value={departmentId}
                    onChange={(e) => setDepartmentId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {departments.map((d) => (
                      <option key={d._id} value={d._id}>
                        {d.departmentName}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98450..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Ward Area</label>
                <select
                  value={wardArea}
                  onChange={(e) => setWardArea(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {BANGALORE_AREAS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="px-5 py-2 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-slate-900 rounded-lg disabled:opacity-60"
              >
                {creating ? 'Creating...' : 'Create Account'}
              </button>
            </div>
          </form>
        )}

        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {['All', 'citizen', 'official', 'admin'].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize ${
                  roleFilter === r
                    ? 'bg-white text-[#0B1F3A] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {r === 'All' ? 'All Roles' : `${r}s`}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, or area..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {loading ? (
            <div className="p-8 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-12 bg-slate-100 rounded animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-6">User</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Department / Ward</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {users.map((u) => {
                    const isSelf = currentUser?._id === u._id;
                    return (
                      <tr key={u._id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 px-6">
                          <p className="font-semibold text-slate-900">{u.name}</p>
                          <p className="text-xs text-slate-500">{u.email}</p>
                        </td>
                        <td className="py-3.5 px-4 text-xs font-medium capitalize text-[#0B1F3A]">
                          <span className="inline-flex items-center gap-1">
                            {u.role === 'admin' && <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />}
                            {u.role}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600">
                          {u.department?.departmentName || u.wardArea || '—'}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-semibold">
                          {u.isActive ? (
                            <span className="text-emerald-700">Active</span>
                          ) : (
                            <span className="text-red-700">Deactivated</span>
                          )}
                        </td>
                        <td className="py-3.5 px-6 text-right whitespace-nowrap">
                          {!isSelf && (
                            <div className="inline-flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => toggleActive(u)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-[#0B1F3A]"
                              >
                                {u.isActive ? (
                                  <>
                                    <UserX className="w-3.5 h-3.5 text-amber-700" />
                                    <span>Deactivate</span>
                                  </>
                                ) : (
                                  <>
                                    <UserCheck className="w-3.5 h-3.5 text-emerald-700" />
                                    <span>Activate</span>
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(u)}
                                className="text-slate-400 hover:text-red-700"
                                aria-label={`Delete ${u.name}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete User Account?"
        description={`Permanently delete ${deleteTarget?.name} (${deleteTarget?.email}) from the system?`}
        confirmLabel="Delete Account"
        destructive
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </DashboardLayout>
  );
}
