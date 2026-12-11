import React, { useEffect, useMemo, useState } from 'react';
import {
  Wallet,
  Printer,
  CheckCircle,
  QrCode,
  AlertCircle,
  ShieldCheck,
  Loader2,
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
import { buildTeacherUpiUri, QRCodeImage } from '../components/QRCodeBox';
import { useAuth } from '../context/AuthContext';

export default function PayrollPage() {
  const { can } = useAuth();
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [records, setRecords] = useState([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [payModal, setPayModal] = useState(null);
  const [payForm, setPayForm] = useState({
    payAmount: 0,
    bonus: 0,
    advanceDeducted: 0,
    paymentMethod: 'Teacher UPI QR',
    remarks: '',
  });
  const [paying, setPaying] = useState(false);
  const [slipModal, setSlipModal] = useState(null);

  const loadData = async () => {
    const { data } = await api.get('/payroll', { params: { month } });
    setRecords(data);
  };

  useEffect(() => {
    loadData();
  }, [month]);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (typeFilter && r.employeeType !== typeFilter) return false;
      if (statusFilter && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.employeeName?.toLowerCase().includes(q) ||
        r.employeeCode?.toLowerCase().includes(q) ||
        r.designation?.toLowerCase().includes(q)
      );
    });
  }, [records, search, typeFilter, statusFilter]);

  const pag = usePagination(filteredRecords, 20);

  const totals = useMemo(() => {
    const totalNet = records.reduce((s, r) => s + (r.netSalary || 0), 0);
    const totalPaid = records.reduce((s, r) => s + (r.paidAmount || 0), 0);
    const totalPending = records.reduce((s, r) => s + (r.pendingAmount || 0), 0);
    return { totalNet, totalPaid, totalPending };
  }, [records]);

  const generateMonthly = async () => {
    await api.post('/payroll/generate', { month });
    loadData();
  };

  const openPayModal = (r) => {
    const remaining = r.pendingAmount ?? Math.max(0, (r.netSalary || 0) - (r.paidAmount || 0));
    const hasTeacherQr = Boolean(r.paymentDetails?.upiId || r.paymentDetails?.qrCodeUrl);
    setPayModal(r);
    setPayForm({
      payAmount: remaining,
      bonus: r.bonus || 0,
      advanceDeducted: r.advanceDeducted || 0,
      paymentMethod: r.employeeType === 'Teacher' && hasTeacherQr ? 'Teacher UPI QR' : 'Bank Transfer',
      remarks: '',
    });
  };

  // Live recalculated net & remaining inside modal
  const modalNetSalary = payModal
    ? Math.max(
        0,
        (payModal.basicSalary || 0) +
          (payModal.allowances || 0) +
          Number(payForm.bonus || 0) -
          (payModal.deductions || 0) -
          Number(payForm.advanceDeducted || 0)
      )
    : 0;
  const modalAlreadyPaid = payModal?.paidAmount || 0;
  const modalRemaining = Math.max(0, modalNetSalary - modalAlreadyPaid);
  const modalAfterPayRemaining = Math.max(0, modalRemaining - Number(payForm.payAmount || 0));

  const teacherUpiUri = payModal
    ? buildTeacherUpiUri({
        upiId: payModal.paymentDetails?.upiId,
        qrPayload: payModal.paymentDetails?.qrPayload,
        name: payModal.employeeName,
        amount: payForm.payAmount,
        note: `Salary ${payModal.month}`,
      })
    : '';

  const confirmPay = async (e) => {
    e.preventDefault();
    const amt = Number(payForm.payAmount || 0);
    if (!amt || amt <= 0) return window.__erpToast?.warning('Enter a valid payment amount greater than 0');
    if (amt > modalRemaining) {
      return window.__erpToast?.warning(`Amount ₹${amt} exceeds remaining salary ₹${modalRemaining}`);
    }
    setPaying(true);
    try {
      const { data } = await api.put(`/payroll/${payModal._id}/pay`, {
        ...payForm,
        payAmount: amt,
        transactionId: `SAL-${payForm.paymentMethod.replace(/\s+/g, '').toUpperCase()}-${Date.now().toString().slice(-6)}`,
      });
      setPayModal(null);
      setSlipModal(data);
      loadData();
    } catch (err) {
      window.__erpToast?.error(err.response?.data?.message || 'Payment failed');
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Salary & Payroll Management"
        subtitle="Pay teachers via their saved QR with custom partial amounts; balance stays Partial until fully paid"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold"
            />
            {can('payroll', 'create') && (
              <button
                onClick={generateMonthly}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
              >
                <Wallet className="h-4 w-4" /> Generate {month} Payroll
              </button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label={`Total Payroll (${month})`} value={`₹${totals.totalNet.toLocaleString()}`} color="blue" />
        <StatCard label="Total Salary Paid" value={`₹${totals.totalPaid.toLocaleString()}`} color="emerald" />
        <StatCard label="Remaining Salary (Baki)" value={`₹${totals.totalPending.toLocaleString()}`} color="amber" />
      </div>

      <Card className="p-5">
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              pag.setPage(1);
            }}
            placeholder="Search employee name, code, role..."
          />
          <Select
            className="w-44"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              pag.setPage(1);
            }}
          >
            <option value="">All Employees</option>
            <option value="Teacher">Teachers Only</option>
            <option value="Staff">Staff Only</option>
          </Select>
          <Select
            className="w-44"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              pag.setPage(1);
            }}
          >
            <option value="">All Status</option>
            <option value="Pending">Pending</option>
            <option value="Partial">Partial</option>
            <option value="Paid">Paid</option>
          </Select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-xs font-extrabold uppercase text-slate-600">
              <tr>
                <th className="p-3">Employee</th>
                <th className="p-3">Role</th>
                <th className="p-3">Basic + Allow</th>
                <th className="p-3">Net Salary</th>
                <th className="p-3">Paid / Remaining</th>
                <th className="p-3">Teacher QR</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pag.paginatedItems.map((r) => {
                const remaining = r.pendingAmount ?? 0;
                const paid = r.paidAmount ?? 0;
                const hasQr = Boolean(r.paymentDetails?.upiId || r.paymentDetails?.qrCodeUrl);
                return (
                  <tr key={r._id} className="hover:bg-slate-50/70">
                    <td className="p-3">
                      <div className="font-bold text-slate-900">{r.employeeName}</div>
                      <div className="text-xs font-medium text-slate-500">{r.employeeCode}</div>
                    </td>
                    <td className="p-3 text-xs font-semibold">{r.designation}</td>
                    <td className="p-3 text-xs font-semibold">
                      ₹{r.basicSalary} + ₹{r.allowances} {r.bonus > 0 && `(+₹${r.bonus})`}
                    </td>
                    <td className="p-3 font-extrabold text-[#122659]">₹{r.netSalary}</td>
                    <td className="p-3 text-xs font-semibold">
                      <div className="text-emerald-700">Paid: ₹{paid}</div>
                      <div className={remaining > 0 ? 'font-extrabold text-rose-600' : 'text-slate-400'}>
                        Baki: ₹{remaining}
                      </div>
                    </td>
                    <td className="p-3 text-xs">
                      {r.employeeType === 'Teacher' ? (
                        hasQr ? (
                          <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                            <QrCode className="h-3.5 w-3.5" /> {r.paymentDetails?.upiId || 'QR Saved'}
                          </span>
                        ) : (
                          <span className="font-semibold text-amber-600">Not Set</span>
                        )
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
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
                    <td className="p-3 text-right space-x-1.5">
                      {remaining > 0 && can('payroll', 'edit') && (
                        <button
                          onClick={() => openPayModal(r)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle className="h-3.5 w-3.5" /> Pay Now
                        </button>
                      )}
                      <button
                        onClick={() => setSlipModal(r)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                      >
                        <Printer className="h-3.5 w-3.5" /> Slip
                      </button>
                    </td>
                  </tr>
                );
              })}
              {pag.paginatedItems.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-sm font-semibold text-slate-400">
                    No salary records for {month}. Click "Generate {month} Payroll" above.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          page={pag.page}
          totalPages={pag.totalPages}
          totalItems={pag.totalItems}
          onPageChange={pag.setPage}
        />
      </Card>

      {/* Teacher QR & Partial Salary Payout Modal */}
      <Modal
        open={Boolean(payModal)}
        onClose={() => setPayModal(null)}
        title={`Pay Salary • ${payModal?.employeeName}`}
        maxWidth="max-w-2xl"
      >
        {payModal && (
          <form onSubmit={confirmPay} className="space-y-4">
            {/* Balance Overview */}
            <div className="grid grid-cols-3 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-center text-xs">
              <div>
                <div className="font-bold uppercase text-slate-500">Net Salary</div>
                <div className="mt-0.5 text-lg font-extrabold text-slate-900">₹{modalNetSalary}</div>
              </div>
              <div>
                <div className="font-bold uppercase text-emerald-700">Already Paid</div>
                <div className="mt-0.5 text-lg font-extrabold text-emerald-700">₹{modalAlreadyPaid}</div>
              </div>
              <div>
                <div className="font-bold uppercase text-rose-700">Remaining (Baki)</div>
                <div className="mt-0.5 text-lg font-extrabold text-rose-700">₹{modalRemaining}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <Input
                  label={`Amount to Pay Now (Max ₹${modalRemaining})`}
                  type="number"
                  min={1}
                  max={modalRemaining}
                  required
                  value={payForm.payAmount}
                  onChange={(e) => setPayForm({ ...payForm, payAmount: Number(e.target.value) })}
                />
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {[0.25, 0.5, 1].map((pct) => {
                    const val = Math.max(1, Math.round(modalRemaining * pct));
                    return (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setPayForm({ ...payForm, payAmount: val })}
                        className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-800 hover:bg-indigo-100"
                      >
                        {pct === 1 ? 'Full' : `${pct * 100}%`} (₹{val})
                      </button>
                    );
                  })}
                </div>
              </div>
              <Input
                label="Bonus (₹)"
                type="number"
                disabled={modalAlreadyPaid > 0}
                value={payForm.bonus}
                onChange={(e) => setPayForm({ ...payForm, bonus: Number(e.target.value) })}
              />
              <Input
                label="Advance Deduction (₹)"
                type="number"
                disabled={modalAlreadyPaid > 0}
                value={payForm.advanceDeducted}
                onChange={(e) => setPayForm({ ...payForm, advanceDeducted: Number(e.target.value) })}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Select
                label="Payment Method"
                value={payForm.paymentMethod}
                onChange={(e) => setPayForm({ ...payForm, paymentMethod: e.target.value })}
              >
                <option value="Teacher UPI QR">Teacher UPI QR (Exact Amount)</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Cash">Cash</option>
                <option value="Cheque">Cheque</option>
              </Select>
              <Input
                label="Remarks / Note"
                placeholder="e.g. 1st installment"
                value={payForm.remarks}
                onChange={(e) => setPayForm({ ...payForm, remarks: e.target.value })}
              />
            </div>

            {/* Dynamic Amount-Locked QR pointing to Teacher's QR/UPI */}
            {payForm.paymentMethod === 'Teacher UPI QR' && (
              <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4">
                {teacherUpiUri ? (
                  <div className="flex flex-col items-center gap-4 sm:flex-row">
                    <QRCodeImage value={teacherUpiUri} size={180} />
                    <div className="flex-1 space-y-2 text-xs">
                      <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 font-extrabold text-emerald-800">
                        <ShieldCheck className="h-4 w-4" /> Exact Amount QR Generated
                      </div>
                      <div className="text-base font-extrabold text-slate-900">
                        Scan to Pay ₹{Number(payForm.payAmount || 0).toLocaleString()} to {payModal.employeeName}
                      </div>
                      <div className="font-semibold text-slate-700">
                        Teacher UPI ID: <span className="font-mono font-bold text-indigo-800">{payModal.paymentDetails?.upiId}</span>
                      </div>
                      <p className="text-slate-500">
                        This QR code is locked to <strong>₹{payForm.payAmount}</strong> and routes directly to{' '}
                        {payModal.employeeName}&apos;s saved QR/UPI account.
                      </p>
                      {payModal.paymentDetails?.qrCodeUrl && (
                        <div className="flex items-center gap-2 pt-1">
                          <img
                            src={resolveMediaUrl(payModal.paymentDetails.qrCodeUrl)}
                            alt="Teacher saved QR"
                            className="h-12 w-12 rounded-lg border bg-white object-contain p-0.5"
                          />
                          <span className="text-[11px] font-semibold text-slate-500">
                            Teacher&apos;s uploaded QR verified
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                ) : payModal.paymentDetails?.qrCodeUrl ? (
                  <div className="flex flex-col items-center gap-3 text-center">
                    <img
                      src={resolveMediaUrl(payModal.paymentDetails.qrCodeUrl)}
                      alt="Teacher QR"
                      className="h-44 w-44 rounded-xl border bg-white object-contain p-2"
                    />
                    <div className="text-xs font-bold text-slate-700">
                      Pay exact <span className="text-emerald-700">₹{payForm.payAmount}</span> on {payModal.employeeName}&apos;s QR above.
                      (Tip: Add Teacher&apos;s UPI ID in Teachers page to auto-lock exact rupee amount inside QR!)
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-2.5 text-xs font-semibold text-amber-900">
                    <AlertCircle className="h-5 w-5 shrink-0 text-amber-600" />
                    <div>
                      <strong>No Teacher QR / UPI Set Yet!</strong> Ask {payModal.employeeName} to upload their QR
                      under <strong>My Payment QR</strong>, or update their UPI ID in the <strong>Teachers</strong> page.
                      You can still pay via Bank Transfer / Cash.
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-900">
              Paying Now: ₹{Number(payForm.payAmount || 0).toLocaleString()} • Remaining Balance After Payment: ₹
              {modalAfterPayRemaining.toLocaleString()} (Status will be{' '}
              <strong>{modalAfterPayRemaining === 0 ? 'Paid' : 'Partial'}</strong>)
            </div>

            <button
              type="submit"
              disabled={paying}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-extrabold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {paying ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />}
              Confirm ₹{Number(payForm.payAmount || 0).toLocaleString()} Salary Payout
            </button>
          </form>
        )}
      </Modal>

      {/* Official Salary Slip with Installment History */}
      <Modal open={Boolean(slipModal)} onClose={() => setSlipModal(null)} title="Official Salary Slip">
        {slipModal && (
          <div className="space-y-4">
            <div className="rounded-xl border-2 border-slate-800 p-5 text-sm">
              <div className="flex justify-between border-b pb-3">
                <div>
                  <h3 className="text-lg font-extrabold text-[#122659]">SALARY SLIP ({slipModal.month})</h3>
                  <p className="text-xs text-slate-500">Slip No: {slipModal.slipNumber}</p>
                </div>
                <Badge
                  variant={
                    slipModal.status === 'Paid' ? 'success' : slipModal.status === 'Partial' ? 'info' : 'warning'
                  }
                >
                  {slipModal.status}
                </Badge>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div><strong>Employee:</strong> {slipModal.employeeName}</div>
                <div><strong>Designation:</strong> {slipModal.designation}</div>
                <div><strong>Basic Salary:</strong> ₹{slipModal.basicSalary}</div>
                <div><strong>Allowances:</strong> ₹{slipModal.allowances}</div>
                <div><strong>Bonus:</strong> ₹{slipModal.bonus}</div>
                <div><strong>Deductions + Advance:</strong> ₹{slipModal.deductions + slipModal.advanceDeducted}</div>
              </div>
              <div className="mt-4 flex flex-wrap justify-between border-t pt-3 text-sm font-extrabold">
                <span className="text-[#122659]">Net Salary: ₹{slipModal.netSalary}</span>
                <span className="text-emerald-700">Paid: ₹{slipModal.paidAmount ?? 0}</span>
                <span className="text-rose-600">Baki: ₹{slipModal.pendingAmount ?? 0}</span>
              </div>
              {(slipModal.payments || []).length > 0 && (
                <div className="mt-4 border-t pt-3">
                  <h5 className="mb-1.5 text-xs font-extrabold uppercase text-slate-500">
                    Salary Payout Installments
                  </h5>
                  <div className="space-y-1">
                    {slipModal.payments.map((p, idx) => (
                      <div key={idx} className="flex justify-between border-b py-1 text-xs">
                        <span>
                          {p.receiptNo} • {p.method} ({new Date(p.paidAt).toLocaleDateString()})
                        </span>
                        <span className="font-bold text-emerald-700">₹{p.amount}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="flex justify-end">
              <PrintButton label="Print Salary Slip" />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
