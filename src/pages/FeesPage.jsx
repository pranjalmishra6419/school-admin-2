import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Receipt,
  AlertTriangle,
  ShieldCheck,
  CheckCircle2,
  Loader2,
  User,
  Phone,
  Mail,
  MapPin,
  Banknote,
  FileSignature,
  SearchCheck,
  BadgeCheck,
} from 'lucide-react';
import api, { resolveMediaUrl } from '../api/client';
import {
  Badge,
  Card,
  Input,
  Modal,
  PageHeader,
  Pagination,
  PrintButton,
  SearchInput,
  Select,
  StatCard,
  usePagination,
} from '../components/UI';
import { QRCodeImage } from '../components/QRCodeBox';
import { useAuth } from '../context/AuthContext';

const FEE_COLLECTOR_ROLES = ['Super Admin', 'Admin', 'Teacher', 'Manager'];

export default function FeesPage() {
  const { user, can } = useAuth();
  const isSelfViewer = user?.role === 'Student' || user?.role === 'Parent';
  const canCollectFee = FEE_COLLECTOR_ROLES.includes(user?.role);

  const [tab, setTab] = useState('records');
  const [records, setRecords] = useState([]);
  const [structures, setStructures] = useState([]);
  const [defaulters, setDefaulters] = useState([]);
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [schoolInfo, setSchoolInfo] = useState({});
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');

  const [invModal, setInvModal] = useState(false);
  const [invForm, setInvForm] = useState({
    studentId: '',
    classId: '',
    title: 'Monthly Tuition Fee',
    feeType: 'Monthly',
    month: new Date().toISOString().slice(0, 7),
    amount: 4500,
    discount: 0,
    scholarshipName: '',
    scholarshipAmount: 0,
    lateFine: 0,
    dueDate: new Date().toISOString().split('T')[0],
  });

  const [strModal, setStrModal] = useState(false);
  const [strForm, setStrForm] = useState({
    title: '',
    feeType: 'Monthly',
    classId: '',
    amount: 4500,
    lateFinePerDay: 20,
  });

  // Direct Authorized Fee Collection Modal (No Payment Gateway)
  const [collectTarget, setCollectTarget] = useState(null);
  const [collectAmount, setCollectAmount] = useState(0);
  const [collectMethod, setCollectMethod] = useState('Cash');
  const [collectTxnId, setCollectTxnId] = useState('');
  const [collectRemarks, setCollectRemarks] = useState('');
  const [collecting, setCollecting] = useState(false);

  // Official Receipt Modal
  const [receiptTarget, setReceiptTarget] = useState(null);
  const [highlightPaymentId, setHighlightPaymentId] = useState('');

  // Digital Signature Receipt Verification Modal
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [verifyCode, setVerifyCode] = useState('');
  const [verifyResult, setVerifyResult] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState('');

  const loadData = async () => {
    const [recRes, strRes, defRes, stRes, clRes, siteRes] = await Promise.all([
      api.get('/fees/records', { params: { status: statusFilter || undefined }, silentError: true }),
      api.get('/fees/structures', { silentError: true }).catch(() => ({ data: [] })),
      !isSelfViewer
        ? api.get('/fees/defaulters', { silentError: true }).catch(() => ({ data: [] }))
        : Promise.resolve({ data: [] }),
      !isSelfViewer && can('students', 'view')
        ? api.get('/students', { silentError: true }).catch(() => ({ data: [] }))
        : Promise.resolve({ data: [] }),
      !isSelfViewer && can('classes', 'view')
        ? api.get('/academics/classes', { silentError: true }).catch(() => ({ data: [] }))
        : Promise.resolve({ data: [] }),
      api.get('/public/site-data', { silentError: true }).catch(() => ({ data: {} })),
    ]);
    setRecords(recRes.data || []);
    setStructures(strRes.data || []);
    setDefaulters(defRes.data || []);
    setStudents(stRes.data || []);
    setClasses(clRes.data || []);
    setSchoolInfo(siteRes.data?.settings || {});
  };

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  const totalCollected = records.reduce((s, r) => s + (r.paidAmount || 0), 0);
  const totalPending = records.reduce((s, r) => s + (r.pendingAmount || 0), 0);

  const selectedStudent = useMemo(
    () => students.find((s) => s._id === selectedStudentId) || null,
    [students, selectedStudentId]
  );

  const selectedStudentRecords = useMemo(() => {
    if (!selectedStudentId) return [];
    return records.filter((r) => String(r.studentId?._id || r.studentId) === String(selectedStudentId));
  }, [records, selectedStudentId]);

  const selectedStudentFeeSummary = useMemo(() => {
    const net = selectedStudentRecords.reduce((s, r) => s + (r.netAmount || 0), 0);
    const paid = selectedStudentRecords.reduce((s, r) => s + (r.paidAmount || 0), 0);
    const pending = selectedStudentRecords.reduce((s, r) => s + (r.pendingAmount || 0), 0);
    return { net, paid, pending };
  }, [selectedStudentRecords]);

  const invStudent = useMemo(
    () => students.find((s) => s._id === invForm.studentId) || null,
    [students, invForm.studentId]
  );
  const invStudentPending = useMemo(
    () =>
      records
        .filter((r) => String(r.studentId?._id || r.studentId) === String(invForm.studentId))
        .reduce((s, r) => s + (r.pendingAmount || 0), 0),
    [records, invForm.studentId]
  );

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (selectedStudentId && String(r.studentId?._id || r.studentId) !== String(selectedStudentId)) {
        return false;
      }
      if (!q) return true;
      const stName = `${r.studentId?.firstName || ''} ${r.studentId?.lastName || ''}`.toLowerCase();
      return (
        stName.includes(q) ||
        (r.studentId?.admissionNo || '').toLowerCase().includes(q) ||
        (r.title || '').toLowerCase().includes(q) ||
        (r.feeType || '').toLowerCase().includes(q)
      );
    });
  }, [records, search, selectedStudentId]);

  const filteredDefaulters = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return defaulters;
    return defaulters.filter((d) => {
      const stName = `${d.studentId?.firstName || ''} ${d.studentId?.lastName || ''}`.toLowerCase();
      return stName.includes(q) || (d.title || '').toLowerCase().includes(q);
    });
  }, [defaulters, search]);

  const recPag = usePagination(filteredRecords, 20);
  const strPag = usePagination(structures, 20);
  const defPag = usePagination(filteredDefaulters, 20);

  const createInvoice = async (e) => {
    e.preventDefault();
    const st = students.find((x) => x._id === invForm.studentId);
    await api.post('/fees/records', {
      ...invForm,
      classId: invForm.classId || st?.classId?._id || null,
    });
    setInvModal(false);
    loadData();
  };

  const createStructure = async (e) => {
    e.preventDefault();
    await api.post('/fees/structures', { ...strForm, classId: strForm.classId || null });
    setStrModal(false);
    loadData();
  };

  const startCollectFlow = (record) => {
    setCollectTarget(record);
    setCollectAmount(record.pendingAmount);
    setCollectMethod('Cash');
    setCollectTxnId('');
    setCollectRemarks('');
  };

  const submitFeeCollection = async (e) => {
    e.preventDefault();
    const amt = Number(collectAmount);
    if (!amt || amt <= 0 || amt > collectTarget.pendingAmount) {
      return window.__erpToast?.warning(`Enter a valid amount between ₹1 and ₹${collectTarget.pendingAmount}`);
    }
    setCollecting(true);
    try {
      const { data } = await api.post(`/fees/records/${collectTarget._id}/collect`, {
        amount: amt,
        method: collectMethod,
        transactionId: collectTxnId,
        remarks: collectRemarks,
      });
      const updatedRecord = data.record || data;
      const latestPay = data.latestPayment || updatedRecord.payments?.[updatedRecord.payments.length - 1];
      window.__erpToast?.success(
        `Collected ₹${amt.toLocaleString()}! Receipt ${latestPay?.receiptNo || ''} digitally signed.`
      );
      setCollectTarget(null);
      await loadData();
      setHighlightPaymentId(latestPay?.receiptNo || '');
      setReceiptTarget(updatedRecord);
    } finally {
      setCollecting(false);
    }
  };

  const handleVerifyReceipt = async (e) => {
    e.preventDefault();
    if (!verifyCode.trim()) return;
    setVerifying(true);
    setVerifyError('');
    setVerifyResult(null);
    try {
      const { data } = await api.get(`/fees/verify-receipt/${encodeURIComponent(verifyCode.trim())}`, {
        silentError: true,
      });
      setVerifyResult(data);
    } catch (err) {
      setVerifyError(err.response?.data?.message || 'Verification failed');
    } finally {
      setVerifying(false);
    }
  };

  const activeReceiptPayments = receiptTarget?.payments || [];
  const latestPaymentForQr =
    activeReceiptPayments.find((p) => p.receiptNo === highlightPaymentId) ||
    activeReceiptPayments[activeReceiptPayments.length - 1] ||
    null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fee Management & Authorized Collection"
        subtitle={
          canCollectFee
            ? 'Direct fee collection by Super Admin, Admin, Manager & Teacher with digitally signed receipts'
            : 'View fee records, pending dues & digitally signed official receipts'
        }
        actions={
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'records', label: isSelfViewer ? 'My Fees & Receipts' : 'Fee Ledger' },
              { id: 'structures', label: 'Fee Structures' },
              ...(!isSelfViewer ? [{ id: 'defaulters', label: `Defaulters (${defaulters.length})` }] : []),
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
                  tab === t.id ? 'bg-[#122659] text-white shadow' : 'border border-slate-300 bg-white text-slate-700'
                }`}
              >
                {t.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setVerifyOpen(true);
                setVerifyResult(null);
                setVerifyError('');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
            >
              <SearchCheck className="h-4 w-4" /> Verify Receipt
            </button>
            {canCollectFee && (
              <>
                <button
                  onClick={() => setStrModal(true)}
                  className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800"
                >
                  + Fee Structure
                </button>
                <button
                  onClick={() => setInvModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
                >
                  <Plus className="h-4 w-4" /> Create Fee Invoice
                </button>
              </>
            )}
          </div>
        }
      />

      <div className={`grid grid-cols-1 gap-4 ${isSelfViewer ? 'sm:grid-cols-2' : 'sm:grid-cols-3'}`}>
        <StatCard label="Total Paid" value={`₹${totalCollected.toLocaleString()}`} color="emerald" />
        <StatCard label="Total Pending (Baki)" value={`₹${totalPending.toLocaleString()}`} color="amber" />
        {!isSelfViewer && <StatCard label="Overdue Defaulters" value={defaulters.length} icon={AlertTriangle} color="rose" />}
      </div>

      {/* Student Selector -> Full Student Data + Baki Fee Panel */}
      {!isSelfViewer && can('students', 'view') && (
        <Card className="p-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="w-full sm:w-96">
              <Select
                label="Search & Select Student (Full Details + Baki Fee)"
                value={selectedStudentId}
                onChange={(e) => {
                  setSelectedStudentId(e.target.value);
                  recPag.setPage(1);
                }}
                placeholder="Search student by name or admission no..."
              >
                <option value="">All Students (Clear Selection)</option>
                {students.map((st) => (
                  <option key={st._id} value={st._id}>
                    {st.firstName} {st.lastName} ({st.admissionNo}) — {st.classId?.name || 'No Class'}
                  </option>
                ))}
              </Select>
            </div>
            {selectedStudent && (
              <button
                type="button"
                onClick={() => setSelectedStudentId('')}
                className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Show All Students
              </button>
            )}
          </div>

          {selectedStudent && (
            <div className="mt-4 rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50/70 via-white to-amber-50/60 p-5">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div className="flex items-start gap-4">
                  {selectedStudent.photo ? (
                    <img
                      src={resolveMediaUrl(selectedStudent.photo)}
                      alt=""
                      className="h-16 w-16 rounded-2xl border border-indigo-200 object-cover"
                    />
                  ) : (
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#122659] text-xl font-extrabold text-amber-300">
                      {selectedStudent.firstName?.[0]}
                    </div>
                  )}
                  <div className="space-y-1 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-extrabold text-slate-900">
                        {selectedStudent.firstName} {selectedStudent.lastName}
                      </h3>
                      <Badge variant="info">
                        {selectedStudent.classId?.name || 'Unassigned'} - Sec {selectedStudent.sectionName}
                      </Badge>
                      <Badge variant={selectedStudent.status === 'Active' ? 'success' : 'warning'}>
                        {selectedStudent.status}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 font-semibold text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <User className="h-3.5 w-3.5 text-indigo-600" />
                        Adm No: <strong className="text-slate-900">{selectedStudent.admissionNo}</strong> | Roll:{' '}
                        {selectedStudent.rollNo || '-'}
                      </span>
                      <span>Father: {selectedStudent.parentDetails?.fatherName || '-'}</span>
                      <span className="inline-flex items-center gap-1">
                        <Phone className="h-3.5 w-3.5 text-indigo-600" />
                        {selectedStudent.parentDetails?.phone || selectedStudent.phone || '-'}
                      </span>
                      {selectedStudent.email && (
                        <span className="inline-flex items-center gap-1">
                          <Mail className="h-3.5 w-3.5 text-indigo-600" />
                          {selectedStudent.email}
                        </span>
                      )}
                      {selectedStudent.address && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-indigo-600" />
                          {selectedStudent.address}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5">
                    <div className="text-[11px] font-bold uppercase text-slate-500">Total Billed</div>
                    <div className="text-base font-extrabold text-slate-900">
                      ₹{selectedStudentFeeSummary.net.toLocaleString()}
                    </div>
                  </div>
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5">
                    <div className="text-[11px] font-bold uppercase text-emerald-700">Paid</div>
                    <div className="text-base font-extrabold text-emerald-800">
                      ₹{selectedStudentFeeSummary.paid.toLocaleString()}
                    </div>
                  </div>
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5">
                    <div className="text-[11px] font-bold uppercase text-rose-700">Baki (Pending)</div>
                    <div className="text-base font-extrabold text-rose-700">
                      ₹{selectedStudentFeeSummary.pending.toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>

              {selectedStudentRecords.some((r) => r.pendingAmount > 0) && (
                <div className="mt-4 border-t border-indigo-100 pt-3">
                  <div className="mb-2 text-xs font-extrabold uppercase text-indigo-900">
                    Pending Invoices for {selectedStudent.firstName}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {selectedStudentRecords
                      .filter((r) => r.pendingAmount > 0)
                      .map((r) => (
                        <div
                          key={r._id}
                          className="flex items-center gap-3 rounded-xl border border-amber-200 bg-white px-3.5 py-2 text-xs shadow-2xs"
                        >
                          <div>
                            <div className="font-bold text-slate-900">{r.title}</div>
                            <div className="font-semibold text-rose-600">Baki: ₹{r.pendingAmount}</div>
                          </div>
                          {canCollectFee && (
                            <button
                              onClick={() => startCollectFlow(r)}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white hover:bg-emerald-700"
                            >
                              <Banknote className="h-3.5 w-3.5" /> Collect Fee
                            </button>
                          )}
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>
      )}

      {tab === 'records' && (
        <Card className="p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {['', 'Pending', 'Partial', 'Paid'].map((st) => (
                <button
                  key={st}
                  onClick={() => {
                    setStatusFilter(st);
                    recPag.setPage(1);
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${
                    statusFilter === st ? 'bg-[#122659] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {st || 'All'}
                </button>
              ))}
            </div>
            <SearchInput
              value={search}
              onChange={(v) => {
                setSearch(v);
                recPag.setPage(1);
              }}
              placeholder="Search student, adm no, fee title..."
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-slate-50 text-xs font-extrabold uppercase text-slate-600">
                <tr>
                  <th className="p-3">Student</th>
                  <th className="p-3">Fee Title</th>
                  <th className="p-3">Net / Paid / Baki</th>
                  <th className="p-3">Due Date</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recPag.paginatedItems.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50/70">
                    <td className="p-3">
                      <div className="font-bold text-slate-900">
                        {r.studentId?.firstName} {r.studentId?.lastName}
                      </div>
                      <div className="text-xs font-medium text-slate-500">
                        {r.studentId?.admissionNo} • {r.classId?.name}
                      </div>
                    </td>
                    <td className="p-3 text-xs">
                      <div className="font-bold text-slate-900">{r.title}</div>
                      <div className="text-slate-500">
                        {r.feeType} {r.scholarshipAmount > 0 && `• Scholarship: -₹${r.scholarshipAmount}`}
                      </div>
                    </td>
                    <td className="p-3 text-xs font-semibold">
                      <div>Net: ₹{r.netAmount}</div>
                      <div className="text-emerald-700">Paid: ₹{r.paidAmount}</div>
                      <div className="font-extrabold text-rose-600">Baki: ₹{r.pendingAmount}</div>
                    </td>
                    <td className="p-3 text-xs font-semibold text-slate-600">
                      {new Date(r.dueDate).toLocaleDateString()}
                    </td>
                    <td className="p-3">
                      <Badge
                        variant={
                          r.status === 'Paid' ? 'success' : r.status === 'Partial' ? 'info' : 'warning'
                        }
                      >
                        {r.status}
                      </Badge>
                    </td>
                    <td className="p-3 text-right">
                      <div className="inline-flex gap-1.5">
                        {r.pendingAmount > 0 && canCollectFee && (
                          <button
                            onClick={() => startCollectFlow(r)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                          >
                            <Banknote className="h-3.5 w-3.5" /> Collect Fee
                          </button>
                        )}
                        {(r.payments || []).length > 0 && (
                          <button
                            onClick={() => {
                              setHighlightPaymentId('');
                              setReceiptTarget(r);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                          >
                            <Receipt className="h-3.5 w-3.5" /> Receipt
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {recPag.paginatedItems.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-sm font-semibold text-slate-400">
                      No fee records found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            page={recPag.page}
            totalPages={recPag.totalPages}
            totalItems={recPag.totalItems}
            onPageChange={recPag.setPage}
          />
        </Card>
      )}

      {tab === 'structures' && (
        <Card className="p-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {strPag.paginatedItems.map((s) => (
              <div key={s._id} className="rounded-2xl border border-slate-200 p-4">
                <Badge variant="info">{s.feeType}</Badge>
                <h4 className="mt-2 text-base font-extrabold text-slate-900">{s.title}</h4>
                <p className="text-xs font-semibold text-slate-500">Class: {s.classId?.name || 'All Classes'}</p>
                <div className="mt-2 text-xl font-extrabold text-[#122659]">₹{s.amount}</div>
                <p className="text-xs text-slate-400">Late Fine: ₹{s.lateFinePerDay}/day</p>
              </div>
            ))}
          </div>
          <Pagination
            page={strPag.page}
            totalPages={strPag.totalPages}
            totalItems={strPag.totalItems}
            onPageChange={strPag.setPage}
          />
        </Card>
      )}

      {tab === 'defaulters' && (
        <Card className="p-5">
          <div className="mb-4">
            <SearchInput
              value={search}
              onChange={(v) => {
                setSearch(v);
                defPag.setPage(1);
              }}
              placeholder="Search defaulter student or invoice..."
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-slate-50 text-xs font-extrabold uppercase text-slate-600">
                <tr>
                  <th className="p-3">Student</th>
                  <th className="p-3">Parent Phone</th>
                  <th className="p-3">Invoice</th>
                  <th className="p-3">Due Date</th>
                  <th className="p-3">Pending (Baki)</th>
                  <th className="p-3 text-right">Collect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {defPag.paginatedItems.map((d) => (
                  <tr key={d._id}>
                    <td className="p-3 font-bold text-slate-900">
                      {d.studentId?.firstName} {d.studentId?.lastName}
                    </td>
                    <td className="p-3 text-xs font-semibold">{d.studentId?.parentDetails?.phone || d.studentId?.phone}</td>
                    <td className="p-3 text-xs font-semibold">{d.title}</td>
                    <td className="p-3 text-xs font-bold text-rose-600">{new Date(d.dueDate).toLocaleDateString()}</td>
                    <td className="p-3 font-extrabold text-rose-700">₹{d.pendingAmount}</td>
                    <td className="p-3 text-right">
                      {canCollectFee && (
                        <button
                          onClick={() => startCollectFlow(d)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white"
                        >
                          <Banknote className="h-3.5 w-3.5" /> Collect Fee
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={defPag.page}
            totalPages={defPag.totalPages}
            totalItems={defPag.totalItems}
            onPageChange={defPag.setPage}
          />
        </Card>
      )}

      {/* Create Invoice Modal */}
      <Modal open={invModal} onClose={() => setInvModal(false)} title="Generate Student Fee Invoice">
        <form onSubmit={createInvoice} className="space-y-4">
          <Select
            label="Search & Select Student"
            required
            value={invForm.studentId}
            onChange={(e) => setInvForm({ ...invForm, studentId: e.target.value })}
          >
            <option value="">Select Student</option>
            {students.map((s) => (
              <option key={s._id} value={s._id}>
                {s.firstName} {s.lastName} ({s.admissionNo}) — {s.classId?.name || ''}
              </option>
            ))}
          </Select>

          {invStudent && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 text-xs">
              <div className="font-extrabold text-slate-900">
                {invStudent.firstName} {invStudent.lastName} • {invStudent.classId?.name} ({invStudent.sectionName})
              </div>
              <div className="mt-1 font-semibold text-slate-600">
                Parent: {invStudent.parentDetails?.fatherName || '-'} • Phone:{' '}
                {invStudent.parentDetails?.phone || invStudent.phone || '-'} •{' '}
                <span className="font-extrabold text-rose-700">Existing Baki Fee: ₹{invStudentPending}</span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Fee Title"
              required
              value={invForm.title}
              onChange={(e) => setInvForm({ ...invForm, title: e.target.value })}
            />
            <Select
              label="Fee Type"
              value={invForm.feeType}
              onChange={(e) => setInvForm({ ...invForm, feeType: e.target.value })}
            >
              {['Monthly', 'Admission', 'Examination', 'Transport', 'Library Fine', 'Other'].map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
            <Input
              label="Amount (₹)"
              type="number"
              required
              value={invForm.amount}
              onChange={(e) => setInvForm({ ...invForm, amount: Number(e.target.value) })}
            />
            <Input
              label="Discount (₹)"
              type="number"
              value={invForm.discount}
              onChange={(e) => setInvForm({ ...invForm, discount: Number(e.target.value) })}
            />
            <Input
              label="Scholarship Name"
              value={invForm.scholarshipName}
              onChange={(e) => setInvForm({ ...invForm, scholarshipName: e.target.value })}
            />
            <Input
              label="Scholarship Deduction (₹)"
              type="number"
              value={invForm.scholarshipAmount}
              onChange={(e) => setInvForm({ ...invForm, scholarshipAmount: Number(e.target.value) })}
            />
            <Input
              label="Late Fine (₹)"
              type="number"
              value={invForm.lateFine}
              onChange={(e) => setInvForm({ ...invForm, lateFine: Number(e.target.value) })}
            />
            <Input
              label="Due Date"
              type="date"
              value={invForm.dueDate}
              onChange={(e) => setInvForm({ ...invForm, dueDate: e.target.value })}
            />
          </div>
          <button type="submit" className="rounded-xl bg-[#122659] px-5 py-2.5 text-xs font-bold text-white">
            Create Invoice
          </button>
        </form>
      </Modal>

      {/* Structure Modal */}
      <Modal open={strModal} onClose={() => setStrModal(false)} title="Create Class Fee Structure">
        <form onSubmit={createStructure} className="space-y-3">
          <Input
            label="Title"
            required
            value={strForm.title}
            onChange={(e) => setStrForm({ ...strForm, title: e.target.value })}
          />
          <Select
            label="Class"
            value={strForm.classId}
            onChange={(e) => setStrForm({ ...strForm, classId: e.target.value })}
          >
            <option value="">All Classes</option>
            {classes.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </Select>
          <Input
            label="Amount (₹)"
            type="number"
            value={strForm.amount}
            onChange={(e) => setStrForm({ ...strForm, amount: Number(e.target.value) })}
          />
          <button type="submit" className="rounded-xl bg-[#122659] px-5 py-2.5 text-xs font-bold text-white">
            Save Structure
          </button>
        </form>
      </Modal>

      {/* Direct Authorized Fee Collection Modal (No Gateway) */}
      <Modal
        open={Boolean(collectTarget)}
        onClose={() => setCollectTarget(null)}
        title={`Collect Fee & Issue Signed Receipt • Baki ₹${collectTarget?.pendingAmount || 0}`}
        maxWidth="max-w-xl"
      >
        {collectTarget && (
          <form onSubmit={submitFeeCollection} className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-extrabold text-slate-900">
                    {collectTarget.studentId?.firstName} {collectTarget.studentId?.lastName} (
                    {collectTarget.studentId?.admissionNo})
                  </div>
                  <div className="font-semibold text-slate-600">{collectTarget.title}</div>
                </div>
                <Badge variant="warning">Pending Baki: ₹{collectTarget.pendingAmount}</Badge>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-200 pt-2.5 text-center">
                <div className="rounded-lg bg-white p-2">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Net Payable</div>
                  <div className="font-extrabold text-slate-900">₹{collectTarget.netAmount}</div>
                </div>
                <div className="rounded-lg bg-emerald-50 p-2">
                  <div className="text-[10px] font-bold uppercase text-emerald-700">Collecting Now</div>
                  <div className="font-extrabold text-emerald-800">₹{Number(collectAmount || 0)}</div>
                </div>
                <div className="rounded-lg bg-amber-50 p-2">
                  <div className="text-[10px] font-bold uppercase text-amber-700">New Balance</div>
                  <div className="font-extrabold text-amber-900">
                    ₹{Math.max(0, Number(collectTarget.pendingAmount) - Number(collectAmount || 0))}
                  </div>
                </div>
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700">Amount Depositing Now (₹)</label>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCollectAmount(Math.max(1, Math.round(collectTarget.pendingAmount / 2)))}
                    className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700 hover:bg-slate-200"
                  >
                    50%
                  </button>
                  <button
                    type="button"
                    onClick={() => setCollectAmount(collectTarget.pendingAmount)}
                    className="rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 hover:bg-emerald-200"
                  >
                    Full Baki (₹{collectTarget.pendingAmount})
                  </button>
                </div>
              </div>
              <Input
                type="number"
                min={1}
                max={collectTarget.pendingAmount}
                required
                value={collectAmount}
                onChange={(e) => setCollectAmount(Number(e.target.value))}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Select
                label="Collection Mode"
                value={collectMethod}
                onChange={(e) => setCollectMethod(e.target.value)}
              >
                <option value="Cash">Cash Counter</option>
                <option value="UPI">UPI Direct</option>
                <option value="Bank Transfer">Bank Transfer / NEFT</option>
                <option value="Cheque / DD">Cheque / Demand Draft</option>
              </Select>
              <Input
                label="Reference / Cheque / UPI Ref (Optional)"
                placeholder="Ref No. if applicable"
                value={collectTxnId}
                onChange={(e) => setCollectTxnId(e.target.value)}
              />
            </div>

            <Input
              label="Remarks (Optional)"
              placeholder="e.g. Received at office counter"
              value={collectRemarks}
              onChange={(e) => setCollectRemarks(e.target.value)}
            />

            {/* Authorized Collector Digital Signatory Preview */}
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5 text-xs">
              <div className="flex items-center gap-1.5 font-extrabold text-[#0B3B78]">
                <FileSignature className="h-4 w-4" />
                Collector Identity &amp; Digital Signature Stamp
              </div>
              <div className="mt-1.5 grid grid-cols-1 gap-1 text-slate-700 sm:grid-cols-2">
                <div><strong>Collector:</strong> {user?.name}</div>
                <div><strong>Designation:</strong> {user?.role}</div>
                <div className="sm:col-span-2"><strong>Email:</strong> {user?.email}</div>
              </div>
              <p className="mt-1.5 text-[11px] font-medium text-slate-500">
                A unique cryptographic Signature ID (<code>DSIG-...</code>) and QR code linked to your details will be embedded on the printed receipt.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setCollectTarget(null)}
                className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-bold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={collecting}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
              >
                {collecting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                {collecting ? 'Generating Receipt...' : `Deposit ₹${Number(collectAmount || 0).toLocaleString()} & Print Receipt`}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Printable Official Fee Receipt with Collector Details & Unique Digital Signature */}
      <Modal
        open={Boolean(receiptTarget)}
        onClose={() => setReceiptTarget(null)}
        title="Official Digitally Signed Fee Receipt"
        maxWidth="max-w-3xl"
      >
        {receiptTarget && (
          <div className="space-y-4">
            <div className="rounded-2xl border-2 border-slate-900 bg-white p-6 text-sm">
              {/* School Header */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-slate-200 pb-4">
                <div className="flex items-center gap-3">
                  {schoolInfo.schoolLogo && (
                    <img
                      src={resolveMediaUrl(schoolInfo.schoolLogo)}
                      alt="School Logo"
                      className="h-12 w-12 rounded-xl border border-slate-200 object-contain p-0.5"
                    />
                  )}
                  <div>
                    <h3 className="text-lg font-extrabold text-[#0B2D5B]">
                      {schoolInfo.schoolName || 'School Management ERP'}
                    </h3>
                    <p className="text-[11px] font-semibold text-slate-500">
                      {schoolInfo.address || 'Official Fee Payment Receipt'} {schoolInfo.phone && `• ${schoolInfo.phone}`}
                    </p>
                  </div>
                </div>
                <div className="text-right text-xs">
                  <span className="inline-block rounded-full bg-emerald-100 px-3 py-1 font-extrabold text-emerald-800">
                    STATUS: {receiptTarget.status?.toUpperCase()}
                  </span>
                  <div className="mt-1 font-semibold text-slate-500">
                    Invoice: <strong className="text-slate-900">{receiptTarget.title}</strong>
                  </div>
                </div>
              </div>

              {/* Student & Balance Summary */}
              <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs sm:grid-cols-2">
                <div>
                  <div>
                    <strong>Student Name:</strong> {receiptTarget.studentId?.firstName} {receiptTarget.studentId?.lastName}
                  </div>
                  <div>
                    <strong>Admission No:</strong> {receiptTarget.studentId?.admissionNo || '-'} •{' '}
                    <strong>Class:</strong> {receiptTarget.classId?.name || '-'}
                  </div>
                  <div>
                    <strong>Father / Guardian:</strong> {receiptTarget.studentId?.parentDetails?.fatherName || '-'}
                  </div>
                </div>
                <div className="sm:text-right">
                  <div>
                    <strong>Total Net Payable:</strong> ₹{receiptTarget.netAmount?.toLocaleString()}
                  </div>
                  <div className="font-bold text-emerald-700">
                    <strong>Total Paid:</strong> ₹{receiptTarget.paidAmount?.toLocaleString()}
                  </div>
                  <div className="font-extrabold text-rose-600">
                    <strong>Remaining Balance (Baki):</strong> ₹{receiptTarget.pendingAmount?.toLocaleString()}
                  </div>
                </div>
              </div>

              {/* Payment History with Collector Full Details & Digital Signature */}
              <div className="mt-5 space-y-3">
                <h5 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Authorized Payment Receipts &amp; Digital Signatures
                </h5>
                {activeReceiptPayments.map((p, i) => {
                  const isHighlighted = highlightPaymentId && p.receiptNo === highlightPaymentId;
                  const qrPayload = JSON.stringify({
                    receiptNo: p.receiptNo,
                    signatureId: p.signatureId || 'LEGACY',
                    student: `${receiptTarget.studentId?.firstName || ''} ${receiptTarget.studentId?.lastName || ''}`.trim(),
                    admNo: receiptTarget.studentId?.admissionNo || '',
                    amount: p.amount,
                    collector: p.collectorName || p.collectedBy,
                    role: p.collectorRole || '',
                    email: p.collectorEmail || '',
                    paidAt: p.paidAt,
                  });
                  return (
                    <div
                      key={i}
                      className={`rounded-xl border p-4 text-xs ${
                        isHighlighted ? 'border-emerald-500 bg-emerald-50/40' : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                        <div>
                          <span className="font-mono text-sm font-extrabold text-[#0B2D5B]">{p.receiptNo}</span>
                          <span className="ml-2 rounded bg-slate-100 px-2 py-0.5 font-bold text-slate-700">
                            {p.method}
                          </span>
                          {p.transactionId && (
                            <span className="ml-2 font-mono text-slate-500">Ref: {p.transactionId}</span>
                          )}
                        </div>
                        <div className="text-right">
                          <span className="text-base font-extrabold text-emerald-700">
                            ₹{Number(p.amount).toLocaleString()} Paid
                          </span>
                          {p.balanceAfterPayment !== undefined && (
                            <span className="ml-2 text-[11px] font-bold text-slate-500">
                              (Baki after: ₹{p.balanceAfterPayment})
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div className="space-y-1">
                          <div className="font-bold text-slate-800">
                            Collected By:{' '}
                            <span className="text-[#0B2D5B]">{p.collectorName || p.collectedBy || 'Authorized Staff'}</span>{' '}
                            {p.collectorRole && (
                              <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-extrabold text-indigo-800">
                                {p.collectorRole}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-600">
                            {p.collectorEmployeeId && <>ID: <strong>{p.collectorEmployeeId}</strong> • </>}
                            {p.collectorEmail && <>Email: <strong>{p.collectorEmail}</strong> • </>}
                            {p.collectorPhone && <>Phone: {p.collectorPhone} • </>}
                            Date: {new Date(p.paidAt).toLocaleString()}
                          </div>
                          {p.remarks && (
                            <div className="text-[11px] italic text-slate-500">Remarks: {p.remarks}</div>
                          )}

                          {/* Unique Digital Signature Seal */}
                          <div className="mt-2 inline-flex flex-wrap items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5">
                            <BadgeCheck className="h-4 w-4 text-emerald-700" />
                            <span className="font-extrabold text-emerald-900">
                              DIGITALLY SIGNED: {p.signatureId || 'VERIFIED'}
                            </span>
                            {p.digitalSignature && (
                              <span className="font-mono text-[10px] text-emerald-700">
                                SHA256:{p.digitalSignature.slice(0, 18)}...
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-col items-center gap-1">
                          <QRCodeImage value={qrPayload} size={86} className="p-1" />
                          <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                            Scan to Verify
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="flex justify-end">
              <PrintButton label="Print Official Receipt" />
            </div>
          </div>
        )}
      </Modal>

      {/* Verify Digital Signature Modal */}
      <Modal
        open={verifyOpen}
        onClose={() => setVerifyOpen(false)}
        title="Verify Fee Receipt Digital Signature"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleVerifyReceipt} className="space-y-4">
          <p className="text-xs font-medium text-slate-600">
            Enter the unique Digital Signature ID (e.g. <code>DSIG-...</code>) or Receipt Number (<code>RCP-...</code>) printed on the receipt to verify its authenticity and collector details.
          </p>
          <div className="flex gap-2">
            <Input
              className="flex-1"
              required
              placeholder="DSIG-XXXXXXXXXXXX or RCP-..."
              value={verifyCode}
              onChange={(e) => setVerifyCode(e.target.value)}
            />
            <button
              type="submit"
              disabled={verifying}
              className="rounded-xl bg-[#0B2D5B] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-[#124076] disabled:opacity-60"
            >
              {verifying ? 'Checking...' : 'Verify'}
            </button>
          </div>

          {verifyError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-bold text-rose-700">
              {verifyError}
            </div>
          )}

          {verifyResult?.verified && verifyResult.payment && (
            <div className="space-y-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs">
              <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-800">
                <ShieldCheck className="h-5 w-5" /> Authentic Verified Receipt
              </div>
              <div><strong>Receipt No:</strong> {verifyResult.payment.receiptNo}</div>
              <div><strong>Signature ID:</strong> <code>{verifyResult.payment.signatureId}</code></div>
              <div>
                <strong>Student:</strong> {verifyResult.record?.studentId?.firstName}{' '}
                {verifyResult.record?.studentId?.lastName} ({verifyResult.record?.studentId?.admissionNo})
              </div>
              <div><strong>Amount Paid:</strong> ₹{verifyResult.payment.amount} ({verifyResult.payment.method})</div>
              <div>
                <strong>Collected By:</strong> {verifyResult.payment.collectorName} ({verifyResult.payment.collectorRole})
              </div>
              <div>
                <strong>Collector Email / ID:</strong> {verifyResult.payment.collectorEmail} ({verifyResult.payment.collectorEmployeeId})
              </div>
              <div><strong>Paid At:</strong> {new Date(verifyResult.payment.paidAt).toLocaleString()}</div>
            </div>
          )}
        </form>
      </Modal>
    </div>
  );
}
