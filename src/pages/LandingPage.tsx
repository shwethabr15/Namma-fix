import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  FileSearch,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { getHomeRouteForRole } from '../components/ProtectedRoute';
import { DEFAULT_CATEGORIES } from '../constants/bangalore';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { DepartmentRef } from '../types';

interface PublicSummary {
  totalComplaints: number;
  resolvedComplaints: number;
  activeDepartments: number;
  resolutionRate: number;
  topAreas: Array<{ area: string; count: number }>;
}

export function LandingPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<PublicSummary | null>(null);
  const [departments, setDepartments] = useState<DepartmentRef[]>([]);

  useEffect(() => {
    api
      .get<PublicSummary>('/analytics/public-summary')
      .then((res) => setSummary(res.data))
      .catch(() => setSummary(null));

    api
      .get<{ departments: DepartmentRef[] }>('/departments')
      .then((res) => setDepartments(res.data.departments || []))
      .catch(() => setDepartments([]));
  }, []);

  const primaryHref = user ? getHomeRouteForRole(user.role) : '/citizen/submit';
  const primaryLabel = user ? 'Open Dashboard' : 'Report an Issue';

  return (
    <div className="min-h-screen bg-[#F4F8FC] text-slate-900 flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <Link to="/" className="focus:outline-none">
            <BrandLogo variant="light" />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a
              href="#categories"
              className="hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0"
            >
              Civic Issues
            </a>
            <a
              href="#workflow"
              className="hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0"
            >
              Workflow
            </a>
            <a
              href="#departments"
              className="hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0"
            >
              Departments
            </a>
            {user ? (
              <Link
                to={getHomeRouteForRole(user.role)}
                className="hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0"
              >
                Dashboard
              </Link>
            ) : (
              <Link
                to="/login"
                className="hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </Link>
            )}
          </nav>

          <div className="shrink-0">
            <Link
              to={primaryHref}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <span>{primaryLabel}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium tracking-wide text-emerald-800 mb-3">
                Bengaluru Civic Grievance &amp; Ward Resolution Portal
              </p>
              <h1
                className="font-display font-bold tracking-tight text-[#0B1F3A] leading-[1.1]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
              >
                Your City. Your Voice. Our Responsibility.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Report potholes, water leaks, drainage blockages, waste black-spots, and broken
                streetlights across Bengaluru with direct departmental routing and transparent stage
                tracking.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to={user ? getHomeRouteForRole(user.role) : '/register'}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-slate-900 rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>{user ? 'Go to Workspace' : 'Register as Citizen'}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </Link>
                {!user && (
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#0B1F3A] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <span>Official &amp; Admin Sign In</span>
                  </Link>
                )}
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] lg:min-h-[380px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100 relative">
                <img
                  src="/src/assets/images/hero_bangalore_civic_1796311878863.jpg"
                  alt="Bengaluru tree-lined civic avenue and Vidhana Soudha morning skyline"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent p-5 text-white">
                  <p className="text-xs font-mono text-emerald-300">
                    BENGALURU MUNICIPAL COVERAGE
                  </p>
                  <p className="text-sm font-medium mt-0.5">
                    Connecting residents with BBMP, BWSSB, BESCOM, and Lake Restoration teams
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Live MongoDB KPI Strip below Hero Split */}
          <div className="mt-10 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="text-xs font-medium text-slate-500">Complaints Logged</p>
              <p className="mt-1 text-2xl sm:text-3xl font-display font-bold text-[#0B1F3A] font-mono tabular-nums">
                {summary ? summary.totalComplaints : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Issues Resolved</p>
              <p className="mt-1 text-2xl sm:text-3xl font-display font-bold text-emerald-700 font-mono tabular-nums">
                {summary ? summary.resolvedComplaints : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Resolution Rate</p>
              <p className="mt-1 text-2xl sm:text-3xl font-display font-bold text-[#0B1F3A] font-mono tabular-nums">
                {summary ? `${summary.resolutionRate}%` : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Active Municipal Wings</p>
              <p className="mt-1 text-2xl sm:text-3xl font-display font-bold text-[#0B1F3A] font-mono tabular-nums">
                {summary ? summary.activeDepartments : '—'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Civic Field Operations Bento */}
      <section id="categories" className="py-14 lg:py-20 max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold text-emerald-800">01. Urban Issue Coverage</p>
          <h2 className="mt-2 text-2xl sm:text-3xl font-display font-bold text-[#0B1F3A] tracking-tight">
            Eight Critical Civic Categories Across Bengaluru Wards
          </h2>
          <p className="mt-2 text-slate-600">
            Every grievance is categorized with ward coordinates, SLA deadlines, and photographic
            evidence so field engineers can act without guesswork.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col sm:flex-row">
            <div className="sm:w-1/2 min-h-[220px] bg-slate-100">
              <img
                src="/src/assets/images/civic_road_maintenance_1796311880944.jpg"
                alt="Municipal road engineering crew inspecting repaired urban pavement"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="sm:w-1/2 p-6 flex flex-col justify-between">
              <div>
                <p className="text-xs font-mono text-slate-500">01 · ROADS &amp; MOBILITY</p>
                <h3 className="mt-2 text-lg font-bold text-[#0B1F3A]">
                  Potholes, Carriageways &amp; Pedestrian Footpaths
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Direct escalation to BBMP Road Infrastructure engineers with ward-level
                  prioritization from Indiranagar to Electronic City.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 text-xs text-slate-500">
                48–72 hour SLA target · Photographic verification on closure
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <div className="h-44 bg-slate-100">
              <img
                src="/src/assets/images/civic_waste_sanitation_1796311881068.jpg"
                alt="Clean Bengaluru residential street with segregated civic waste bins"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between">
              <div>
                <p className="text-xs font-mono text-slate-500">02 · SANITATION</p>
                <h3 className="mt-1.5 text-lg font-bold text-[#0B1F3A]">
                  Solid Waste &amp; Public Restrooms
                </h3>
                <p className="mt-2 text-sm text-slate-600">
                  Rapid black-spot clearance and municipal e-toilet upkeep across commercial hubs.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <div className="h-44 bg-slate-100">
              <img
                src="/src/assets/images/civic_lake_restoration_1796311880046.jpg"
                alt="Restored urban lake promenade in Bangalore at sunrise"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between">
              <div>
                <p className="text-xs font-mono text-slate-500">03 · WATER &amp; LAKES</p>
                <h3 className="mt-1.5 text-lg font-bold text-[#0B1F3A]">
                  Water Leaks, Drains &amp; Lake Protection
                </h3>
                <p className="mt-2 text-sm text-slate-600">
                  Monitor Cauvery line leaks, choked stormwater drains, and lake inlet pollution.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <p className="text-xs font-mono text-slate-500">04 · ALL SUPPORTED CATEGORIES</p>
              <h3 className="mt-2 text-lg font-bold text-[#0B1F3A]">
                Structured Intake Directory
              </h3>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
                {DEFAULT_CATEGORIES.map((cat, idx) => (
                  <div
                    key={cat}
                    className="flex items-center gap-3 py-2 border-b border-slate-100 text-sm text-slate-700"
                  >
                    <span className="font-mono text-xs text-emerald-700 font-semibold">
                      0{idx + 1}
                    </span>
                    <span>{cat}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Workflow Section */}
      <section id="workflow" className="bg-white border-y border-slate-200 py-14 lg:py-20">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold text-emerald-800">02. Accountability Pipeline</p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-display font-bold text-[#0B1F3A] tracking-tight">
              From Citizen Report to Verified Field Closure
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="p-6 rounded-xl border border-slate-200 bg-[#F4F8FC]">
              <MapPin className="w-5 h-5 text-[#0B1F3A]" />
              <h3 className="mt-4 text-base font-bold text-[#0B1F3A]">01. Submit &amp; Pin</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Citizens log area details, priority, and site photographs to generate a unique{' '}
                <span className="font-mono text-xs">NMF</span> tracking ID.
              </p>
            </div>
            <div className="p-6 rounded-xl border border-slate-200 bg-[#F4F8FC]">
              <FileSearch className="w-5 h-5 text-[#0B1F3A]" />
              <h3 className="mt-4 text-base font-bold text-[#0B1F3A]">02. Triage &amp; Route</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Complaints automatically match responsible civic agencies and are assigned by admins
                to ward officials.
              </p>
            </div>
            <div className="p-6 rounded-xl border border-slate-200 bg-[#F4F8FC]">
              <ClipboardCheck className="w-5 h-5 text-[#0B1F3A]" />
              <h3 className="mt-4 text-base font-bold text-[#0B1F3A]">03. Field Action</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Officials acknowledge, update work-in-progress remarks, and trigger instant citizen
                notifications.
              </p>
            </div>
            <div className="p-6 rounded-xl border border-slate-200 bg-[#F4F8FC]">
              <CheckCircle2 className="w-5 h-5 text-emerald-700" />
              <h3 className="mt-4 text-base font-bold text-[#0B1F3A]">04. Proof of Closure</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Resolution photos and timestamps are archived permanently for citywide SLA
                analytics.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Departments Section */}
      <section id="departments" className="py-14 lg:py-20 max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold text-emerald-800">03. Municipal Agencies</p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-display font-bold text-[#0B1F3A] tracking-tight">
              Participating Civic Departments
            </h2>
          </div>
          <Link
            to="/login"
            className="text-sm font-semibold text-emerald-800 hover:text-emerald-900 whitespace-nowrap"
          >
            Official Portal Access &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {departments.map((dept) => (
            <div
              key={dept._id}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs font-mono text-slate-500">
                  <span>{dept.code}</span>
                  <span>{dept.stats?.resolved ?? 0} Resolved</span>
                </div>
                <h3 className="mt-2 text-base font-bold text-[#0B1F3A] flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>{dept.departmentName}</span>
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{dept.description}</p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-100 text-xs text-slate-500">
                {(dept.categories || []).join(' · ') || 'General Civic Operations'}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="mt-auto bg-[#0B1F3A] text-slate-300 border-t border-slate-800">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <BrandLogo variant="dark" size="sm" />
            <p className="mt-2 text-xs text-slate-400">
              NammaFix – Bangalore Civic Issue Management System · Your City. Your Voice. Our
              Responsibility.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-300">
            <Link to="/register" className="hover:text-white transition-colors">
              Citizen Registration
            </Link>
            <Link to="/login" className="hover:text-white transition-colors">
              Portal Login
            </Link>
            <span className="inline-flex items-center gap-1.5 text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Role-Protected Civic Registry
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
