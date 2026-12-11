import React, { useEffect, useMemo, useState } from 'react';
import { Plus, CheckCircle2, XCircle, Eye, ShieldCheck, Clock } from 'lucide-react';
import Swal from 'sweetalert2';
import api from '../api/client';
import { Badge, Card, Input, Modal, PageHeader, Pagination, SearchInput, Select, usePagination } from '../components/UI';
import { useAuth } from '../context/AuthContext';

export default function AdmissionsPage() {
  const { user, can } = useAuth();
  const isSuperAdmin = user?.role === 'Super Admin';
  const [list, setList] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [detailTarget, setDetailTarget] = useState(null);
  const [form, setForm] = useState({
    type: 'Enquiry',
    studentName: '',
    parentName: '',
    phone: '',
    email: '',
    applyingClass: 'Class 1',
    previousSchool: '',
    notes: '',
  });

  const loadData = async () => {
    const { data } = await api.get('/admissions');
    setList(data);
  };

  useEffect(() => {
    loadData();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return list.filter((a) => {
      if (statusFilter && a.status !== statusFilter) return false;
      if (!q) return true;
      return (
        a.studentName?.toLowerCase().includes(q) ||
        a.parentName?.toLowerCase().includes(q) ||
        a.phone?.toLowerCase().includes(q) ||
        a.applyingClass?.toLowerCase().includes(q)
      );
    });
  }, [list, search, statusFilter]);
  const pag = usePagination(filtered, 20);

  const saveEnquiry = async (e) => {
    e.preventDefault();
    await api.post('/admissions', form);
    setModalOpen(false);
    loadData();
  };

  const updateStatus = async (id, patch, item = null) => {
    if (patch.status === 'Confirmed' || patch.status === 'Approved') {
      const confirmRes = await Swal.fire({
        title: 'Accept Registration & Create Login?',
        html: `Accept <strong>${item?.studentName || 'this student'}</strong> for <strong>${item?.applyingClass || ''}</strong>?<br/><small>This will enroll the student, generate an auto-generated password, and email login credentials to <strong>${item?.email || 'parent email'}</strong>.</small>`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: '#059669',
        confirmButtonText: 'Yes, Accept & Send Login',
        reverseButtons: true,
      });
      if (!confirmRes.isConfirmed) return;
    } else if (patch.status === 'Rejected') {
      const rejectRes = await Swal.fire({
        title: 'Reject Registration?',
        text: `Reject application for ${item?.studentName || 'this student'}?`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#e11d48',
        confirmButtonText: 'Yes, Reject',
        reverseButtons: true,
      });
      if (!rejectRes.isConfirmed) return;
    }

    const { data } = await api.put(`/admissions/${id}`, patch);
    if (data?.createdStudent) {
      await Swal.fire({
        title: 'Registration Accepted!',
        html: `<div><strong>${data.createdStudent.firstName} ${data.createdStudent.lastName}</strong> enrolled (${data.createdStudent.admissionNo}).</div>${
          data.emailSent
            ? `<div style="margin-top:8px;color:#047857;font-weight:600;">Login email & auto-generated password sent to ${data.email}!</div>`
            : `<div style="margin-top:8px;color:#b45309;font-size:12px;">Portal account created${data.mailReason ? ` (${data.mailReason})` : ''}. Check Credentials Directory in Super Admin panel if needed.</div>`
        }`,
        icon: 'success',
      });
    } else if (patch.status) {
      window.__erpToast?.success(`Application marked ${patch.status}`);
    }
    loadData();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admission & Enquiry Management"
        subtitle="Website & walk-in registrations — final acceptance and portal login activation is restricted to Super Admin"
        actions={
          can('admissions', 'create') && (
            <button
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950"
            >
              <Plus className="h-4 w-4" /> New Enquiry / Application
            </button>
          )
        }
      />

      <Card className="overflow-x-auto p-4">
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              pag.setPage(1);
            }}
            placeholder="Search student, parent, phone, class..."
          />
          <Select
            className="w-44"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              pag.setPage(1);
            }}
          >
            <option value="">All Status</option>
            <option value="New">New</option>
            <option value="Under Review">Under Review</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Rejected">Rejected</option>
          </Select>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-3">Student & Parent</th>
              <th className="p-3">Applying Class</th>
              <th className="p-3">Contact</th>
              <th className="p-3">Verification / Fee</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {pag.paginatedItems.map((a) => (
              <tr key={a._id} className="hover:bg-slate-50/70">
                <td className="p-3">
                  <div className="font-semibold text-slate-900">{a.studentName}</div>
                  <div className="text-xs text-slate-500">
                    Parent: {a.parentName} {a.sessionName && `• Session: ${a.sessionName}`}
                  </div>
                </td>
                <td className="p-3 text-xs font-semibold">{a.applyingClass}</td>
                <td className="p-3 text-xs">
                  <div>{a.phone}</div>
                  <div className="text-slate-500">
                    {a.email} {a.emailVerified && <span className="font-bold text-emerald-700">✓ OTP Verified</span>}
                  </div>
                </td>
                <td className="space-x-2 p-3 text-xs">
                  <label className="inline-flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={Boolean(a.documentVerified)}
                      disabled={!can('admissions', 'edit')}
                      onChange={(e) => updateStatus(a._id, { documentVerified: e.target.checked })}
                    />
                    Docs OK
                  </label>
                  <label className="inline-flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={Boolean(a.admissionFeePaid)}
                      disabled={!can('admissions', 'edit')}
                      onChange={(e) => updateStatus(a._id, { admissionFeePaid: e.target.checked })}
                    />
                    Fee Paid
                  </label>
                </td>
                <td className="space-y-1 p-3">
                  <Badge
                    variant={
                      a.status === 'Confirmed' || a.status === 'Approved'
                        ? 'success'
                        : a.status === 'Rejected'
                        ? 'danger'
                        : 'warning'
                    }
                  >
                    {a.status}
                  </Badge>
                  {a.convertedStudentId && (
                    <div className="text-[11px] font-bold text-emerald-700">✓ Enrolled &amp; Login Active</div>
                  )}
                </td>
                <td className="space-x-1 p-3 text-right">
                  <button
                    type="button"
                    onClick={() => setDetailTarget(a)}
                    className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Eye className="h-3.5 w-3.5" /> View
                  </button>
                  {isSuperAdmin ? (
                    <>
                      {!a.convertedStudentId && (
                        <button
                          onClick={() => updateStatus(a._id, { status: 'Confirmed' }, a)}
                          className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Accept &amp; Send Login
                        </button>
                      )}
                      {a.status !== 'Confirmed' && a.status !== 'Approved' && a.status !== 'Rejected' && (
                        <button
                          onClick={() => updateStatus(a._id, { status: 'Rejected' }, a)}
                          className="inline-flex items-center gap-1 rounded bg-rose-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-rose-700"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Reject
                        </button>
                      )}
                    </>
                  ) : (
                    !a.convertedStudentId && (
                      <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-2 py-1 text-[11px] font-bold text-amber-800 ring-1 ring-amber-200">
                        <Clock className="h-3 w-3" /> Super Admin Approval Only
                      </span>
                    )
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pagination
          page={pag.page}
          totalPages={pag.totalPages}
          totalItems={pag.totalItems}
          onPageChange={pag.setPage}
        />
      </Card>

      {/* Detail Modal */}
      <Modal
        open={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        title={`Application Details • ${detailTarget?.studentName || ''}`}
      >
        {detailTarget && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
              <div><span className="text-xs font-bold text-slate-500">Student Name:</span> <div className="font-bold">{detailTarget.studentName}</div></div>
              <div><span className="text-xs font-bold text-slate-500">Parent / Guardian:</span> <div className="font-bold">{detailTarget.parentName}</div></div>
              <div><span className="text-xs font-bold text-slate-500">Applying Class:</span> <div className="font-bold">{detailTarget.applyingClass}</div></div>
              <div><span className="text-xs font-bold text-slate-500">Session:</span> <div className="font-bold">{detailTarget.sessionName || '-'}</div></div>
              <div><span className="text-xs font-bold text-slate-500">Email:</span> <div className="font-semibold">{detailTarget.email || '-'} {detailTarget.emailVerified && '✓'}</div></div>
              <div><span className="text-xs font-bold text-slate-500">Phone:</span> <div className="font-semibold">{detailTarget.phone}</div></div>
              <div><span className="text-xs font-bold text-slate-500">DOB:</span> <div>{detailTarget.dob ? new Date(detailTarget.dob).toLocaleDateString() : '-'}</div></div>
              <div><span className="text-xs font-bold text-slate-500">Previous School:</span> <div>{detailTarget.previousSchool || '-'}</div></div>
              <div className="sm:col-span-2"><span className="text-xs font-bold text-slate-500">Address:</span> <div>{detailTarget.address || '-'}</div></div>
              <div className="sm:col-span-2"><span className="text-xs font-bold text-slate-500">Notes:</span> <div>{detailTarget.notes || '-'}</div></div>
            </div>
            {!isSuperAdmin && !detailTarget.convertedStudentId && (
              <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-bold text-amber-900">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                Only the Super Admin can accept this registration and email login credentials to the student.
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New Admission Enquiry">
        <form onSubmit={saveEnquiry} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Select label="Type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="Enquiry">Enquiry</option>
              <option value="Application">Application</option>
            </Select>
            <Input
              label="Applying Class"
              required
              value={form.applyingClass}
              onChange={(e) => setForm({ ...form, applyingClass: e.target.value })}
            />
            <Input
              label="Student Name"
              required
              value={form.studentName}
              onChange={(e) => setForm({ ...form, studentName: e.target.value })}
            />
            <Input
              label="Parent Name"
              required
              value={form.parentName}
              onChange={(e) => setForm({ ...form, parentName: e.target.value })}
            />
            <Input
              label="Phone"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
            <Input
              label="Email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <Input
            label="Previous School"
            value={form.previousSchool}
            onChange={(e) => setForm({ ...form, previousSchool: e.target.value })}
          />
          <button type="submit" className="rounded-lg bg-[#0B2447] px-5 py-2 text-xs font-semibold text-white">
            Save Enquiry
          </button>
        </form>
      </Modal>
    </div>
  );
}
