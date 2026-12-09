import React, { useCallback, useEffect, useState } from 'react';
import { Building2, Plus, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useToast } from '../context/ToastContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { api, extractErrorMessage } from '../services/api';
import { CategoryItem, DepartmentRef } from '../types';

export function AdminDepartmentsPage() {
  const { showToast } = useToast();
  const [departments, setDepartments] = useState<DepartmentRef[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  // New Department Form
  const [deptName, setDeptName] = useState('');
  const [deptCode, setDeptCode] = useState('');
  const [deptDesc, setDeptDesc] = useState('');
  const [creatingDept, setCreatingDept] = useState(false);

  // New Category Form
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catDeptId, setCatDeptId] = useState('');
  const [catSla, setCatSla] = useState(48);
  const [creatingCat, setCreatingCat] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<{
    type: 'department' | 'category';
    id: string;
    label: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [deptRes, catRes] = await Promise.all([
        api.get<{ departments: DepartmentRef[] }>('/departments'),
        api.get<{ categories: CategoryItem[] }>('/categories'),
      ]);
      const depts = deptRes.data.departments || [];
      setDepartments(depts);
      setCategories(catRes.data.categories || []);
      if (!catDeptId && depts.length > 0) setCatDeptId(depts[0]._id);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load departments and categories.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [catDeptId, showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreateDept = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingDept(true);
    try {
      await api.post('/departments', {
        departmentName: deptName.trim(),
        code: deptCode.trim().toUpperCase(),
        description: deptDesc.trim(),
      });
      showToast('Municipal department created', 'success');
      setDeptName('');
      setDeptCode('');
      setDeptDesc('');
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to create department.'), 'error');
    } finally {
      setCreatingDept(false);
    }
  };

  const handleCreateCat = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingCat(true);
    try {
      await api.post('/categories', {
        name: catName.trim(),
        description: catDesc.trim(),
        defaultDepartment: catDeptId || null,
        slaHours: Number(catSla) || 48,
      });
      showToast('Civic category added', 'success');
      setCatName('');
      setCatDesc('');
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to create category.'), 'error');
    } finally {
      setCreatingCat(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const endpoint =
        deleteTarget.type === 'department'
          ? `/departments/${deleteTarget.id}`
          : `/categories/${deleteTarget.id}`;
      await api.delete(endpoint);
      showToast(`${deleteTarget.label} removed`, 'success');
      setDeleteTarget(null);
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Deletion blocked or failed.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout
      title="Departments & Civic Categories"
      breadcrumb="Admin Portal / Organizational Structure"
    >
      <div className="space-y-8">
        {/* Departments Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateDept}
            className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-4 h-fit"
          >
            <h2 className="text-base font-bold text-[#0B1F3A] flex items-center gap-2">
              <Building2 className="w-4 h-4 text-emerald-700" />
              <span>Add Municipal Department</span>
            </h2>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Department Name
              </label>
              <input
                type="text"
                required
                value={deptName}
                onChange={(e) => setDeptName(e.target.value)}
                placeholder="e.g. BBMP Storm Water Cell"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Short Code
              </label>
              <input
                type="text"
                required
                value={deptCode}
                onChange={(e) => setDeptCode(e.target.value)}
                placeholder="e.g. BBMP-SWD"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mandate Description
              </label>
              <textarea
                rows={3}
                value={deptDesc}
                onChange={(e) => setDeptDesc(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <button
              type="submit"
              disabled={creatingDept}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-slate-900 rounded-lg disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              <span>{creatingDept ? 'Saving...' : 'Create Department'}</span>
            </button>
          </form>

          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h3 className="text-base font-bold text-[#0B1F3A]">Active Departments</h3>
            </div>
            {loading ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-14 bg-slate-100 rounded animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {departments.map((d) => (
                  <div
                    key={d._id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs font-mono text-slate-500">
                        <span className="font-semibold text-emerald-700">{d.code}</span>
                        <span aria-hidden="true">·</span>
                        <span>{d.officials?.length ?? 0} officials</span>
                        <span aria-hidden="true">·</span>
                        <span>{d.stats?.total ?? 0} complaints</span>
                      </div>
                      <p className="text-sm font-bold text-slate-900">{d.departmentName}</p>
                      <p className="text-xs text-slate-600">{d.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteTarget({
                          type: 'department',
                          id: d._id,
                          label: d.departmentName,
                        })
                      }
                      className="text-slate-400 hover:text-red-700 self-end sm:self-center"
                      aria-label={`Delete ${d.departmentName}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Categories Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateCat}
            className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-4 h-fit"
          >
            <h2 className="text-base font-bold text-[#0B1F3A]">Add Complaint Category</h2>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Category Name
              </label>
              <input
                type="text"
                required
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="e.g. Fallen Tree Obstruction"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Default Department
              </label>
              <select
                value={catDeptId}
                onChange={(e) => setCatDeptId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="">Manual admin assignment</option>
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.departmentName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Target SLA Resolution (Hours)
              </label>
              <input
                type="number"
                min={4}
                max={720}
                value={catSla}
                onChange={(e) => setCatSla(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
              <input
                type="text"
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <button
              type="submit"
              disabled={creatingCat}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              <span>{creatingCat ? 'Adding...' : 'Add Category'}</span>
            </button>
          </form>

          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h3 className="text-base font-bold text-[#0B1F3A]">Configured Civic Categories</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-6">Category</th>
                    <th className="py-3 px-4">Default Agency</th>
                    <th className="py-3 px-4">SLA Target</th>
                    <th className="py-3 px-6 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {categories.map((cat) => (
                    <tr key={cat._id}>
                      <td className="py-3.5 px-6">
                        <p className="font-semibold text-slate-900">{cat.name}</p>
                        <p className="text-xs text-slate-500">{cat.description}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-700">
                        {cat.defaultDepartment?.departmentName || 'Manual'}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-700 tabular-nums">
                        {cat.slaHours} hrs
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTarget({
                              type: 'category',
                              id: cat._id,
                              label: cat.name,
                            })
                          }
                          className="text-slate-400 hover:text-red-700"
                          aria-label={`Remove ${cat.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Remove ${deleteTarget?.type === 'department' ? 'Department' : 'Category'}?`}
        description={`Confirm removal of "${deleteTarget?.label}" from active configuration.`}
        confirmLabel="Remove"
        destructive
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </DashboardLayout>
  );
}
