import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ImagePlus, Trash2 } from 'lucide-react';
import {
  BANGALORE_AREAS,
  COMPLAINT_PRIORITIES,
  DEFAULT_CATEGORIES,
} from '../constants/bangalore';
import { useToast } from '../context/ToastContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { api, extractErrorMessage } from '../services/api';
import { CategoryItem, Complaint, ComplaintPriority } from '../types';

export function SubmitComplaintPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [categories, setCategories] = useState<string[]>([...DEFAULT_CATEGORIES]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>(DEFAULT_CATEGORIES[0]);
  const [priority, setPriority] = useState<ComplaintPriority>('Medium');
  const [area, setArea] = useState<string>(BANGALORE_AREAS[0]);
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get<{ categories: CategoryItem[] }>('/categories')
      .then((res) => {
        const active = (res.data.categories || []).filter((c) => c.isActive).map((c) => c.name);
        if (active.length > 0) {
          setCategories(active);
          setCategory(active[0]);
        }
      })
      .catch(() => {
        // Fallback to default categories
      });
  }, []);

  useEffect(() => {
    return () => {
      previews.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [previews]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    if (selected.length === 0) return;

    const combined = [...files, ...selected].slice(0, 5);
    previews.forEach((url) => URL.revokeObjectURL(url));

    setFiles(combined);
    setPreviews(combined.map((f) => URL.createObjectURL(f)));
    e.target.value = '';
  };

  const removeFile = (index: number) => {
    URL.revokeObjectURL(previews[index]);
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('category', category);
      formData.append('priority', priority);
      formData.append('area', area);
      formData.append('location', location.trim());
      formData.append('description', description.trim());
      files.forEach((file) => formData.append('images', file));

      const res = await api.post<{ complaint: Complaint }>('/complaints', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      showToast(
        `Complaint ${res.data.complaint.complaintId} submitted successfully`,
        'success'
      );
      navigate(`/complaints/${res.data.complaint._id}`);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not submit complaint. Please verify fields.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Submit Civic Complaint"
      breadcrumb="Citizen Portal / New Grievance"
    >
      <div className="max-w-3xl bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="mb-6 pb-4 border-b border-slate-200">
          <h2 className="text-lg font-bold text-[#0B1F3A]">Report an Issue in Bengaluru</h2>
          <p className="mt-1 text-sm text-slate-600">
            Provide accurate street landmarks and photos so the assigned municipal department can
            locate and resolve the issue quickly.
          </p>
        </div>

        {error && (
          <div className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Complaint Title
            </label>
            <input
              type="text"
              required
              minLength={5}
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Deep pothole near 100 Feet Road junction"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Civic Issue Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Urgency / Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as ComplaintPriority)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {COMPLAINT_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Bengaluru Area / Neighborhood
              </label>
              <select
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {BANGALORE_AREAS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Street Address &amp; Landmark
              </label>
              <input
                type="text"
                required
                minLength={4}
                maxLength={250}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. 12th Main, opposite Metro Pillar 65"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Detailed Description
            </label>
            <textarea
              required
              minLength={10}
              maxLength={3000}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the severity, traffic/safety impact, and how long the issue has persisted..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Supporting Photographs (Optional · JPG, PNG, WEBP · Max 5 files, 5MB each)
            </label>
            <label className="flex flex-col items-center justify-center border border-dashed border-slate-300 rounded-xl p-6 bg-slate-50 hover:bg-slate-100/70 cursor-pointer transition-colors">
              <ImagePlus className="w-6 h-6 text-slate-500 mb-2" />
              <span className="text-sm font-medium text-slate-700">
                Click to select complaint photographs
              </span>
              <span className="text-xs text-slate-500 mt-1">
                {files.length} / 5 images attached
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            {previews.length > 0 && (
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-5 gap-3">
                {previews.map((src, idx) => (
                  <div
                    key={src}
                    className="relative rounded-lg overflow-hidden border border-slate-200 aspect-square bg-slate-100"
                  >
                    <img src={src} alt={`Attachment ${idx + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeFile(idx)}
                      className="absolute top-1.5 right-1.5 p-1 bg-slate-900/80 text-white rounded-md hover:bg-red-700"
                      aria-label="Remove image"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors disabled:opacity-60"
            >
              <span>{submitting ? 'Submitting...' : 'Submit Grievance'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
