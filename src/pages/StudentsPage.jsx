import React, { useEffect, useState } from 'react';
import {
  Plus,
  CreditCard,
  Award,
  FileCheck,
  ArrowUpRight,
  Edit,
  Trash2,
  Eye,
  Upload,
} from 'lucide-react';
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
  Select,
  usePagination,
} from '../components/UI';
import { useAuth } from '../context/AuthContext';

const emptyStudent = {
  admissionNo: '',
  rollNo: '',
  firstName: '',
  lastName: '',
  photo: '',
  gender: 'Male',
  dob: '',
  bloodGroup: '',
  email: '',
  phone: '',
  address: '',
  classId: '',
  sectionName: 'A',
  status: 'Active',
  parentDetails: { fatherName: '', motherName: '', guardianName: '', phone: '', email: '', occupation: '' },
  emergencyContact: { name: '', relation: '', phone: '' },
  previousSchool: { schoolName: '', lastClass: '', tcNumber: '', marksPercent: '' },
};

export default function StudentsPage() {
  const { can } = useAuth();
  const [tab, setTab] = useState('list');
  const [students, setStudents] = useState([]);
  const [leavingRecords, setLeavingRecords] = useState([]);
  const [classes, setClasses] = useState([]);
  const [schoolSettings, setSchoolSettings] = useState({});
  const [search, setSearch] = useState('');
  const [leavingSearch, setLeavingSearch] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [formModal, setFormModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyStudent);

  const [profileStudent, setProfileStudent] = useState(null);
  const [idCardStudent, setIdCardStudent] = useState(null);
  const [certModal, setCertModal] = useState(null); // { student, type: 'Bonafide' | 'Character' | 'TC' }
  const [tcForm, setTcForm] = useState({ leavingReason: 'Parent Transfer', conduct: 'Good', remarks: '' });

  const [promoteOpen, setPromoteOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [promoteTarget, setPromoteTarget] = useState({ toClassId: '', toSectionName: 'A' });

  const loadData = async () => {
    const [stRes, clRes, lvRes, setRes] = await Promise.all([
      api.get('/students', { params: { search, classId: classFilter, status: statusFilter } }),
      api.get('/academics/classes'),
      api.get('/students/leaving-records'),
      api.get('/public/site-data'),
    ]);
    setStudents(stRes.data);
    setClasses(clRes.data);
    setLeavingRecords(lvRes.data);
    setSchoolSettings(setRes.data.settings || {});
  };

  useEffect(() => {
    loadData();
  }, [search, classFilter, statusFilter]);

  const studentPag = usePagination(students, 20);
  const filteredLeaving = leavingRecords.filter((r) => {
    const q = leavingSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      `${r.firstName} ${r.lastName}`.toLowerCase().includes(q) ||
      (r.admissionNo || '').toLowerCase().includes(q) ||
      (r.tcDetails?.tcNumber || '').toLowerCase().includes(q)
    );
  });
  const leavingPag = usePagination(filteredLeaving, 20);

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...emptyStudent, classId: classes[0]?._id || '' });
    setFormModal(true);
  };

  const openEdit = (st) => {
    setEditingId(st._id);
    setForm({
      ...emptyStudent,
      ...st,
      classId: st.classId?._id || st.classId || '',
      dob: st.dob ? st.dob.split('T')[0] : '',
      parentDetails: { ...emptyStudent.parentDetails, ...(st.parentDetails || {}) },
      emergencyContact: { ...emptyStudent.emergencyContact, ...(st.emergencyContact || {}) },
      previousSchool: { ...emptyStudent.previousSchool, ...(st.previousSchool || {}) },
    });
    setFormModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (editingId) {
      await api.put(`/students/${editingId}`, form);
    } else {
      await api.post('/students', form);
    }
    setFormModal(false);
    loadData();
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this student permanently?')) return;
    await api.delete(`/students/${id}`);
    loadData();
  };

  const handleUploadDoc = async (studentId, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const title = prompt('Document Title (e.g. Birth Certificate, Aadhaar, Previous TC)', file.name);
    if (!title) return;
    const up = await uploadFile(file, 'student-documents');
    await api.post(`/students/${studentId}/documents`, { title, url: up.url, docType: file.type });
    const { data } = await api.get(`/students/${studentId}`);
    setProfileStudent(data);
    loadData();
  };

  const handleIssueTC = async () => {
    await api.post(`/students/${certModal.student._id}/issue-tc`, tcForm);
    window.__erpToast?.success('Transfer Certificate issued & student moved to Leaving Records.');
    setCertModal(null);
    loadData();
  };

  const handlePromote = async (e) => {
    e.preventDefault();
    if (selectedIds.length === 0) return window.__erpToast?.warning('Select students from the list first');
    await api.post('/students/promote', { studentIds: selectedIds, ...promoteTarget });
    setSelectedIds([]);
    setPromoteOpen(false);
    loadData();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Management"
        subtitle="Registration, admission, profiles, documents, ID cards, promotions & Transfer Certificates"
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setTab('list')}
              className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                tab === 'list' ? 'bg-[#0B2447] text-white' : 'border border-slate-300 bg-white'
              }`}
            >
              Student Directory
            </button>
            <button
              onClick={() => setTab('leaving')}
              className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                tab === 'leaving' ? 'bg-[#0B2447] text-white' : 'border border-slate-300 bg-white'
              }`}
            >
              Leaving & TC Records ({leavingRecords.length})
            </button>
            {can('students', 'edit') && (
              <button
                onClick={() => setPromoteOpen(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-blue-300 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-800"
              >
                <ArrowUpRight className="h-4 w-4" /> Promote ({selectedIds.length})
              </button>
            )}
            {can('students', 'create') && (
              <button
                onClick={openAdd}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
              >
                <Plus className="h-4 w-4" /> New Admission
              </button>
            )}
          </div>
        }
      />

      {tab === 'list' ? (
        <Card className="p-4">
          <div className="mb-4 flex flex-wrap items-end gap-3">
            <SearchInput
              value={search}
              onChange={(v) => {
                setSearch(v);
                studentPag.setPage(1);
              }}
              placeholder="Search name, admission no, roll no, parent..."
            />
            <Select
              className="w-48"
              value={classFilter}
              onChange={(e) => {
                setClassFilter(e.target.value);
                studentPag.setPage(1);
              }}
            >
              <option value="">All Classes</option>
              {classes.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Select
              className="w-44"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                studentPag.setPage(1);
              }}
            >
              <option value="">All Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Transferred">Transferred</option>
            </Select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="p-3 w-8">
                    <input
                      type="checkbox"
                      onChange={(e) =>
                        setSelectedIds(e.target.checked ? students.map((s) => s._id) : [])
                      }
                    />
                  </th>
                  <th className="p-3">Student</th>
                  <th className="p-3">Adm No / Roll</th>
                  <th className="p-3">Class & Section</th>
                  <th className="p-3">Parent & Phone</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {studentPag.paginatedItems.map((s) => (
                  <tr key={s._id} className="hover:bg-slate-50">
                    <td className="p-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(s._id)}
                        onChange={(e) =>
                          setSelectedIds((prev) =>
                            e.target.checked ? [...prev, s._id] : prev.filter((x) => x !== s._id)
                          )
                        }
                      />
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-2.5">
                        {s.photo ? (
                          <img
                            src={resolveMediaUrl(s.photo)}
                            alt=""
                            className="h-9 w-9 rounded-full object-cover border"
                          />
                        ) : (
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-800">
                            {s.firstName?.[0]}
                          </div>
                        )}
                        <div>
                          <div className="font-semibold text-slate-900">
                            {s.firstName} {s.lastName}
                          </div>
                          <div className="text-xs text-slate-500">{s.gender} • {s.bloodGroup || 'N/A'}</div>
                        </div>
                      </div>
                    </td>
                    <td className="p-3 text-xs">
                      <div className="font-semibold">{s.admissionNo}</div>
                      <div className="text-slate-500">Roll: {s.rollNo || '-'}</div>
                    </td>
                    <td className="p-3">
                      <Badge variant="info">
                        {s.classId?.name || 'Unassigned'} - {s.sectionName}
                      </Badge>
                    </td>
                    <td className="p-3 text-xs">
                      <div className="font-medium">{s.parentDetails?.fatherName || '-'}</div>
                      <div className="text-slate-500">{s.parentDetails?.phone || s.phone}</div>
                    </td>
                    <td className="p-3">
                      <Badge variant={s.status === 'Active' ? 'success' : 'warning'}>{s.status}</Badge>
                    </td>
                    <td className="p-3 text-right">
                      <div className="inline-flex gap-1">
                        <button
                          title="Profile & Documents"
                          onClick={() => setProfileStudent(s)}
                          className="rounded p-1.5 text-slate-600 hover:bg-slate-100"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          title="ID Card Generator"
                          onClick={() => setIdCardStudent(s)}
                          className="rounded p-1.5 text-indigo-600 hover:bg-indigo-50"
                        >
                          <CreditCard className="h-4 w-4" />
                        </button>
                        <button
                          title="Certificates & TC"
                          onClick={() => setCertModal({ student: s, type: 'Bonafide' })}
                          className="rounded p-1.5 text-emerald-600 hover:bg-emerald-50"
                        >
                          <Award className="h-4 w-4" />
                        </button>
                        {can('students', 'edit') && (
                          <button
                            title="Edit"
                            onClick={() => openEdit(s)}
                            className="rounded p-1.5 text-blue-600 hover:bg-blue-50"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                        )}
                        {can('students', 'delete') && (
                          <button
                            title="Delete"
                            onClick={() => handleDelete(s._id)}
                            className="rounded p-1.5 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={studentPag.page}
            totalPages={studentPag.totalPages}
            totalItems={studentPag.totalItems}
            onPageChange={studentPag.setPage}
          />
        </Card>
      ) : (
        <Card className="p-4">
          <div className="mb-4">
            <SearchInput
              value={leavingSearch}
              onChange={(v) => {
                setLeavingSearch(v);
                leavingPag.setPage(1);
              }}
              placeholder="Search leaving records by name, adm no, TC..."
            />
          </div>
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="p-3">Student</th>
                <th className="p-3">Adm No</th>
                <th className="p-3">TC Number</th>
                <th className="p-3">Issue Date</th>
                <th className="p-3">Reason</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {leavingPag.paginatedItems.map((r) => (
                <tr key={r._id}>
                  <td className="p-3 font-semibold">
                    {r.firstName} {r.lastName}
                  </td>
                  <td className="p-3">{r.admissionNo}</td>
                  <td className="p-3 font-mono text-xs">{r.tcDetails?.tcNumber || '-'}</td>
                  <td className="p-3 text-xs">
                    {r.tcDetails?.issueDate ? new Date(r.tcDetails.issueDate).toLocaleDateString() : '-'}
                  </td>
                  <td className="p-3 text-xs">{r.tcDetails?.leavingReason || '-'}</td>
                  <td className="p-3">
                    <Badge variant="warning">{r.status}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination
            page={leavingPag.page}
            totalPages={leavingPag.totalPages}
            totalItems={leavingPag.totalItems}
            onPageChange={leavingPag.setPage}
          />
        </Card>
      )}

      {/* Add/Edit Student Modal */}
      <Modal
        open={formModal}
        onClose={() => setFormModal(false)}
        title={editingId ? 'Edit Student Record' : 'New Student Registration & Admission'}
        maxWidth="max-w-4xl"
      >
        <form onSubmit={handleSave} className="space-y-5">
          <ImageUploadField
            label="Student Photograph (Uploaded to Cloudinary / Server)"
            value={form.photo}
            onChange={(url) => setForm({ ...form, photo: url })}
            folder="students"
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              label="Admission No"
              placeholder="Auto if blank"
              value={form.admissionNo}
              onChange={(e) => setForm({ ...form, admissionNo: e.target.value })}
            />
            <Input
              label="First Name"
              required
              value={form.firstName}
              onChange={(e) => setForm({ ...form, firstName: e.target.value })}
            />
            <Input
              label="Last Name"
              value={form.lastName}
              onChange={(e) => setForm({ ...form, lastName: e.target.value })}
            />
            <Select
              label="Class"
              value={form.classId}
              onChange={(e) => setForm({ ...form, classId: e.target.value })}
            >
              <option value="">Select Class</option>
              {classes.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Input
              label="Section"
              value={form.sectionName}
              onChange={(e) => setForm({ ...form, sectionName: e.target.value })}
            />
            <Input
              label="Roll No"
              value={form.rollNo}
              onChange={(e) => setForm({ ...form, rollNo: e.target.value })}
            />
            <Select
              label="Gender"
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value })}
            >
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </Select>
            <Input
              label="Date of Birth"
              type="date"
              value={form.dob}
              onChange={(e) => setForm({ ...form, dob: e.target.value })}
            />
            <Input
              label="Blood Group"
              value={form.bloodGroup}
              onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
            />
            <Input
              label="Student Phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
            <Input
              label="Student Email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <Select
              label="Status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Transferred">Transferred</option>
            </Select>
          </div>
          <Input
            label="Residential Address"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />

          <div className="border-t pt-3">
            <h4 className="mb-2 text-xs font-bold uppercase text-slate-500">
              Parent / Guardian & Emergency Contact
            </h4>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Input
                label="Father's Name"
                value={form.parentDetails.fatherName}
                onChange={(e) =>
                  setForm({
                    ...form,
                    parentDetails: { ...form.parentDetails, fatherName: e.target.value },
                  })
                }
              />
              <Input
                label="Mother's Name"
                value={form.parentDetails.motherName}
                onChange={(e) =>
                  setForm({
                    ...form,
                    parentDetails: { ...form.parentDetails, motherName: e.target.value },
                  })
                }
              />
              <Input
                label="Parent Phone"
                value={form.parentDetails.phone}
                onChange={(e) =>
                  setForm({
                    ...form,
                    parentDetails: { ...form.parentDetails, phone: e.target.value },
                  })
                }
              />
              <Input
                label="Emergency Contact Name"
                value={form.emergencyContact.name}
                onChange={(e) =>
                  setForm({
                    ...form,
                    emergencyContact: { ...form.emergencyContact, name: e.target.value },
                  })
                }
              />
              <Input
                label="Relation"
                value={form.emergencyContact.relation}
                onChange={(e) =>
                  setForm({
                    ...form,
                    emergencyContact: { ...form.emergencyContact, relation: e.target.value },
                  })
                }
              />
              <Input
                label="Emergency Phone"
                value={form.emergencyContact.phone}
                onChange={(e) =>
                  setForm({
                    ...form,
                    emergencyContact: { ...form.emergencyContact, phone: e.target.value },
                  })
                }
              />
            </div>
          </div>

          <div className="border-t pt-3">
            <h4 className="mb-2 text-xs font-bold uppercase text-slate-500">Previous School Details</h4>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Input
                label="Previous School Name"
                value={form.previousSchool.schoolName}
                onChange={(e) =>
                  setForm({
                    ...form,
                    previousSchool: { ...form.previousSchool, schoolName: e.target.value },
                  })
                }
              />
              <Input
                label="Last Class Passed"
                value={form.previousSchool.lastClass}
                onChange={(e) =>
                  setForm({
                    ...form,
                    previousSchool: { ...form.previousSchool, lastClass: e.target.value },
                  })
                }
              />
              <Input
                label="Previous TC Number"
                value={form.previousSchool.tcNumber}
                onChange={(e) =>
                  setForm({
                    ...form,
                    previousSchool: { ...form.previousSchool, tcNumber: e.target.value },
                  })
                }
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setFormModal(false)}
              className="rounded-lg border px-4 py-2 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0B2447] px-5 py-2 text-xs font-semibold text-white"
            >
              Save Student
            </button>
          </div>
        </form>
      </Modal>

      {/* Student Profile & Documents Modal */}
      <Modal
        open={Boolean(profileStudent)}
        onClose={() => setProfileStudent(null)}
        title={`Student Profile • ${profileStudent?.firstName} ${profileStudent?.lastName}`}
      >
        {profileStudent && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center gap-4">
              {profileStudent.photo ? (
                <img
                  src={resolveMediaUrl(profileStudent.photo)}
                  alt=""
                  className="h-20 w-20 rounded-xl object-cover border"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-xl bg-blue-100 text-2xl font-bold text-blue-800">
                  {profileStudent.firstName?.[0]}
                </div>
              )}
              <div>
                <h4 className="text-lg font-bold">
                  {profileStudent.firstName} {profileStudent.lastName}
                </h4>
                <p className="text-xs text-slate-500">
                  Admission No: {profileStudent.admissionNo} | Class: {profileStudent.classId?.name} -{' '}
                  {profileStudent.sectionName}
                </p>
                <p className="text-xs text-slate-500">Address: {profileStudent.address || 'N/A'}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3 text-xs">
              <div>
                <span className="font-semibold">Father:</span>{' '}
                {profileStudent.parentDetails?.fatherName || '-'}
              </div>
              <div>
                <span className="font-semibold">Mother:</span>{' '}
                {profileStudent.parentDetails?.motherName || '-'}
              </div>
              <div>
                <span className="font-semibold">Emergency:</span>{' '}
                {profileStudent.emergencyContact?.name} ({profileStudent.emergencyContact?.phone})
              </div>
              <div>
                <span className="font-semibold">Previous School:</span>{' '}
                {profileStudent.previousSchool?.schoolName || '-'}
              </div>
            </div>
            <div>
              <div className="mb-2 flex items-center justify-between">
                <h5 className="text-xs font-bold uppercase text-slate-600">Student Documents</h5>
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs text-white">
                  <Upload className="h-3.5 w-3.5" /> Upload Document
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => handleUploadDoc(profileStudent._id, e)}
                  />
                </label>
              </div>
              <div className="space-y-1.5">
                {(profileStudent.documents || []).length === 0 ? (
                  <p className="text-xs text-slate-400">No documents uploaded yet.</p>
                ) : (
                  profileStudent.documents.map((doc, idx) => (
                    <a
                      key={idx}
                      href={resolveMediaUrl(doc.url)}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between rounded-lg border p-2 text-xs hover:bg-slate-50"
                    >
                      <span className="flex items-center gap-1.5 font-medium text-blue-700">
                        <FileCheck className="h-4 w-4" /> {doc.title}
                      </span>
                      <span className="text-slate-400">View</span>
                    </a>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* ID Card Generator Modal */}
      <Modal
        open={Boolean(idCardStudent)}
        onClose={() => setIdCardStudent(null)}
        title="Student Identity Card Generator"
        maxWidth="max-w-md"
      >
        {idCardStudent && (
          <div className="space-y-4">
            <div className="mx-auto w-72 overflow-hidden rounded-xl border-2 border-[#0B2447] bg-white shadow-lg">
              <div className="bg-[#0B2447] p-3 text-center text-white">
                <div className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  {schoolSettings.schoolName || 'School ERP'}
                </div>
                <div className="text-[10px] text-slate-300">STUDENT IDENTITY CARD</div>
              </div>
              <div className="p-4 text-center">
                {idCardStudent.photo ? (
                  <img
                    src={resolveMediaUrl(idCardStudent.photo)}
                    alt=""
                    className="mx-auto h-24 w-24 rounded-lg border-2 border-amber-500 object-cover"
                  />
                ) : (
                  <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-lg bg-blue-50 text-2xl font-bold text-blue-900">
                    {idCardStudent.firstName?.[0]}
                  </div>
                )}
                <div className="mt-2 text-base font-bold text-slate-900">
                  {idCardStudent.firstName} {idCardStudent.lastName}
                </div>
                <div className="text-xs font-semibold text-blue-700">
                  {idCardStudent.classId?.name} - Section {idCardStudent.sectionName}
                </div>
                <div className="mt-3 space-y-1 border-t pt-2 text-left text-[11px] text-slate-600">
                  <div>
                    <span className="font-semibold">Adm No:</span> {idCardStudent.admissionNo}
                  </div>
                  <div>
                    <span className="font-semibold">Father:</span>{' '}
                    {idCardStudent.parentDetails?.fatherName || '-'}
                  </div>
                  <div>
                    <span className="font-semibold">Phone:</span>{' '}
                    {idCardStudent.parentDetails?.phone || idCardStudent.phone}
                  </div>
                  <div>
                    <span className="font-semibold">Blood Group:</span>{' '}
                    {idCardStudent.bloodGroup || 'N/A'}
                  </div>
                </div>
              </div>
              <div className="bg-amber-500 py-1.5 text-center text-[10px] font-bold text-slate-950">
                Session {schoolSettings.activeSessionName || '2026-2027'}
              </div>
            </div>
            <div className="flex justify-center">
              <PrintButton label="Print ID Card" />
            </div>
          </div>
        )}
      </Modal>

      {/* Certificate & TC Generator Modal */}
      <Modal
        open={Boolean(certModal)}
        onClose={() => setCertModal(null)}
        title="Certificate & Transfer Certificate (TC) Generator"
      >
        {certModal && (
          <div className="space-y-4">
            <div className="no-print flex gap-2">
              {['Bonafide', 'Character', 'TC'].map((t) => (
                <button
                  key={t}
                  onClick={() => setCertModal({ ...certModal, type: t })}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    certModal.type === t
                      ? 'bg-[#0B2447] text-white'
                      : 'border border-slate-300 bg-white'
                  }`}
                >
                  {t} Certificate
                </button>
              ))}
            </div>

            <div className="rounded-xl border-4 border-double border-[#0B2447] p-6 text-slate-800">
              <div className="text-center">
                <h2 className="text-xl font-bold uppercase text-[#0B2447]">
                  {schoolSettings.schoolName || 'School ERP Institution'}
                </h2>
                <p className="text-xs text-slate-500">{schoolSettings.address}</p>
                <div className="mt-3 inline-block rounded-full bg-amber-100 px-4 py-1 text-xs font-bold uppercase text-amber-900">
                  {certModal.type === 'TC'
                    ? 'Transfer Certificate'
                    : `${certModal.type} Certificate`}
                </div>
              </div>
              <p className="mt-6 text-sm leading-relaxed">
                This is to certify that{' '}
                <span className="font-bold">
                  {certModal.student.firstName} {certModal.student.lastName}
                </span>
                , Son/Daughter of{' '}
                <span className="font-bold">
                  {certModal.student.parentDetails?.fatherName || 'Guardian'}
                </span>
                , bearing Admission No.{' '}
                <span className="font-bold">{certModal.student.admissionNo}</span>, is/was a
                bonafide student of{' '}
                <span className="font-bold">
                  {certModal.student.classId?.name} ({certModal.student.sectionName})
                </span>{' '}
                during the academic session {schoolSettings.activeSessionName || '2026-2027'}.
                {certModal.type === 'Character' &&
                  ' During this period, their conduct and character have been exemplary.'}
                {certModal.type === 'TC' &&
                  ` Leaving Reason: ${tcForm.leavingReason}. Conduct: ${tcForm.conduct}.`}
              </p>
              <div className="mt-10 flex justify-between text-xs font-semibold">
                <span>Date: {new Date().toLocaleDateString()}</span>
                <span>Principal Signature</span>
              </div>
            </div>

            {certModal.type === 'TC' && (
              <div className="no-print grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3">
                <Input
                  label="Leaving Reason"
                  value={tcForm.leavingReason}
                  onChange={(e) => setTcForm({ ...tcForm, leavingReason: e.target.value })}
                />
                <Input
                  label="Conduct"
                  value={tcForm.conduct}
                  onChange={(e) => setTcForm({ ...tcForm, conduct: e.target.value })}
                />
              </div>
            )}

            <div className="no-print flex justify-end gap-2">
              {certModal.type === 'TC' && (
                <button
                  onClick={handleIssueTC}
                  className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white"
                >
                  Confirm & Issue TC
                </button>
              )}
              <PrintButton label="Print Certificate" />
            </div>
          </div>
        )}
      </Modal>

      {/* Bulk Promotion Modal */}
      <Modal open={promoteOpen} onClose={() => setPromoteOpen(false)} title="Promote Selected Students">
        <form onSubmit={handlePromote} className="space-y-4">
          <p className="text-xs text-slate-600">
            Promoting <strong>{selectedIds.length}</strong> selected student(s) to next class.
          </p>
          <Select
            label="Target Class"
            required
            value={promoteTarget.toClassId}
            onChange={(e) => setPromoteTarget({ ...promoteTarget, toClassId: e.target.value })}
          >
            <option value="">Choose Target Class</option>
            {classes.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </Select>
          <Input
            label="Target Section"
            value={promoteTarget.toSectionName}
            onChange={(e) => setPromoteTarget({ ...promoteTarget, toSectionName: e.target.value })}
          />
          <button
            type="submit"
            className="rounded-lg bg-[#0B2447] px-4 py-2 text-xs font-semibold text-white"
          >
            Confirm Promotion
          </button>
        </form>
      </Modal>
    </div>
  );
}
