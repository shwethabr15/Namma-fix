import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  ImagePlus,
  MapPin,
  Pencil,
  UserCheck,
} from 'lucide-react';
import { ComplaintTimeline } from '../components/ComplaintTimeline';
import { PriorityText, StatusLabel } from '../components/StatusLabel';
import { BANGALORE_AREAS, COMPLAINT_PRIORITIES } from '../constants/bangalore';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { api, extractErrorMessage, getAssetUrl } from '../services/api';
import { Complaint, ComplaintPriority, ComplaintStatus, DepartmentRef, User } from '../types';

export function ComplaintDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [loading, setLoading] = useState(true);
  const [departments, setDepartments] = useState<DepartmentRef[]>([]);
  const [officials, setOfficials] = useState<User[]>([]);

  // Admin assignment state
  const [assignDeptId, setAssignDeptId] = useState('');
  const [assignOfficialId, setAssignOfficialId] = useState('');
  const [assignRemark, setAssignRemark] = useState('');
  const [assigning, setAssigning] = useState(false);

  // Official / Admin status update state
  const [nextStatus, setNextStatus] = useState<ComplaintStatus>('Acknowledged');
  const [statusRemark, setStatusRemark] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [evidenceFiles, setEvidenceFiles] = useState<File[]>([]);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Citizen edit state (only when status === 'Submitted')
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editArea, setEditArea] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editPriority, setEditPriority] = useState<ComplaintPriority>('Medium');
  const [savingEdit, setSavingEdit] = useState(false);

  const loadComplaint = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await api.get<{ complaint: Complaint }>(`/complaints/${id}`);
      const c = res.data.complaint;
      setComplaint(c);
      setEditTitle(c.title);
      setEditDescription(c.description);
      setEditArea(c.area);
      setEditLocation(c.location);
      setEditPriority(c.priority);
      setAssignDeptId(c.assignedDepartment?._id || '');
      setAssignOfficialId(c.assignedOfficial?._id || '');
      if (c.status === 'Submitted') setNextStatus('Acknowledged');
      else if (c.status === 'Acknowledged' || c.status === 'Assigned') setNextStatus('In Progress');
      else if (c.status === 'In Progress') setNextStatus('Resolved');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not load complaint details.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    loadComplaint();
  }, [loadComplaint]);

  useEffect(() => {
    if (user?.role === 'admin') {
      api
        .get<{ departments: DepartmentRef[] }>('/departments')
        .then((res) => setDepartments(res.data.departments || []))
        .catch(() => setDepartments([]));

      api
        .get<{ users: User[] }>('/users?role=official&isActive=true')
        .then((res) => setOfficials(res.data.users || []))
        .catch(() => setOfficials([]));
    }
  }, [user?.role]);

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaint || !assignDeptId) return;
    setAssigning(true);
    try {
      const res = await api.patch<{ complaint: Complaint }>(`/complaints/${complaint._id}/assign`, {
        departmentId: assignDeptId,
        officialId: assignOfficialId || null,
        remark: assignRemark.trim() || undefined,
      });
      setComplaint(res.data.complaint);
      setAssignRemark('');
      showToast('Complaint department assignment updated', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Assignment failed.'), 'error');
    } finally {
      setAssigning(false);
    }
  };

  const handleStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaint) return;
    setUpdatingStatus(true);
    try {
      const formData = new FormData();
      formData.append('status', nextStatus);
      formData.append('remark', statusRemark.trim());
      if (nextStatus === 'Rejected') {
        formData.append('rejectionReason', rejectionReason.trim());
      }
      evidenceFiles.forEach((f) => formData.append('evidence', f));

      const res = await api.patch<{ complaint: Complaint }>(
        `/complaints/${complaint._id}/status`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );
      setComplaint(res.data.complaint);
      setStatusRemark('');
      setRejectionReason('');
      setEvidenceFiles([]);
      showToast(`Status updated to ${nextStatus}`, 'success');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not update complaint status.'), 'error');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleCitizenEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaint) return;
    setSavingEdit(true);
    try {
      const res = await api.put<{ complaint: Complaint }>(`/complaints/${complaint._id}`, {
        title: editTitle.trim(),
        description: editDescription.trim(),
        area: editArea,
        location: editLocation.trim(),
        priority: editPriority,
      });
      setComplaint(res.data.complaint);
      setEditing(false);
      showToast('Complaint details updated', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not update complaint.'), 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const canManageStatus = user?.role === 'official' || user?.role === 'admin';
  const canCitizenEdit = user?.role === 'citizen' && complaint?.status === 'Submitted';
  const filteredOfficials = assignDeptId
    ? officials.filter((o) => !o.department || o.department._id === assignDeptId)
    : officials;

  return (
    <DashboardLayout
      title={complaint ? `Grievance ${complaint.complaintId}` : 'Complaint Details'}
      breadcrumb="Complaints / Tracking & Resolution"
      action={
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>
      }
    >
      {loading ? (
        <div className="space-y-4">
          <div className="h-44 bg-white border border-slate-200 rounded-xl animate-pulse" />
          <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
        </div>
      ) : !complaint ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-sm text-slate-600">
            Complaint record not found or you do not have permission to view it.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Primary Overview Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-5 border-b border-slate-200">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono font-semibold text-[#0B1F3A]">
                    {complaint.complaintId}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{complaint.category}</span>
                  <span aria-hidden="true">·</span>
                  <PriorityText priority={complaint.priority} />
                </div>
                <h2 className="text-xl font-display font-bold text-[#0B1F3A]">
                  {complaint.title}
                </h2>
              </div>
              <div className="shrink-0 flex items-center gap-3">
                {canCitizenEdit && (
                  <button
                    type="button"
                    onClick={() => setEditing((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] bg-slate-100 hover:bg-slate-200 rounded-lg"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>{editing ? 'Cancel Edit' : 'Edit Details'}</span>
                  </button>
                )}
                <StatusLabel status={complaint.status} />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-5">
              <div className="lg:col-span-8 space-y-5">
                {editing && canCitizenEdit ? (
                  <form
                    onSubmit={handleCitizenEdit}
                    className="p-4 rounded-xl border border-slate-200 bg-[#F4F8FC] space-y-4"
                  >
                    <h3 className="text-sm font-bold text-[#0B1F3A]">Edit Submitted Complaint</h3>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Title</label>
                      <input
                        type="text"
                        required
                        minLength={5}
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Area</label>
                        <select
                          value={editArea}
                          onChange={(e) => setEditArea(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                        >
                          {BANGALORE_AREAS.map((a) => (
                            <option key={a} value={a}>
                              {a}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Priority
                        </label>
                        <select
                          value={editPriority}
                          onChange={(e) => setEditPriority(e.target.value as ComplaintPriority)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                        >
                          {COMPLAINT_PRIORITIES.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Location
                        </label>
                        <input
                          type="text"
                          required
                          minLength={4}
                          value={editLocation}
                          onChange={(e) => setEditLocation(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Description
                      </label>
                      <textarea
                        rows={3}
                        required
                        minLength={10}
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={savingEdit}
                      className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg disabled:opacity-60"
                    >
                      {savingEdit ? 'Saving...' : 'Save Changes'}
                    </button>
                  </form>
                ) : (
                  <div>
                    <h3 className="text-xs font-semibold text-slate-500 mb-1.5">
                      Detailed Problem Statement
                    </h3>
                    <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-line">
                      {complaint.description}
                    </p>
                  </div>
                )}

                {complaint.status === 'Rejected' && complaint.rejectionReason && (
                  <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-900">
                    <p className="font-semibold">Rejection Reason</p>
                    <p className="mt-1">{complaint.rejectionReason}</p>
                  </div>
                )}

                {complaint.images.length > 0 && (
                  <div>
                    <h3 className="text-xs font-semibold text-slate-500 mb-2">
                      Citizen Submitted Photographs ({complaint.images.length})
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {complaint.images.map((img, idx) => (
                        <a
                          key={img}
                          href={getAssetUrl(img)}
                          target="_blank"
                          rel="noreferrer"
                          className="block rounded-lg overflow-hidden border border-slate-200 aspect-[4/3] bg-slate-100"
                        >
                          <img
                            src={getAssetUrl(img)}
                            alt={`Complaint evidence ${idx + 1}`}
                            className="w-full h-full object-cover hover:scale-105 transition-transform"
                          />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {complaint.resolutionEvidence.length > 0 && (
                  <div>
                    <h3 className="text-xs font-semibold text-emerald-800 mb-2 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Resolution Verification Photos ({complaint.resolutionEvidence.length})</span>
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {complaint.resolutionEvidence.map((img, idx) => (
                        <a
                          key={img}
                          href={getAssetUrl(img)}
                          target="_blank"
                          rel="noreferrer"
                          className="block rounded-lg overflow-hidden border border-emerald-200 aspect-[4/3] bg-slate-100"
                        >
                          <img
                            src={getAssetUrl(img)}
                            alt={`Resolution evidence ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Metadata Column */}
              <div className="lg:col-span-4 space-y-4 bg-[#F4F8FC] border border-slate-200 rounded-xl p-5">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#0B1F3A] mt-0.5 shrink-0" />
                  <div className="text-sm">
                    <p className="text-xs text-slate-500">Bengaluru Location</p>
                    <p className="font-semibold text-slate-900">{complaint.area}</p>
                    <p className="text-xs text-slate-600 mt-0.5">{complaint.location}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 pt-3 border-t border-slate-200">
                  <Building2 className="w-4 h-4 text-[#0B1F3A] mt-0.5 shrink-0" />
                  <div className="text-sm">
                    <p className="text-xs text-slate-500">Assigned Department</p>
                    <p className="font-semibold text-slate-900">
                      {complaint.assignedDepartment?.departmentName || 'Unassigned'}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 pt-3 border-t border-slate-200">
                  <UserCheck className="w-4 h-4 text-[#0B1F3A] mt-0.5 shrink-0" />
                  <div className="text-sm">
                    <p className="text-xs text-slate-500">Assigned Official</p>
                    <p className="font-semibold text-slate-900">
                      {complaint.assignedOfficial?.name || 'Pending official assignment'}
                    </p>
                    {complaint.assignedOfficial?.email && (
                      <p className="text-xs text-slate-500">{complaint.assignedOfficial.email}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3 pt-3 border-t border-slate-200">
                  <Calendar className="w-4 h-4 text-[#0B1F3A] mt-0.5 shrink-0" />
                  <div className="text-xs space-y-1 text-slate-600">
                    <p>
                      Submitted:{' '}
                      <span className="font-mono text-slate-900">
                        {new Date(complaint.createdAt).toLocaleString('en-IN', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </span>
                    </p>
                    <p>
                      SLA Target:{' '}
                      <span className="font-mono text-slate-900">
                        {new Date(complaint.dueAt).toLocaleDateString('en-IN')}
                      </span>
                    </p>
                    {complaint.resolvedAt && (
                      <p className="text-emerald-800 font-medium">
                        Resolved:{' '}
                        <span className="font-mono">
                          {new Date(complaint.resolvedAt).toLocaleDateString('en-IN')}
                        </span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 text-xs text-slate-600">
                  <p className="text-slate-500">Reported By</p>
                  <p className="font-semibold text-slate-900 mt-0.5">{complaint.citizenId.name}</p>
                  <p>{complaint.citizenId.email}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Visual Timeline */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="text-base font-bold text-[#0B1F3A] mb-4">
              Live Progress &amp; Verification Timeline
            </h3>
            <ComplaintTimeline currentStatus={complaint.status} remarks={complaint.remarks} />
          </div>

          {/* Management Panels for Officials and Admins */}
          {(canManageStatus || user?.role === 'admin') && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {user?.role === 'admin' && (
                <form
                  onSubmit={handleAssign}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                >
                  <div>
                    <h3 className="text-base font-bold text-[#0B1F3A]">
                      Department &amp; Official Assignment
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Route this grievance to a municipal wing and assign an officer
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Municipal Department
                    </label>
                    <select
                      required
                      value={assignDeptId}
                      onChange={(e) => {
                        setAssignDeptId(e.target.value);
                        setAssignOfficialId('');
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="">Select department</option>
                      {departments.map((d) => (
                        <option key={d._id} value={d._id}>
                          {d.departmentName} ({d.code})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Assigned Official (Optional)
                    </label>
                    <select
                      value={assignOfficialId}
                      onChange={(e) => setAssignOfficialId(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="">Department queue (unassigned officer)</option>
                      {filteredOfficials.map((off) => (
                        <option key={off._id} value={off._id}>
                          {off.name} ({off.wardArea || off.email})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Assignment Note
                    </label>
                    <input
                      type="text"
                      value={assignRemark}
                      onChange={(e) => setAssignRemark(e.target.value)}
                      placeholder="Optional routing instructions..."
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={assigning}
                    className="px-4 py-2 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-slate-900 rounded-lg disabled:opacity-60"
                  >
                    {assigning ? 'Assigning...' : 'Save Assignment'}
                  </button>
                </form>
              )}

              {canManageStatus && (
                <form
                  onSubmit={handleStatusUpdate}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                >
                  <div>
                    <h3 className="text-base font-bold text-[#0B1F3A]">
                      Update Complaint Status &amp; Evidence
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Updates notify the citizen immediately and are recorded in the audit trail
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      New Status
                    </label>
                    <select
                      value={nextStatus}
                      onChange={(e) => setNextStatus(e.target.value as ComplaintStatus)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="Acknowledged">Acknowledged</option>
                      <option value="Assigned">Assigned</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Resolved">Resolved</option>
                      <option value="Rejected">Rejected</option>
                    </select>
                  </div>

                  {nextStatus === 'Rejected' && (
                    <div>
                      <label className="block text-xs font-semibold text-red-700 mb-1">
                        Mandatory Rejection Reason
                      </label>
                      <input
                        type="text"
                        required
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        placeholder="State jurisdiction or verification reason for rejection"
                        className="w-full px-3 py-2 text-sm border border-red-300 rounded-lg"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Official Progress Remarks
                    </label>
                    <textarea
                      rows={3}
                      required={nextStatus !== 'Rejected'}
                      value={statusRemark}
                      onChange={(e) => setStatusRemark(e.target.value)}
                      placeholder="Enter field inspection notes, repair schedule, or closure summary..."
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Upload Resolution Proof Photos (Optional)
                    </label>
                    <label className="flex items-center gap-2 px-3 py-2 border border-dashed border-slate-300 rounded-lg text-xs text-slate-600 cursor-pointer hover:bg-slate-50">
                      <ImagePlus className="w-4 h-4 text-slate-500" />
                      <span>
                        {evidenceFiles.length > 0
                          ? `${evidenceFiles.length} file(s) selected`
                          : 'Attach completed repair photos (JPG/PNG/WEBP)'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        onChange={(e) => setEvidenceFiles(Array.from(e.target.files || []).slice(0, 5))}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={updatingStatus}
                    className="px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg disabled:opacity-60"
                  >
                    {updatingStatus ? 'Updating...' : 'Apply Status Update'}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
