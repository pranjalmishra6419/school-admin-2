import React, { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ShieldCheck,
  Users,
  GraduationCap,
  School,
  BookOpen,
  CalendarCheck,
  Clock,
  IndianRupee,
  Award,
  Library,
  Briefcase,
  Wallet,
  MessageSquareWarning,
  HeartHandshake,
  FileText,
  Bus,
  UserPlus,
  Bell,
  Boxes,
  Landmark,
  CalendarDays,
  BarChart3,
  Settings,
  Globe,
  History,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  QrCode,
  KeyRound,
  Lock,
} from 'lucide-react';
import Swal from 'sweetalert2';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { resolveMediaUrl, subscribeGlobalLoading } from '../api/client';
import { Input, Modal } from './UI';

export const NAV_GROUPS = [
  {
    id: 'core',
    label: 'Overview',
    icon: LayoutDashboard,
    items: [
      { to: '/', label: 'Dashboard', module: 'dashboard', icon: LayoutDashboard },
      { to: '/reports', label: 'Reports & Analytics', module: 'reports', icon: BarChart3 },
      { to: '/audit', label: 'Audit Logs', module: 'audit', icon: History },
    ],
  },
  {
    id: 'people',
    label: 'Users & People',
    icon: Users,
    items: [
      { to: '/users', label: 'Users & Roles', module: 'users', icon: ShieldCheck },
      { to: '/students', label: 'Students', module: 'students', icon: Users },
      { to: '/teachers', label: 'Teachers', module: 'teachers', icon: GraduationCap },
      { to: '/parents', label: 'Parents', module: 'parents', icon: HeartHandshake },
      { to: '/staff', label: 'Staff & Work', module: 'staff', icon: Briefcase },
    ],
  },
  {
    id: 'academics',
    label: 'Academics',
    icon: School,
    items: [
      { to: '/classes', label: 'Classes & Sections', module: 'classes', icon: School },
      { to: '/subjects', label: 'Subjects', module: 'subjects', icon: BookOpen },
      { to: '/attendance', label: 'Attendance', module: 'attendance', icon: CalendarCheck },
      { to: '/timetable', label: 'Timetable', module: 'timetable', icon: Clock },
      { to: '/exams', label: 'Exams & Results', module: 'exams', icon: Award },
      { to: '/homework', label: 'Homework', module: 'homework', icon: FileText },
    ],
  },
  {
    id: 'finance',
    label: 'Finance & Payroll',
    icon: IndianRupee,
    items: [
      { to: '/fees', label: 'Fee Management', module: 'fees', icon: IndianRupee },
      { to: '/payroll', label: 'Salary & Payroll', module: 'payroll', icon: Wallet },
      { to: '/accounts', label: 'Accounts & Expense', module: 'accounts', icon: Landmark },
    ],
  },
  {
    id: 'operations',
    label: 'Campus Ops',
    icon: Bus,
    items: [
      { to: '/admissions', label: 'Admissions', module: 'admissions', icon: UserPlus },
      { to: '/library', label: 'Library', module: 'library', icon: Library },
      { to: '/transport', label: 'Transport', module: 'transport', icon: Bus },
      { to: '/inventory', label: 'Inventory & Assets', module: 'inventory', icon: Boxes },
      { to: '/complaints', label: 'Complaints', module: 'complaints', icon: MessageSquareWarning },
    ],
  },
  {
    id: 'comms',
    label: 'Comms & Website',
    icon: Globe,
    items: [
      { to: '/notices', label: 'Notices & Alerts', module: 'notices', icon: Bell },
      { to: '/events', label: 'Events & Holidays', module: 'events', icon: CalendarDays },
      { to: '/website', label: 'Website CMS', module: 'website', icon: Globe },
      { to: '/settings', label: 'Settings', module: 'settings', icon: Settings },
    ],
  },
];

export default function Layout({ children }) {
  const { user, can, logout } = useAuth();
  const toast = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  // No group open by default; only what user opens stays open
  const [openGroups, setOpenGroups] = useState({});
  const [schoolInfo, setSchoolInfo] = useState({
    schoolLogo: '',
    schoolName: 'ERP Management',
    activeSessionName: '',
  });
  const [globalLoading, setGlobalLoading] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notices, setNotices] = useState([]);
  const [showCredDir, setShowCredDir] = useState(false);
  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwSaving, setPwSaving] = useState(false);
  const notifRef = useRef(null);

  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => subscribeGlobalLoading(setGlobalLoading), []);

  useEffect(() => {
    api
      .get('/public/site-data', { silentError: true })
      .then((res) => {
        if (res.data?.settings) {
          setSchoolInfo({
            schoolLogo: res.data.settings.schoolLogo || '',
            schoolName: res.data.settings.schoolName || 'ERP Management',
            activeSessionName: res.data.settings.activeSessionName || '',
          });
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (can('notices', 'view')) {
      api
        .get('/notices', { silentError: true })
        .then((res) => setNotices((res.data || []).slice(0, 6)))
        .catch(() => {});
    }
    if (user?.role === 'Super Admin') {
      api
        .get('/credentials-directory', { silentError: true })
        .then((res) => setShowCredDir(res.data?.enabled !== false))
        .catch(() => setShowCredDir(false));
    } else {
      setShowCredDir(false);
    }
  }, [user?.role]);

  useEffect(() => {
    const onToggle = (e) => setShowCredDir(Boolean(e.detail));
    window.addEventListener('erp:credentials-dir-changed', onToggle);
    return () => window.removeEventListener('erp:credentials-dir-changed', onToggle);
  }, []);

  useEffect(() => {
    const close = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const activeGroupObj = NAV_GROUPS.find((g) =>
    g.items.some((item) =>
      item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to)
    )
  );

  const visibleGroups = NAV_GROUPS.map((g) => ({
    ...g,
    items: g.items.filter((item) => {
      if (item.module === 'settings') return user?.role === 'Super Admin';
      return can(item.module, 'view');
    }),
  })).filter((g) => g.items.length > 0);

  const publicSiteUrl = import.meta.env.VITE_PUBLIC_SITE_URL || 'http://localhost:5174';

  const handleGroupClick = (group) => {
    if (!sidebarOpen) {
      if (group.items[0]) navigate(group.items[0].to);
      return;
    }
    setOpenGroups((prev) => ({
      ...prev,
      [group.id]: !prev[group.id],
    }));
  };

  const handleLogout = async () => {
    const res = await Swal.fire({
      title: 'Confirm Logout',
      text: `Signed in as ${user?.name || 'User'} (${user?.role || ''}). Do you want to log out of School ERP?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#0B3B78',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Yes, Logout',
      cancelButtonText: 'Cancel',
      reverseButtons: true,
      focusCancel: true,
    });
    if (!res.isConfirmed) return;
    logout();
    await Swal.fire({
      title: 'Logged Out',
      text: 'You have been signed out safely.',
      icon: 'success',
      timer: 1300,
      showConfirmButton: false,
    });
    navigate('/login');
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword.length < 6) {
      return toast?.warning('New password must be at least 6 characters');
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      return toast?.warning('New passwords do not match');
    }
    setPwSaving(true);
    try {
      await api.put('/auth/change-password', {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      toast?.success('Your password has been updated successfully!');
      setPwModalOpen(false);
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } finally {
      setPwSaving(false);
    }
  };

  const userInitial = (user?.name || 'U').trim().charAt(0).toUpperCase();

  return (
    <div className="flex min-h-screen bg-[#EEF2F6] text-slate-900">
      {/* Global Top API Progress Loader */}
      {globalLoading && (
        <div className="no-print fixed left-0 right-0 top-0 z-[110] h-1 overflow-hidden bg-amber-200">
          <div className="h-full w-1/3 animate-[pulse_0.8s_ease-in-out_infinite] bg-gradient-to-r from-[#0B3B78] via-amber-500 to-emerald-500" />
        </div>
      )}

      {/* Royal Blue Sidebar (Reference-Inspired) */}
      <aside
        className={`no-print sticky top-0 z-30 flex h-screen shrink-0 flex-col justify-between overflow-hidden bg-[#0B3B78] text-slate-100 shadow-xl transition-all duration-200 ${
          sidebarOpen ? 'w-68' : 'w-[78px]'
        }`}
      >
        <div className="flex min-h-0 flex-1 flex-col">
          {/* Clean White Top Brand Box (Logo Always Visible, Name Hides on Collapse) */}
          <div
            onClick={() => navigate('/')}
            title="School ERP"
            className="flex h-16 shrink-0 cursor-pointer items-center justify-center gap-2.5 border-b border-r border-slate-200 bg-white px-3 shadow-2xs"
          >
            {schoolInfo.schoolLogo ? (
              <img
                src={resolveMediaUrl(schoolInfo.schoolLogo)}
                alt="Logo"
                className="h-10 w-10 shrink-0 rounded-xl object-contain"
              />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0B3B78] via-[#1D63B8] to-[#228B3E] text-sm font-extrabold text-white shadow-sm">
                ERP
              </div>
            )}
            {sidebarOpen && (
              <div className="min-w-0 leading-tight">
                <div className="truncate text-base font-extrabold tracking-tight text-[#0B3B78]">
                  ERP <span className="text-[#228B3E]">Management</span>
                </div>
                <div className="truncate text-[11px] font-bold text-slate-500">{user?.role}</div>
              </div>
            )}
          </div>

          {/* Navigation Links */}
          <nav className="mt-3 flex-1 space-y-1.5 overflow-y-auto px-2.5 pb-4">
            {visibleGroups.map((group) => {
              const GroupIcon = group.icon;
              const isExpanded = Boolean(openGroups[group.id]);
              const groupActive = activeGroupObj?.id === group.id;

              if (!sidebarOpen) {
                return (
                  <div key={group.id}>
                    <button
                      onClick={() => handleGroupClick(group)}
                      title={group.label}
                      className={`flex w-full items-center justify-center rounded-xl p-2.5 transition ${
                        groupActive
                          ? 'bg-[#F58B16] text-white shadow-md'
                          : 'text-blue-100 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <GroupIcon className="h-5 w-5" />
                    </button>
                  </div>
                );
              }

              return (
                <div key={group.id}>
                  <button
                    onClick={() => handleGroupClick(group)}
                    className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-extrabold uppercase tracking-wider transition ${
                      groupActive
                        ? 'bg-white/15 text-amber-300'
                        : 'text-blue-100 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <GroupIcon className="h-4.5 w-4.5 shrink-0" />
                      <span>{group.label}</span>
                    </span>
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4 text-amber-300" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-blue-200/70" />
                    )}
                  </button>

                  {isExpanded && (
                    <div className="mt-1 space-y-1 pl-2">
                      {group.items.map((item) => {
                        const ItemIcon = item.icon;
                        return (
                          <NavLink
                            key={item.to}
                            to={item.to}
                            end={item.to === '/'}
                            className={({ isActive }) =>
                              `flex items-center gap-2.5 rounded-xl px-3.5 py-2 text-sm font-bold transition ${
                                isActive
                                  ? 'bg-[#F58B16] text-white shadow-md'
                                  : 'text-blue-50/90 hover:bg-white/10 hover:text-white'
                              }`
                            }
                          >
                            <ItemIcon className="h-4 w-4 shrink-0" />
                            <span className="truncate">{item.label}</span>
                          </NavLink>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            {user?.role === 'Super Admin' && showCredDir && (
              <div className="border-t border-white/15 pt-2">
                <NavLink
                  to="/credentials-directory"
                  title="User Credentials"
                  className={({ isActive }) =>
                    `flex items-center rounded-xl px-3.5 py-2.5 text-sm font-bold transition ${
                      sidebarOpen ? 'gap-2.5' : 'justify-center'
                    } ${
                      isActive
                        ? 'bg-[#F58B16] text-white shadow-md'
                        : 'bg-amber-400/15 text-amber-200 hover:bg-amber-400/25'
                    }`
                  }
                >
                  <KeyRound className="h-4.5 w-4.5 shrink-0" />
                  {sidebarOpen && <span>User Credentials</span>}
                </NavLink>
              </div>
            )}

            {user?.role === 'Teacher' && (
              <div className="border-t border-white/15 pt-2">
                <NavLink
                  to="/my-qr"
                  title="My Payment QR"
                  className={({ isActive }) =>
                    `flex items-center rounded-xl px-3.5 py-2.5 text-sm font-bold transition ${
                      sidebarOpen ? 'gap-2.5' : 'justify-center'
                    } ${
                      isActive
                        ? 'bg-[#F58B16] text-white shadow-md'
                        : 'bg-emerald-500/20 text-emerald-100 hover:bg-emerald-500/30'
                    }`
                  }
                >
                  <QrCode className="h-4.5 w-4.5 shrink-0" />
                  {sidebarOpen && <span>My Payment QR</span>}
                </NavLink>
              </div>
            )}
          </nav>
        </div>

        {/* Crisp Footer Buttons: Public Website & Logout */}
        <div className="shrink-0 space-y-2 border-t border-white/15 bg-[#093267] p-3">
          <a
            href={publicSiteUrl}
            target="_blank"
            rel="noreferrer"
            title="Visit Public Website"
            className={`flex items-center justify-center rounded-xl border border-white/25 bg-white/12 px-3 py-2.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-white/22 ${
              sidebarOpen ? 'gap-2' : ''
            }`}
          >
            <Globe className="h-4 w-4 shrink-0 text-amber-300" />
            {sidebarOpen && (
              <>
                <span>Public Website</span>
                <ExternalLink className="h-3.5 w-3.5 opacity-80" />
              </>
            )}
          </a>
          <button
            onClick={handleLogout}
            title="Logout"
            className={`flex w-full items-center justify-center rounded-xl bg-[#228B3E] px-3 py-2.5 text-xs font-extrabold text-white shadow-md transition hover:bg-[#1B7232] ${
              sidebarOpen ? 'gap-2' : ''
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {sidebarOpen && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean Top Header Bar */}
        <header className="no-print sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-5 shadow-2xs">
          <div className="flex items-center gap-3.5">
            <button
              onClick={() => setSidebarOpen((v) => !v)}
              title={sidebarOpen ? 'Collapse Sidebar' : 'Expand Sidebar'}
              className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-[#0B3B78] transition hover:bg-slate-100"
            >
              {sidebarOpen ? (
                <PanelLeftClose className="h-5 w-5" />
              ) : (
                <PanelLeftOpen className="h-5 w-5" />
              )}
            </button>

            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#2D9CDB] text-sm font-extrabold text-white shadow-xs">
              {userInitial}
            </div>
            <div className="leading-tight">
              <div className="text-sm font-extrabold text-[#0B3B78] sm:text-base">
                Welcome Back! <span className="text-slate-900">{user?.name}</span>
              </div>
              {schoolInfo.activeSessionName && (
                <div className="hidden text-[11px] font-bold text-slate-500 sm:block">
                  {schoolInfo.schoolName} • Session {schoolInfo.activeSessionName}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Role-Filtered Notifications Bell */}
            {can('notices', 'view') && (
              <div ref={notifRef} className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  title="My Notifications & Notices"
                  className="relative rounded-xl border border-slate-200 bg-slate-50 p-2 text-[#0B3B78] transition hover:bg-slate-100"
                >
                  <Bell className="h-4.5 w-4.5" />
                  {notices.length > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-[#F58B16] px-1 text-[10px] font-extrabold text-white">
                      {notices.length}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
                    <div className="flex items-center justify-between border-b bg-[#0B3B78] px-4 py-2.5 text-white">
                      <span className="text-xs font-extrabold uppercase tracking-wide">
                        My Notices ({notices.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          navigate('/notices');
                        }}
                        className="text-xs font-bold text-amber-300 hover:underline"
                      >
                        View All
                      </button>
                    </div>
                    <div className="max-h-72 divide-y overflow-y-auto">
                      {notices.length === 0 ? (
                        <div className="p-4 text-center text-xs font-semibold text-slate-400">
                          No new notices for your role.
                        </div>
                      ) : (
                        notices.map((n) => (
                          <div key={n._id} className="p-3 hover:bg-slate-50">
                            <div className="text-xs font-extrabold text-slate-900">{n.title}</div>
                            <div className="mt-0.5 line-clamp-2 text-[11px] font-medium text-slate-600">
                              {n.message}
                            </div>
                            <div className="mt-1 text-[10px] font-bold text-slate-400">
                              {new Date(n.createdAt).toLocaleDateString()} • {n.category}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            <a
              href={publicSiteUrl}
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-[#0B3B78] transition hover:bg-blue-50 md:inline-flex"
            >
              <Globe className="h-3.5 w-3.5" /> Website
            </a>

            <button
              type="button"
              onClick={() => setPwModalOpen(true)}
              title="Change My Password"
              className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 sm:inline-flex"
            >
              <Lock className="h-3.5 w-3.5 text-[#0B3B78]" /> Password
            </button>

            <span className="rounded-full bg-blue-50 px-3.5 py-1.5 text-xs font-extrabold text-[#0B3B78] ring-1 ring-blue-200">
              {user?.role}
            </span>

            <button
              onClick={handleLogout}
              className="hidden items-center gap-1.5 rounded-xl bg-[#228B3E] px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#1B7232] sm:inline-flex"
            >
              <LogOut className="h-3.5 w-3.5" /> Logout
            </button>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-6">{children}</main>
      </div>

      {/* Change Password Modal */}
      <Modal open={pwModalOpen} onClose={() => setPwModalOpen(false)} title="Change Account Password" maxWidth="max-w-md">
        <form onSubmit={handleChangePassword} className="space-y-4">
          <Input
            label="Current Password"
            type="password"
            required
            value={pwForm.currentPassword}
            onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
          />
          <Input
            label="New Password (min 6 characters)"
            type="password"
            required
            minLength={6}
            value={pwForm.newPassword}
            onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
          />
          <Input
            label="Confirm New Password"
            type="password"
            required
            minLength={6}
            value={pwForm.confirmPassword}
            onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPwModalOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={pwSaving}
              className="rounded-xl bg-[#0B3B78] px-5 py-2 text-xs font-extrabold text-white hover:bg-[#0E4A96] disabled:opacity-60"
            >
              {pwSaving ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
