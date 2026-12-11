import React, { useEffect, useState } from 'react';
import { Plus, Edit, Trash2, Eye, Star, Clock, CreditCard, QrCode, Upload, Loader2 } from 'lucide-react';
import api, { resolveMediaUrl, uploadFile } from '../api/client';
import {
  Badge,
  Card,
  ImageUploadField,
  Input,
  Modal,
  PageHeader,
  Pagination,
  PrintButton,
  SearchInput,
  usePagination,
} from '../components/UI';
import { decodeQRFromFile, extractUpiIdFromPayload, QRCodeImage } from '../components/QRCodeBox';
import { useAuth } from '../context/AuthContext';

const emptyTeacher = {
  employeeId: '',
  name: '',
  email: '',
  phone: '',
  photo: '',
  gender: 'Female',
  qualification: '',
  experienceYears: 0,
  specialization: '',
  workloadHoursPerWeek: 24,
  performanceRating: 4.5,
  salaryConfig: { basicSalary: 35000, allowances: 5000, deductions: 1000 },
  paymentDetails: { upiId: '', qrCodeUrl: '', qrPayload: '', accountHolderName: '', bankName: '' },
  assignedSubjects: [],
  status: 'Active',
};

export default function TeachersPage() {
  const { can } = useAuth();
  const [teachers, setTeachers] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyTeacher);
  const [profile, setProfile] = useState(null);
  const [idCard, setIdCard] = useState(null);
  const [qrUploading, setQrUploading] = useState(false);

  const loadData = async () => {
    const [tRes, sRes] = await Promise.all([
      api.get('/teachers', { params: { search } }),
      api.get('/academics/subjects'),
    ]);
    setTeachers(tRes.data);
    setSubjects(sRes.data);
  };

  useEffect(() => {
    loadData();
  }, [search]);

  const pag = usePagination(teachers, 20);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyTeacher);
    setModalOpen(true);
  };

  const openEdit = (t) => {
    setEditing(t._id);
    setForm({
      ...emptyTeacher,
      ...t,
      assignedSubjects: (t.assignedSubjects || []).map((s) => s._id || s),
      salaryConfig: { ...emptyTeacher.salaryConfig, ...(t.salaryConfig || {}) },
      paymentDetails: { ...emptyTeacher.paymentDetails, ...(t.paymentDetails || {}) },
    });
    setModalOpen(true);
  };

  const handleTeacherQrFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setQrUploading(true);
    try {
      const [decoded, uploaded] = await Promise.all([
        decodeQRFromFile(file),
        uploadFile(file, 'teacher-qr'),
      ]);
      const extractedUpi = extractUpiIdFromPayload(decoded);
      setForm((prev) => ({
        ...prev,
        paymentDetails: {
          ...prev.paymentDetails,
          qrCodeUrl: uploaded.url,
          qrPayload: decoded || prev.paymentDetails.qrPayload || '',
          upiId: extractedUpi || prev.paymentDetails.upiId || '',
        },
      }));
    } catch (err) {
      window.__erpToast?.error(err.response?.data?.message || 'QR Upload failed');
    } finally {
      setQrUploading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (editing) {
      await api.put(`/teachers/${editing}`, form);
    } else {
      await api.post('/teachers', form);
    }
    setModalOpen(false);
    loadData();
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete teacher?')) return;
    await api.delete(`/teachers/${id}`);
    loadData();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Teacher Management"
        subtitle="Faculty profiles, qualifications, subjects, salary & teacher payment QR / UPI setup"
        actions={
          can('teachers', 'create') && (
            <button
              onClick={openAdd}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
            >
              <Plus className="h-4 w-4" /> Add Teacher
            </button>
          )
        }
      />

      <Card className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              pag.setPage(1);
            }}
            placeholder="Search teacher name, ID, specialization..."
          />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {pag.paginatedItems.map((t) => {
            const hasQr = Boolean(t.paymentDetails?.upiId || t.paymentDetails?.qrCodeUrl);
            return (
              <div key={t._id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition hover:shadow-md">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    {t.photo ? (
                      <img
                        src={resolveMediaUrl(t.photo)}
                        alt=""
                        className="h-12 w-12 rounded-full border object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-sm font-extrabold text-indigo-800">
                        {t.name?.[0]}
                      </div>
                    )}
                    <div>
                      <h3 className="font-extrabold text-slate-900">{t.name}</h3>
                      <p className="text-xs font-semibold text-slate-500">
                        {t.employeeId} • {t.specialization || 'Faculty'}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <Badge variant={t.status === 'Active' ? 'success' : 'warning'}>{t.status}</Badge>
                    <Badge variant={hasQr ? 'info' : 'default'}>
                      {hasQr ? 'QR Ready' : 'No QR'}
                    </Badge>
                  </div>
                </div>

                <div className="mt-3 space-y-1 text-xs font-medium text-slate-600">
                  <div>
                    Qualification: {t.qualification || '-'} ({t.experienceYears} yrs)
                  </div>
                  <div>
                    Subjects:{' '}
                    {(t.assignedSubjects || []).map((s) => s.name).join(', ') || 'None assigned'}
                  </div>
                  {t.paymentDetails?.upiId && (
                    <div className="inline-flex items-center gap-1 font-bold text-emerald-700">
                      <QrCode className="h-3.5 w-3.5" /> UPI: {t.paymentDetails.upiId}
                    </div>
                  )}
                  <div className="flex items-center justify-between pt-1">
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <Clock className="h-3.5 w-3.5" /> {t.workloadHoursPerWeek} hrs/wk
                    </span>
                    <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                      <Star className="h-3.5 w-3.5 fill-amber-400" /> {t.performanceRating}/5
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex justify-end gap-1.5 border-t pt-3">
                  <button
                    onClick={() => setProfile(t)}
                    className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
                    title="Profile & QR"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setIdCard(t)}
                    className="rounded-lg p-1.5 text-indigo-600 hover:bg-indigo-50"
                    title="Staff ID Card"
                  >
                    <CreditCard className="h-4 w-4" />
                  </button>
                  {can('teachers', 'edit') && (
                    <button
                      onClick={() => openEdit(t)}
                      className="rounded-lg p-1.5 text-blue-600 hover:bg-blue-50"
                      title="Edit"
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                  )}
                  {can('teachers', 'delete') && (
                    <button
                      onClick={() => handleDelete(t._id)}
                      className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <Pagination
          page={pag.page}
          totalPages={pag.totalPages}
          totalItems={pag.totalItems}
          onPageChange={pag.setPage}
        />
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Teacher' : 'Add Teacher'}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <ImageUploadField
            label="Teacher Photo"
            value={form.photo}
            onChange={(url) => setForm({ ...form, photo: url })}
            folder="teachers"
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              label="Employee ID"
              placeholder="Auto if blank"
              value={form.employeeId}
              onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
            />
            <Input
              label="Full Name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <Input
              label="Email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <Input
              label="Phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
            <Input
              label="Qualification"
              value={form.qualification}
              onChange={(e) => setForm({ ...form, qualification: e.target.value })}
            />
            <Input
              label="Experience (Years)"
              type="number"
              value={form.experienceYears}
              onChange={(e) => setForm({ ...form, experienceYears: Number(e.target.value) })}
            />
            <Input
              label="Specialization"
              value={form.specialization}
              onChange={(e) => setForm({ ...form, specialization: e.target.value })}
            />
            <Input
              label="Workload (Hrs/Week)"
              type="number"
              value={form.workloadHoursPerWeek}
              onChange={(e) => setForm({ ...form, workloadHoursPerWeek: Number(e.target.value) })}
            />
            <Input
              label="Performance Rating (1-5)"
              type="number"
              step="0.1"
              max="5"
              value={form.performanceRating}
              onChange={(e) => setForm({ ...form, performanceRating: Number(e.target.value) })}
            />
          </div>

          <div className="grid grid-cols-3 gap-3 border-t pt-3">
            <Input
              label="Basic Salary (₹)"
              type="number"
              value={form.salaryConfig.basicSalary}
              onChange={(e) =>
                setForm({
                  ...form,
                  salaryConfig: { ...form.salaryConfig, basicSalary: Number(e.target.value) },
                })
              }
            />
            <Input
              label="Allowances (₹)"
              type="number"
              value={form.salaryConfig.allowances}
              onChange={(e) =>
                setForm({
                  ...form,
                  salaryConfig: { ...form.salaryConfig, allowances: Number(e.target.value) },
                })
              }
            />
            <Input
              label="Deductions (₹)"
              type="number"
              value={form.salaryConfig.deductions}
              onChange={(e) =>
                setForm({
                  ...form,
                  salaryConfig: { ...form.salaryConfig, deductions: Number(e.target.value) },
                })
              }
            />
          </div>

          {/* Teacher Salary QR & UPI Setup */}
          <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-emerald-900">
              <QrCode className="h-4 w-4" /> Salary Payment QR & UPI Setup (For Admin Salary Payout)
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Teacher UPI ID (e.g. name@okicici)"
                placeholder="teacher@upi"
                value={form.paymentDetails?.upiId || ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    paymentDetails: { ...form.paymentDetails, upiId: e.target.value },
                  })
                }
              />
              <Input
                label="Account Holder Name"
                value={form.paymentDetails?.accountHolderName || ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    paymentDetails: { ...form.paymentDetails, accountHolderName: e.target.value },
                  })
                }
              />
            </div>
            <div className="flex flex-wrap items-center gap-4">
              {form.paymentDetails?.qrCodeUrl && (
                <img
                  src={resolveMediaUrl(form.paymentDetails.qrCodeUrl)}
                  alt="Teacher QR"
                  className="h-16 w-16 rounded-lg border bg-white object-contain p-1"
                />
              )}
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800">
                {qrUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                {qrUploading ? 'Reading & Uploading QR...' : 'Upload Teacher QR Image (Auto-Reads UPI)'}
                <input type="file" accept="image/*" onChange={handleTeacherQrFile} className="hidden" />
              </label>
              {form.paymentDetails?.qrPayload && (
                <span className="text-xs font-bold text-emerald-700">✓ QR UPI Payload Detected</span>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Assigned Subjects</label>
            <div className="flex flex-wrap gap-2">
              {subjects.map((sub) => (
                <label key={sub._id} className="flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={form.assignedSubjects.includes(sub._id)}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        assignedSubjects: e.target.checked
                          ? [...form.assignedSubjects, sub._id]
                          : form.assignedSubjects.filter((x) => x !== sub._id),
                      })
                    }
                  />
                  {sub.name}
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button type="submit" className="rounded-xl bg-[#122659] px-5 py-2.5 text-xs font-bold text-white">
              Save Teacher
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(profile)} onClose={() => setProfile(null)} title={`Teacher Profile • ${profile?.name}`}>
        {profile && (
          <div className="space-y-4 text-sm">
            <div className="space-y-1">
              <p><strong>Employee ID:</strong> {profile.employeeId}</p>
              <p><strong>Email:</strong> {profile.email} | <strong>Phone:</strong> {profile.phone}</p>
              <p><strong>Qualification:</strong> {profile.qualification} ({profile.experienceYears} years)</p>
              <p>
                <strong>Monthly Net Package:</strong> ₹
                {(profile.salaryConfig?.basicSalary || 0) +
                  (profile.salaryConfig?.allowances || 0) -
                  (profile.salaryConfig?.deductions || 0)}
              </p>
            </div>
            {(profile.paymentDetails?.upiId || profile.paymentDetails?.qrCodeUrl) && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                <h4 className="mb-2 text-xs font-extrabold uppercase text-emerald-900">
                  Saved Salary Payment QR / UPI
                </h4>
                {profile.paymentDetails?.upiId && (
                  <p className="text-xs font-bold text-slate-800">UPI ID: {profile.paymentDetails.upiId}</p>
                )}
                <div className="mt-2 flex flex-wrap gap-4">
                  {profile.paymentDetails?.qrCodeUrl && (
                    <img
                      src={resolveMediaUrl(profile.paymentDetails.qrCodeUrl)}
                      alt="Teacher QR"
                      className="h-36 w-36 rounded-xl border bg-white object-contain p-2"
                    />
                  )}
                  {profile.paymentDetails?.upiId && (
                    <QRCodeImage value={`upi://pay?pa=${profile.paymentDetails.upiId}&pn=${encodeURIComponent(profile.name)}&cu=INR`} size={144} />
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal open={Boolean(idCard)} onClose={() => setIdCard(null)} title="Teacher ID Card" maxWidth="max-w-sm">
        {idCard && (
          <div className="space-y-4">
            <div className="mx-auto w-64 overflow-hidden rounded-xl border-2 border-[#122659] bg-white text-center shadow">
              <div className="bg-[#122659] p-2.5 text-xs font-bold text-amber-400">FACULTY ID CARD</div>
              <div className="p-4">
                <div className="mx-auto mb-2 flex h-20 w-20 items-center justify-center rounded-full bg-indigo-100 text-2xl font-bold text-indigo-800">
                  {idCard.photo ? (
                    <img src={resolveMediaUrl(idCard.photo)} alt="" className="h-20 w-20 rounded-full object-cover" />
                  ) : (
                    idCard.name?.[0]
                  )}
                </div>
                <div className="font-bold">{idCard.name}</div>
                <div className="text-xs text-slate-500">{idCard.specialization}</div>
                <div className="mt-2 text-xs font-mono">ID: {idCard.employeeId}</div>
              </div>
            </div>
            <div className="flex justify-center">
              <PrintButton />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
