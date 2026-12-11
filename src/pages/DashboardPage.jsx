import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  GraduationCap,
  Briefcase,
  School,
  BookOpen,
  UserCheck,
  CalendarCheck,
  UserX,
  IndianRupee,
  AlertCircle,
  TrendingDown,
  CalendarDays,
  Award,
  MessageSquareWarning,
  Activity,
  ArrowRight,
  QrCode,
  Wallet,
  BarChart3,
  Bell,
  ClipboardCheck,
  FileText,
  Library,
  UserPlus,
  CheckCircle2,
  Clock,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import api from '../api/client';
import { Card, StatCard, Badge, PageLoader } from '../components/UI';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const DashboardLoader = ({ role }) => (
  <div className="space-y-6">
    {/* Animated Branded Hero Banner Loader */}
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0B3B78] via-[#134E9E] to-[#1D63B8] p-6 text-white shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 backdrop-blur-xs">
            <div className="h-9 w-9 animate-spin rounded-full border-4 border-amber-300 border-t-transparent" />
            <School className="absolute h-4 w-4 text-white" />
          </div>
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
              Preparing {role || 'ERP'} Dashboard
            </div>
            <h2 className="mt-0.5 text-xl font-extrabold">Loading live analytics &amp; school metrics...</h2>
            <p className="mt-0.5 text-xs font-medium text-blue-100">
              Syncing attendance, fees, timetable &amp; notices securely
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-bold text-amber-200">
          <span className="h-2 w-2 animate-ping rounded-full bg-amber-300" />
          Connecting...
        </div>
      </div>
    </div>

    {/* Shimmer Skeleton KPI Cards */}
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {[1, 2, 3, 4].map((n) => (
        <div key={n} className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-start justify-between">
            <div className="space-y-2.5">
              <div className="h-3 w-24 rounded bg-slate-200" />
              <div className="h-8 w-20 rounded-lg bg-slate-200" />
              <div className="h-3 w-32 rounded bg-slate-100" />
            </div>
            <div className="h-12 w-12 rounded-xl bg-slate-100" />
          </div>
        </div>
      ))}
    </div>

    {/* Shimmer Skeleton Charts / Cards */}
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {[1, 2].map((n) => (
        <div key={n} className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div className="space-y-2">
              <div className="h-4 w-44 rounded bg-slate-200" />
              <div className="h-3 w-28 rounded bg-slate-100" />
            </div>
            <div className="h-6 w-16 rounded-full bg-slate-100" />
          </div>
          <div className="h-64 w-full rounded-xl bg-slate-100" />
        </div>
      ))}
    </div>
  </div>
);

export default function DashboardPage() {
  const { user, can } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = () => {
    setLoading(true);
    api
      .get('/dashboard')
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDashboard();
  }, [user?.role]);

  if (loading) {
    return <DashboardLoader role={user?.role} />;
  }

  const roleView = data?.roleView || 'Executive';
  const s = data?.stats || {};

  // =========================================================================
  // 1. STUDENT PERSONAL DASHBOARD (NO School Financials / NO Audit / Only My Data)
  // =========================================================================
  if (roleView === 'Student') {
    const st = data?.profile;
    return (
      <div className="space-y-6">
        <div className="rounded-2xl bg-gradient-to-r from-[#0B3B78] via-[#134E9E] to-[#1D63B8] p-6 text-white shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-amber-300">
                <span>Student Portal</span>
                {st?.classId?.name && (
                  <>
                    <span>•</span>
                    <span>
                      {st.classId.name} - Section {st.sectionName}
                    </span>
                  </>
                )}
                {st?.admissionNo && (
                  <>
                    <span>•</span>
                    <span>Adm: {st.admissionNo}</span>
                  </>
                )}
              </div>
              <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">Welcome, {user?.name}</h1>
              <p className="mt-1 text-sm font-medium text-blue-100">
                Your attendance, homework, exam results, fee status & school notices at a glance.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { label: 'Timetable', to: '/timetable', icon: Clock },
                { label: 'Homework', to: '/homework', icon: FileText },
                { label: 'My Fees', to: '/fees', icon: IndianRupee },
                { label: 'Notices', to: '/notices', icon: Bell },
              ].map((lnk) => {
                const Icon = lnk.icon;
                return (
                  <Link
                    key={lnk.to}
                    to={lnk.to}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-amber-400 hover:text-slate-950"
                  >
                    <Icon className="h-4 w-4" /> {lnk.label}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="My Attendance"
            value={`${s.attendancePercentage || 0}%`}
            icon={CalendarCheck}
            color="emerald"
            sub={`${s.presentDays || 0} present / ${s.absentDays || 0} absent`}
          />
          <StatCard
            label="Pending Fees (Baki)"
            value={`₹${(s.pendingFees || 0).toLocaleString()}`}
            icon={AlertCircle}
            color="amber"
            sub={`Paid so far: ₹${(s.totalPaidFees || 0).toLocaleString()}`}
          />
          <StatCard
            label="Class Homework"
            value={s.homeworkCount || 0}
            icon={FileText}
            color="blue"
            sub="Active assignments"
          />
          <StatCard
            label="Library Books Issued"
            value={s.issuedBooksCount || 0}
            icon={Library}
            color="indigo"
            sub="Currently borrowed"
          />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Student Notices */}
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-base font-extrabold text-slate-900">
                <Bell className="h-4.5 w-4.5 text-amber-600" />
                <span>My Notices & Notifications</span>
              </div>
              <Link to="/notices" className="text-xs font-bold text-[#0B3B78] hover:underline">
                View All
              </Link>
            </div>
            <div className="space-y-2.5">
              {(data?.notices || []).length === 0 ? (
                <p className="rounded-xl bg-slate-50 p-4 text-center text-xs font-semibold text-slate-400">
                  No notices for you right now.
                </p>
              ) : (
                data.notices.map((n) => (
                  <div key={n._id} className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-slate-900">{n.title}</span>
                      <Badge variant={n.category === 'Urgent' ? 'danger' : 'info'}>{n.category}</Badge>
                    </div>
                    <p className="mt-1 text-xs font-medium text-slate-600">{n.message}</p>
                    <p className="mt-1 text-[11px] font-semibold text-slate-400">
                      {new Date(n.createdAt).toLocaleDateString()} • {n.audience}
                    </p>
                  </div>
                ))
              )}
            </div>
          </Card>

          {/* My Homework */}
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-base font-extrabold text-slate-900">
                <FileText className="h-4.5 w-4.5 text-blue-600" />
                <span>Recent Homework</span>
              </div>
              <Link to="/homework" className="text-xs font-bold text-[#0B3B78] hover:underline">
                Open Homework
              </Link>
            </div>
            <div className="space-y-2.5">
              {(data?.myHomework || []).length === 0 ? (
                <p className="rounded-xl bg-slate-50 p-4 text-center text-xs font-semibold text-slate-400">
                  No homework assigned for your class.
                </p>
              ) : (
                data.myHomework.map((hw) => (
                  <div key={hw._id} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                    <div>
                      <div className="text-sm font-bold text-slate-900">{hw.title}</div>
                      <div className="text-xs font-medium text-slate-500">{hw.subjectId?.name || 'Subject'}</div>
                    </div>
                    <Badge variant="warning">Due {new Date(hw.dueDate).toLocaleDateString()}</Badge>
                  </div>
                ))
              )}
            </div>
          </Card>

          {/* My Fee Status */}
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-base font-extrabold text-slate-900">
                <IndianRupee className="h-4.5 w-4.5 text-emerald-600" />
                <span>My Fee Invoices</span>
              </div>
              <Link to="/fees" className="text-xs font-bold text-[#0B3B78] hover:underline">
                Fee Details
              </Link>
            </div>
            <div className="space-y-2.5">
              {(data?.myFees || []).length === 0 ? (
                <p className="rounded-xl bg-slate-50 p-4 text-center text-xs font-semibold text-slate-400">
                  No fee invoices generated.
                </p>
              ) : (
                data.myFees.map((f) => (
                  <div key={f._id} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs">
                    <div>
                      <div className="text-sm font-bold text-slate-900">{f.title}</div>
                      <div className="font-semibold text-slate-500">
                        Net: ₹{f.netAmount} • Paid: ₹{f.paidAmount} • Baki: ₹{f.pendingAmount}
                      </div>
                    </div>
                    <Badge variant={f.status === 'Paid' ? 'success' : f.status === 'Partial' ? 'info' : 'warning'}>
                      {f.status}
                    </Badge>
                  </div>
                ))
              )}
            </div>
          </Card>

          {/* Upcoming Exams & Events */}
          <Card className="p-5">
            <div className="mb-3 flex items-center gap-2 text-base font-extrabold text-slate-900">
              <Award className="h-4.5 w-4.5 text-indigo-600" />
              <span>Upcoming Exams & School Events</span>
            </div>
            <div className="space-y-2.5">
              {(data?.upcomingExams || []).map((ex) => (
                <div key={ex._id} className="flex items-center justify-between rounded-xl bg-amber-50/70 p-3 text-xs">
                  <div>
                    <div className="font-extrabold text-slate-900">{ex.name}</div>
                    <div className="text-slate-500">{ex.examType}</div>
                  </div>
                  <Badge variant="warning">{new Date(ex.startDate).toLocaleDateString()}</Badge>
                </div>
              ))}
              {(data?.upcomingEvents || []).map((ev) => (
                <div key={ev._id} className="flex items-center justify-between rounded-xl bg-blue-50/70 p-3 text-xs">
                  <div>
                    <div className="font-extrabold text-slate-900">{ev.title}</div>
                    <div className="text-slate-500">{ev.venue}</div>
                  </div>
                  <Badge variant="info">{new Date(ev.startDate).toLocaleDateString()}</Badge>
                </div>
              ))}
              {(data?.upcomingExams || []).length === 0 && (data?.upcomingEvents || []).length === 0 && (
                <p className="rounded-xl bg-slate-50 p-4 text-center text-xs font-semibold text-slate-400">
                  No upcoming exams or events.
                </p>
              )}
            </div>
          </Card>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. PEON / CHOWKIDAR (SUPPORT STAFF) DASHBOARD (NO School Financials / NO Audit)
  // =========================================================================
  if (roleView === 'Staff') {
    const staff = data?.profile;

    const toggleDuty = async (duty) => {
      if (!staff?._id) return;
      const nextStatus = duty.status === 'Completed' ? 'Pending' : 'Completed';
      await api.put(`/staff/${staff._id}/duties/${duty._id}`, { status: nextStatus });
      toast?.success(`Duty "${duty.title}" marked as ${nextStatus}`, 'Duty Updated');
      loadDashboard();
    };

    return (
      <div className="space-y-6">
        <div className="rounded-2xl bg-gradient-to-r from-[#0B3B78] via-[#134E9E] to-[#1D63B8] p-6 text-white shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-amber-300">
                <span>{staff?.roleType || user?.role} Duty Portal</span>
                {staff?.employeeId && (
                  <>
                    <span>•</span>
                    <span>ID: {staff.employeeId}</span>
                  </>
                )}
              </div>
              <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">Welcome, {user?.name}</h1>
              <p className="mt-1 text-sm font-medium text-blue-100">
                Shift: <strong>{staff?.shift || 'Assigned Shift'}</strong> • Duty Area:{' '}
                <strong>{staff?.dutyArea || 'School Campus'}</strong>
              </p>
            </div>
            <div className="flex gap-2">
              <Link
                to="/staff"
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950"
              >
                <ClipboardCheck className="h-4 w-4" /> Staff & Work
              </Link>
              <Link
                to="/notices"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2 text-xs font-extrabold text-white hover:bg-white/25"
              >
                <Bell className="h-4 w-4" /> Notices
              </Link>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="My Assigned Duties" value={s.totalDuties || 0} icon={ClipboardCheck} color="blue" />
          <StatCard label="Completed Duties" value={s.completedDuties || 0} icon={CheckCircle2} color="emerald" />
          <StatCard label="Pending Duties" value={s.pendingDuties || 0} icon={Clock} color="amber" />
          <StatCard
            label="My Attendance (Days)"
            value={s.presentDays || 0}
            icon={CalendarCheck}
            color="indigo"
            sub={`${s.absentDays || 0} absent`}
          />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card className="p-5">
            <h3 className="mb-3 flex items-center gap-2 text-base font-extrabold text-slate-900">
              <ClipboardCheck className="h-5 w-5 text-[#0B3B78]" />
              <span>My Assigned Duties & Checklist</span>
            </h3>
            <div className="space-y-2.5">
              {(data?.myDuties || []).length === 0 ? (
                <p className="rounded-xl bg-slate-50 p-4 text-center text-xs font-semibold text-slate-400">
                  No duties assigned yet.
                </p>
              ) : (
                data.myDuties.map((d) => (
                  <div
                    key={d._id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3.5"
                  >
                    <div>
                      <div className="text-sm font-extrabold text-slate-900">{d.title}</div>
                      <div className="text-xs font-semibold text-slate-500">{d.schedule}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleDuty(d)}
                      className={`rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition ${
                        d.status === 'Completed'
                          ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                          : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                      }`}
                    >
                      {d.status === 'Completed' ? 'Completed ✓' : `${d.status} • Mark Done`}
                    </button>
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="mb-3 flex items-center gap-2 text-base font-extrabold text-slate-900">
              <Bell className="h-5 w-5 text-amber-600" />
              <span>Staff Notices & Holidays</span>
            </h3>
            <div className="space-y-2.5">
              {(data?.notices || []).length === 0 ? (
                <p className="rounded-xl bg-slate-50 p-4 text-center text-xs font-semibold text-slate-400">
                  No staff notices right now.
                </p>
              ) : (
                data.notices.map((n) => (
                  <div key={n._id} className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-extrabold text-slate-900">{n.title}</span>
                      <Badge variant={n.category === 'Urgent' ? 'danger' : 'info'}>{n.category}</Badge>
                    </div>
                    <p className="mt-1 text-xs font-medium text-slate-600">{n.message}</p>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 3. TEACHER DASHBOARD
  // =========================================================================
  if (roleView === 'Teacher') {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl bg-gradient-to-r from-[#0B3B78] via-[#134E9E] to-[#1D63B8] p-6 text-white shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-amber-300">
                <span>Faculty Portal</span>
                {data?.profile?.specialization && <span>• {data.profile.specialization}</span>}
              </div>
              <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">Welcome, {user?.name}</h1>
              <p className="mt-1 text-sm font-medium text-blue-100">
                Manage your classes, attendance, homework, exam marks & your salary payment QR.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to="/attendance" className="rounded-xl bg-white/15 px-3.5 py-2 text-xs font-extrabold hover:bg-white/25">
                Mark Attendance
              </Link>
              <Link to="/homework" className="rounded-xl bg-white/15 px-3.5 py-2 text-xs font-extrabold hover:bg-white/25">
                Homework
              </Link>
              <Link to="/exams" className="rounded-xl bg-white/15 px-3.5 py-2 text-xs font-extrabold hover:bg-white/25">
                Exams & Marks
              </Link>
              <Link
                to="/my-qr"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400 px-4 py-2 text-xs font-extrabold text-slate-950"
              >
                <QrCode className="h-4 w-4" /> My Payment QR
              </Link>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Assigned Subjects" value={s.assignedSubjectsCount || 0} icon={BookOpen} color="indigo" />
          <StatCard label="Active Students" value={s.activeStudents || 0} icon={Users} color="blue" />
          <StatCard
            label="Today's Student Attendance"
            value={s.todayPresent || 0}
            icon={CalendarCheck}
            color="emerald"
            sub={`${s.todayAbsent || 0} absent today`}
          />
          <StatCard
            label="My Salary QR"
            value={s.hasPaymentQr ? 'Ready' : 'Not Set'}
            icon={QrCode}
            color={s.hasPaymentQr ? 'emerald' : 'amber'}
            sub={s.hasPaymentQr ? 'UPI QR configured' : 'Setup in My Payment QR'}
          />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card className="p-5">
            <h3 className="mb-3 text-base font-extrabold text-slate-900">Faculty Notices</h3>
            <div className="space-y-2.5">
              {(data?.notices || []).map((n) => (
                <div key={n._id} className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                  <div className="flex justify-between">
                    <span className="text-sm font-extrabold text-slate-900">{n.title}</span>
                    <Badge variant="info">{n.category}</Badge>
                  </div>
                  <p className="mt-1 text-xs font-medium text-slate-600">{n.message}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="mb-3 text-base font-extrabold text-slate-900">Upcoming Exams & Events</h3>
            <div className="space-y-2.5">
              {(data?.upcomingExams || []).map((ex) => (
                <div key={ex._id} className="flex items-center justify-between rounded-xl bg-amber-50/70 p-3 text-xs">
                  <span className="font-extrabold text-slate-900">{ex.name}</span>
                  <Badge variant="warning">{new Date(ex.startDate).toLocaleDateString()}</Badge>
                </div>
              ))}
              {(data?.upcomingEvents || []).map((ev) => (
                <div key={ev._id} className="flex items-center justify-between rounded-xl bg-blue-50/70 p-3 text-xs">
                  <span className="font-extrabold text-slate-900">{ev.title}</span>
                  <Badge variant="info">{new Date(ev.startDate).toLocaleDateString()}</Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 4. PARENT DASHBOARD
  // =========================================================================
  if (roleView === 'Parent') {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl bg-gradient-to-r from-[#0B3B78] via-[#134E9E] to-[#1D63B8] p-6 text-white shadow-lg">
          <h1 className="text-2xl font-extrabold">Parent Portal • {user?.name}</h1>
          <p className="mt-1 text-sm text-blue-100">
            Track your children&apos;s attendance, fee dues, exam schedules & school circulars.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Linked Children" value={s.childrenCount || 0} icon={Users} color="blue" />
          <StatCard label="Fees Paid" value={`₹${(s.totalPaidFees || 0).toLocaleString()}`} icon={IndianRupee} color="emerald" />
          <StatCard label="Pending Fees (Baki)" value={`₹${(s.pendingFees || 0).toLocaleString()}`} icon={AlertCircle} color="amber" />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card className="p-5">
            <h3 className="mb-3 text-base font-extrabold text-slate-900">My Children</h3>
            <div className="space-y-2.5">
              {(data?.children || []).map((c) => (
                <div key={c._id} className="flex items-center justify-between rounded-xl border bg-slate-50 p-3.5 text-sm">
                  <div>
                    <div className="font-extrabold text-slate-900">{c.firstName} {c.lastName}</div>
                    <div className="text-xs font-semibold text-slate-500">Adm: {c.admissionNo}</div>
                  </div>
                  <Badge variant="info">{c.classId?.name || ''} - {c.sectionName}</Badge>
                </div>
              ))}
            </div>
          </Card>
          <Card className="p-5">
            <h3 className="mb-3 text-base font-extrabold text-slate-900">Parent Notices</h3>
            <div className="space-y-2.5">
              {(data?.notices || []).map((n) => (
                <div key={n._id} className="rounded-xl border bg-slate-50 p-3.5">
                  <div className="text-sm font-extrabold text-slate-900">{n.title}</div>
                  <p className="mt-1 text-xs font-medium text-slate-600">{n.message}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 5. LIBRARIAN & RECEPTIONIST DASHBOARDS
  // =========================================================================
  if (roleView === 'Librarian') {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl bg-gradient-to-r from-[#0B3B78] to-[#1D63B8] p-6 text-white shadow-lg">
          <h1 className="text-2xl font-extrabold">Library Desk • {user?.name}</h1>
          <p className="mt-1 text-sm text-blue-100">Books catalog, circulation & overdue returns.</p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <StatCard label="Book Titles" value={s.totalTitles || 0} icon={Library} color="blue" />
          <StatCard label="Total Copies" value={s.totalCopies || 0} icon={BookOpen} color="indigo" />
          <StatCard label="Available" value={s.availableCopies || 0} icon={CheckCircle2} color="emerald" />
          <StatCard label="Issued" value={s.issuedCount || 0} icon={Clock} color="amber" />
        </div>
        <Card className="p-5">
          <h3 className="mb-3 text-base font-extrabold text-slate-900">Recent Circulation</h3>
          <div className="space-y-2">
            {(data?.recentIssues || []).map((i) => (
              <div key={i._id} className="flex justify-between rounded-xl bg-slate-50 p-3 text-xs font-semibold">
                <span>{i.bookId?.title} — {i.borrowerName}</span>
                <Badge variant={i.status === 'Returned' ? 'success' : 'warning'}>{i.status}</Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  if (roleView === 'Receptionist') {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl bg-gradient-to-r from-[#0B3B78] to-[#1D63B8] p-6 text-white shadow-lg">
          <h1 className="text-2xl font-extrabold">Front Desk & Admissions • {user?.name}</h1>
          <p className="mt-1 text-sm text-blue-100">Admission enquiries, parent helpdesk & notices.</p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="New Enquiries" value={s.newEnquiries || 0} icon={UserPlus} color="amber" />
          <StatCard label="Recent Enquiries" value={s.totalEnquiries || 0} icon={Users} color="blue" />
          <StatCard label="Open Complaints" value={s.pendingComplaints || 0} icon={MessageSquareWarning} color="rose" />
        </div>
        <Card className="p-5">
          <h3 className="mb-3 text-base font-extrabold text-slate-900">Recent Admission Enquiries</h3>
          <div className="space-y-2">
            {(data?.recentEnquiries || []).map((e) => (
              <div key={e._id} className="flex justify-between rounded-xl bg-slate-50 p-3 text-xs font-semibold">
                <span>{e.studentName} ({e.applyingClass}) • Parent: {e.parentName}</span>
                <Badge variant="info">{e.status}</Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  // =========================================================================
  // 6. ACCOUNTANT DASHBOARD (Finance Focused)
  // =========================================================================
  if (roleView === 'Accountant') {
    const financeTrend = data?.charts?.financeTrend || [];
    return (
      <div className="space-y-6">
        <div className="rounded-2xl bg-gradient-to-r from-[#0B3B78] to-[#1D63B8] p-6 text-white shadow-lg">
          <h1 className="text-2xl font-extrabold">Accounts & Finance Dashboard • {user?.name}</h1>
          <p className="mt-1 text-sm text-blue-100">Fee collections, pending dues, salary payouts & expense ledger.</p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <StatCard label="Fee Collected" value={`₹${(s.totalFeeCollection || 0).toLocaleString()}`} icon={IndianRupee} color="emerald" />
          <StatCard label="Pending Fees (Baki)" value={`₹${(s.pendingFees || 0).toLocaleString()}`} icon={AlertCircle} color="amber" />
          <StatCard label="Total Expenses" value={`₹${(s.totalExpenses || 0).toLocaleString()}`} icon={TrendingDown} color="rose" />
          <StatCard label="Net Surplus" value={`₹${(s.netSurplus || 0).toLocaleString()}`} icon={Wallet} color="blue" />
        </div>
        <Card className="p-6">
          <h3 className="mb-4 text-base font-extrabold text-slate-900">Fee Collection vs Expenses (Last 6 Months)</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={financeTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="feeIncome" name="Fee Collection (₹)" fill="#0B3B78" radius={[6, 6, 0, 0]} />
                <Bar dataKey="expenses" name="Expenses (₹)" fill="#F58B16" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    );
  }

  // =========================================================================
  // 7. EXECUTIVE / MANAGER DASHBOARD (Super Admin, Admin, Manager)
  // =========================================================================
  const isExecutive = roleView === 'Executive';
  const charts = data?.charts || { classChart: [], financeTrend: [], attendanceTrend: [] };

  const totalMarkedToday = (s.todayAttendance || 0) + (s.todayAbsentStudents || 0);
  const attendancePct =
    totalMarkedToday > 0 ? Math.round(((s.todayAttendance || 0) / totalMarkedToday) * 100) : 0;
  const totalFeeBilled = (s.totalFeeCollection || 0) + (s.pendingFees || 0);
  const feePct =
    totalFeeBilled > 0 ? Math.round(((s.totalFeeCollection || 0) / totalFeeBilled) * 100) : 0;

  const feePieData = [
    { name: 'Collected', value: s.totalFeeCollection || 0 },
    { name: 'Pending', value: s.pendingFees || 0 },
  ];
  const PIE_COLORS = ['#059669', '#F58B16'];

  const quickActions = [
    { label: 'Collect Fee', to: '/fees', module: 'fees', icon: IndianRupee, color: 'bg-emerald-500 text-slate-950' },
    { label: 'Mark Attendance', to: '/attendance', module: 'attendance', icon: CalendarCheck, color: 'bg-sky-400 text-slate-950' },
    { label: 'Students', to: '/students', module: 'students', icon: Users, color: 'bg-white/15 text-white border border-white/20' },
    { label: 'Salary & Payroll', to: '/payroll', module: 'payroll', icon: Wallet, color: 'bg-amber-400 text-slate-950' },
    { label: 'Notices', to: '/notices', module: 'notices', icon: Bell, color: 'bg-white/15 text-white border border-white/20' },
    { label: 'Reports', to: '/reports', module: 'reports', icon: BarChart3, color: 'bg-white/15 text-white border border-white/20' },
  ].filter((a) => can(a.module, 'view'));

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0B3B78] via-[#134E9E] to-[#1D63B8] p-6 text-white shadow-lg">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-300">
              <span>{isExecutive ? 'School Executive Dashboard' : 'Campus Operations Dashboard'}</span>
              <span>•</span>
              <span>
                {new Date().toLocaleDateString('en-IN', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Welcome, {user?.name}
            </h1>
            <p className="max-w-2xl text-sm font-medium text-blue-100">
              {isExecutive
                ? 'Real-time overview of student strength, attendance, fee collections, payroll, and campus operations.'
                : 'Real-time overview of student strength, faculty, attendance, exams, events & campus complaints.'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-xs">
              <div className="text-[11px] font-bold uppercase tracking-wider text-sky-200">Today Attendance</div>
              <div className="mt-1 text-2xl font-extrabold text-white">{attendancePct}%</div>
              <div className="text-[11px] font-semibold text-emerald-300">
                {s.todayAttendance || 0} present / {s.todayAbsentStudents || 0} absent
              </div>
            </div>
            {isExecutive && (
              <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-xs">
                <div className="text-[11px] font-bold uppercase tracking-wider text-sky-200">Fee Recovery</div>
                <div className="mt-1 text-2xl font-extrabold text-amber-300">{feePct}%</div>
                <div className="text-[11px] font-semibold text-slate-200">
                  ₹{(s.totalFeeCollection || 0).toLocaleString()} collected
                </div>
              </div>
            )}
            <div className="col-span-2 rounded-xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-xs sm:col-span-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-sky-200">Active Faculty</div>
              <div className="mt-1 text-2xl font-extrabold text-white">
                {(s.totalTeachers || 0) + (s.totalStaff || 0)}
              </div>
              <div className="text-[11px] font-semibold text-slate-200">
                {s.totalTeachers || 0} Teachers • {s.totalStaff || 0} Staff
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-white/15 pt-4">
          {quickActions.map((act) => {
            const Icon = act.icon;
            return (
              <Link
                key={act.to}
                to={act.to}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold shadow-xs transition hover:scale-[1.02] ${act.color}`}
              >
                <Icon className="h-4 w-4" />
                {act.label}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={loadDashboard}
            className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-white/20"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Students" value={s.totalStudents || 0} icon={Users} color="blue" sub={`${s.totalActiveStudents || 0} currently active`} />
        <StatCard label="Active Students" value={s.totalActiveStudents || 0} icon={UserCheck} color="emerald" sub="Enrolled this session" />
        <StatCard label="Total Teachers" value={s.totalTeachers || 0} icon={GraduationCap} color="indigo" sub="Academic faculty" />
        <StatCard label="Total Staff" value={s.totalStaff || 0} icon={Briefcase} color="violet" sub="Support & admin staff" />
        <StatCard label="Total Classes" value={s.totalClasses || 0} icon={School} color="cyan" sub={`${s.totalSubjects || 0} active subjects`} />
        <StatCard label="Today's Present" value={s.todayAttendance || 0} icon={CalendarCheck} color="emerald" sub={`${attendancePct}% attendance rate`} />
        <StatCard label="Today's Absent" value={s.todayAbsentStudents || 0} icon={UserX} color="rose" sub="Marked absent today" />
        <StatCard label="Total Subjects" value={s.totalSubjects || 0} icon={BookOpen} color="blue" sub="Theory & practical" />
      </div>

      {/* Financial Summary Strip (Executive Only) */}
      {isExecutive && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <StatCard
            label="Total Fee Collection"
            value={`₹${(s.totalFeeCollection || 0).toLocaleString()}`}
            icon={IndianRupee}
            color="emerald"
            sub={`${feePct}% of total billed fees`}
          />
          <StatCard
            label="Pending Fees (Baki)"
            value={`₹${(s.pendingFees || 0).toLocaleString()}`}
            icon={AlertCircle}
            color="amber"
            sub="Outstanding student dues"
          />
          <StatCard
            label="Total Expenses"
            value={`₹${(s.totalExpenses || 0).toLocaleString()}`}
            icon={TrendingDown}
            color="rose"
            sub="Salaries, bills & maintenance"
          />
        </div>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {isExecutive && (
          <Card className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Fee Collection vs Expenses</h3>
                <p className="text-xs font-medium text-slate-500">Last 6 months financial flow</p>
              </div>
              <Badge variant="info">6 Months</Badge>
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.financeTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fontWeight: 600, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 12, fontWeight: 600, fill: '#475569' }} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', fontWeight: 600 }} />
                  <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 700 }} />
                  <Bar dataKey="feeIncome" name="Fee Collection (₹)" fill="#0B3B78" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="expenses" name="Expenses (₹)" fill="#F58B16" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        )}

        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">Class Strength vs Seat Capacity</h3>
              <p className="text-xs font-medium text-slate-500">Enrolled students per class</p>
            </div>
            <Badge variant="success">Capacity</Badge>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.classChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fontWeight: 600, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 12, fontWeight: 600, fill: '#475569' }} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', fontWeight: 600 }} />
                <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 700 }} />
                <Bar dataKey="students" name="Enrolled Students" fill="#059669" radius={[6, 6, 0, 0]} />
                <Bar dataKey="capacity" name="Total Capacity" fill="#CBD5E1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className={`grid grid-cols-1 gap-6 ${isExecutive ? 'lg:grid-cols-3' : ''}`}>
        <Card className={`p-6 ${isExecutive ? 'lg:col-span-2' : ''}`}>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">7-Day Student Attendance Trend</h3>
              <p className="text-xs font-medium text-slate-500">Daily present vs absent tracking</p>
            </div>
            <Badge variant="info">Weekly</Badge>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.attendanceTrend}>
                <defs>
                  <linearGradient id="attPresentGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="attAbsentGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fontWeight: 600, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 12, fontWeight: 600, fill: '#475569' }} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', fontWeight: 600 }} />
                <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 700 }} />
                <Area type="monotone" dataKey="present" stroke="#059669" strokeWidth={2.5} fill="url(#attPresentGrad)" name="Present" />
                <Area type="monotone" dataKey="absent" stroke="#e11d48" strokeWidth={2.5} fill="url(#attAbsentGrad)" name="Absent" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {isExecutive && (
          <Card className="flex flex-col justify-between p-6">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">Fee Collection Ratio</h3>
              <p className="text-xs font-medium text-slate-500">Collected vs Pending balance</p>
            </div>
            <div className="h-52">
              {totalFeeBilled > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={feePieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={78}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {feePieData.map((_, idx) => (
                        <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => `₹${Number(v).toLocaleString()}`} />
                    <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 700 }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-xs font-semibold text-slate-400">
                  No fee records billed yet
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-center text-xs">
              <div className="rounded-xl bg-emerald-50 p-2">
                <div className="font-bold text-emerald-700">Collected</div>
                <div className="text-sm font-extrabold text-emerald-900">
                  ₹{(s.totalFeeCollection || 0).toLocaleString()}
                </div>
              </div>
              <div className="rounded-xl bg-amber-50 p-2">
                <div className="font-bold text-amber-700">Pending</div>
                <div className="text-sm font-extrabold text-amber-900">
                  ₹{(s.pendingFees || 0).toLocaleString()}
                </div>
              </div>
            </div>
          </Card>
        )}
      </div>

      {/* Bottom Panels */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5 text-base font-extrabold text-slate-900">
              <div className="rounded-lg bg-blue-50 p-2 text-blue-700">
                <CalendarDays className="h-4.5 w-4.5" />
              </div>
              <span>Upcoming Events</span>
            </div>
            {can('events', 'view') && (
              <Link to="/events" className="inline-flex items-center gap-1 text-xs font-bold text-[#0B3B78] hover:underline">
                View All <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
          <div className="space-y-2.5">
            {(data?.upcomingEvents || []).length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-center text-xs font-semibold text-slate-400">
                No upcoming events scheduled.
              </p>
            ) : (
              data.upcomingEvents.map((ev) => (
                <div key={ev._id} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/80 p-3.5">
                  <div>
                    <div className="text-sm font-bold text-slate-900">{ev.title}</div>
                    <div className="text-xs font-medium text-slate-500">{ev.venue}</div>
                  </div>
                  <Badge variant="info">{new Date(ev.startDate).toLocaleDateString()}</Badge>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5 text-base font-extrabold text-slate-900">
              <div className="rounded-lg bg-amber-50 p-2 text-amber-700">
                <Award className="h-4.5 w-4.5" />
              </div>
              <span>Upcoming Exams</span>
            </div>
            {can('exams', 'view') && (
              <Link to="/exams" className="inline-flex items-center gap-1 text-xs font-bold text-[#0B3B78] hover:underline">
                View All <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
          <div className="space-y-2.5">
            {(data?.upcomingExams || []).length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-center text-xs font-semibold text-slate-400">
                No upcoming exams.
              </p>
            ) : (
              data.upcomingExams.map((ex) => (
                <div key={ex._id} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/80 p-3.5">
                  <div>
                    <div className="text-sm font-bold text-slate-900">{ex.name}</div>
                    <div className="text-xs font-medium text-slate-500">{ex.examType}</div>
                  </div>
                  <Badge variant="warning">{new Date(ex.startDate).toLocaleDateString()}</Badge>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5 text-base font-extrabold text-slate-900">
              <div className="rounded-lg bg-rose-50 p-2 text-rose-700">
                <MessageSquareWarning className="h-4.5 w-4.5" />
              </div>
              <span>Recent Complaints</span>
            </div>
            {can('complaints', 'view') && (
              <Link to="/complaints" className="inline-flex items-center gap-1 text-xs font-bold text-[#0B3B78] hover:underline">
                Manage <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
          <div className="space-y-2.5">
            {(data?.recentComplaints || []).length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-center text-xs font-semibold text-slate-400">
                No recent complaints.
              </p>
            ) : (
              data.recentComplaints.map((c) => (
                <div key={c._id} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/80 p-3.5">
                  <div>
                    <div className="text-sm font-bold text-slate-900">{c.subject}</div>
                    <div className="text-xs font-medium text-slate-500">
                      {c.complainantName} ({c.complainantRole})
                    </div>
                  </div>
                  <Badge variant={c.status === 'Resolved' ? 'success' : 'warning'}>{c.status}</Badge>
                </div>
              ))
            )}
          </div>
        </Card>

        {isExecutive && (
          <Card className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5 text-base font-extrabold text-slate-900">
                <div className="rounded-lg bg-emerald-50 p-2 text-emerald-700">
                  <Activity className="h-4.5 w-4.5" />
                </div>
                <span>Recent Activities (Audit Trail)</span>
              </div>
              {can('audit', 'view') && (
                <Link to="/audit" className="inline-flex items-center gap-1 text-xs font-bold text-[#0B3B78] hover:underline">
                  Audit Logs <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
            <div className="space-y-2">
              {(data?.recentActivities || []).length === 0 ? (
                <p className="rounded-xl bg-slate-50 p-4 text-center text-xs font-semibold text-slate-400">
                  No recent activity logged yet.
                </p>
              ) : (
                data.recentActivities.map((act) => (
                  <div key={act._id} className="flex items-center justify-between border-b border-slate-100 pb-2.5 text-xs last:border-b-0">
                    <div>
                      <span className="font-bold text-slate-900">{act.userName}</span>:{' '}
                      <span className="font-medium text-slate-600">{act.summary}</span>
                    </div>
                    <span className="shrink-0 pl-2 text-[11px] font-semibold text-slate-400">
                      {new Date(act.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))
              )}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
