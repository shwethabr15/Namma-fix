import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Building2,
  ClipboardList,
  FilePlus2,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { BrandLogo } from '../components/BrandLogo';

interface NavItem {
  label: string;
  to: string;
  icon: typeof LayoutDashboard;
}

export function DashboardLayout({
  title,
  breadcrumb,
  action,
  children,
}: {
  title: string;
  breadcrumb: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let active = true;
    api
      .get<{ unreadCount: number }>('/notifications')
      .then((res) => {
        if (active) setUnreadCount(res.data.unreadCount || 0);
      })
      .catch(() => {
        // Ignore silent badge refresh failure
      });
    return () => {
      active = false;
    };
  }, [title]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems: NavItem[] =
    user?.role === 'admin'
      ? [
          { label: 'Admin Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
          { label: 'All Complaints', to: '/admin/complaints', icon: ClipboardList },
          { label: 'User Management', to: '/admin/users', icon: Users },
          { label: 'Departments & Categories', to: '/admin/departments', icon: Building2 },
          { label: 'Analytics & Reports', to: '/admin/analytics', icon: BarChart3 },
          { label: 'Notifications', to: '/notifications', icon: Bell },
          { label: 'Profile Settings', to: '/profile', icon: Settings },
        ]
      : user?.role === 'official'
        ? [
            { label: 'Official Dashboard', to: '/official/dashboard', icon: LayoutDashboard },
            { label: 'Assigned Complaints', to: '/official/complaints', icon: ClipboardList },
            { label: 'Notifications', to: '/notifications', icon: Bell },
            { label: 'Profile Settings', to: '/profile', icon: Settings },
          ]
        : [
            { label: 'Citizen Dashboard', to: '/citizen/dashboard', icon: LayoutDashboard },
            { label: 'Submit Complaint', to: '/citizen/submit', icon: FilePlus2 },
            { label: 'My Complaints', to: '/citizen/complaints', icon: ClipboardList },
            { label: 'Notifications', to: '/notifications', icon: Bell },
            { label: 'Profile Settings', to: '/profile', icon: Settings },
          ];

  const roleLabel =
    user?.role === 'admin'
      ? 'System Administrator'
      : user?.role === 'official'
        ? user.department?.departmentName || 'Government Official'
        : 'Bengaluru Citizen';

  return (
    <div className="min-h-screen bg-[#F4F8FC] flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Dark Navy Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#0B1F3A] text-slate-200 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
          <Link to="/" className="focus:outline-none">
            <BrandLogo variant="dark" size="sm" />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-slate-300 hover:text-white p-1"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 py-4 border-b border-white/10">
          <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
          <p className="text-xs text-slate-300 truncate mt-0.5">{roleLabel}</p>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-emerald-700 text-white'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.to === '/notifications' && unreadCount > 0 && (
                  <span className="font-mono tabular-nums text-xs font-semibold text-emerald-300">
                    {unreadCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-1">
          <Link
            to="/"
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Public Portal Home</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-slate-300 hover:bg-red-900/40 hover:text-white transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-slate-500 truncate">{breadcrumb}</p>
              <h1 className="text-base sm:text-lg font-bold text-[#0B1F3A] truncate">{title}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {action}
            <Link
              to="/notifications"
              className="relative p-2 text-slate-600 hover:text-[#0B1F3A] rounded-lg hover:bg-slate-100 transition-colors"
              aria-label="View notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center text-[10px] font-mono font-semibold bg-emerald-700 text-white rounded-md">
                  {unreadCount}
                </span>
              )}
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
