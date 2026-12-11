import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Upload, CheckCircle } from 'lucide-react';
import api, { resolveMediaUrl, uploadFile } from '../api/client';
import { Badge, Card, Input, Modal, PageHeader, Pagination, SearchInput, Select, usePagination } from '../components/UI';
import { useAuth } from '../context/AuthContext';

export default function HomeworkPage() {
  const { can } = useAuth();
  const [list, setList] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    classId: '',
    sectionName: 'A',
    subjectId: '',
    dueDate: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
    attachments: [],
  });
  const [viewHw, setViewHw] = useState(null);
  const [subNotes, setSubNotes] = useState('');
  const [subFile, setSubFile] = useState('');
  const [search, setSearch] = useState('');

  const loadData = async () => {
    const [hRes, cRes, sRes] = await Promise.all([
      api.get('/homework', { silentError: true }),
      can('classes', 'view')
        ? api.get('/academics/classes', { silentError: true }).catch(() => ({ data: [] }))
        : Promise.resolve({ data: [] }),
      can('subjects', 'view')
        ? api.get('/academics/subjects', { silentError: true }).catch(() => ({ data: [] }))
        : Promise.resolve({ data: [] }),
    ]);
    setList(hRes.data || []);
    setClasses(cRes.data || []);
    setSubjects(sRes.data || []);
  };

  useEffect(() => {
    loadData();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (hw) =>
        hw.title?.toLowerCase().includes(q) ||
        hw.description?.toLowerCase().includes(q) ||
        hw.classId?.name?.toLowerCase().includes(q) ||
        hw.subjectId?.name?.toLowerCase().includes(q)
    );
  }, [list, search]);
  const pag = usePagination(filtered, 20);

  const handleAttachment = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const up = await uploadFile(file, 'homework');
    setForm((prev) => ({
      ...prev,
      attachments: [...prev.attachments, { title: file.name, url: up.url }],
    }));
  };

  const createHw = async (e) => {
    e.preventDefault();
    await api.post('/homework', form);
    setModalOpen(false);
    loadData();
  };

  const submitStudentWork = async (e) => {
    e.preventDefault();
    const { data } = await api.post(`/homework/${viewHw._id}/submit`, {
      notes: subNotes,
      fileUrl: subFile,
    });
    setViewHw(data);
    setSubNotes('');
    loadData();
  };

  const reviewSub = async (subId) => {
    const marks = prompt('Enter Marks (e.g. 9/10)', '10');
    const teacherRemarks = prompt('Teacher Remarks', 'Well done!');
    const { data } = await api.put(`/homework/${viewHw._id}/review/${subId}`, {
      marks: Number(marks || 10),
      teacherRemarks,
    });
    setViewHw(data);
    loadData();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Homework & Assignment Management"
        subtitle="Create class & subject homework, upload PDFs/images, student submissions & teacher review"
        actions={
          can('homework', 'create') && (
            <button
              onClick={() =>
                setForm({
                  ...form,
                  classId: classes[0]?._id || '',
                  subjectId: subjects[0]?._id || '',
                }) || setModalOpen(true)
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950"
            >
              <Plus className="h-4 w-4" /> Assign Homework
            </button>
          )
        }
      />

      <SearchInput
        value={search}
        onChange={(v) => {
          setSearch(v);
          pag.setPage(1);
        }}
        placeholder="Search homework, class, subject..."
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {pag.paginatedItems.map((hw) => (
          <Card key={hw._id} className="p-4">
            <div className="flex justify-between">
              <Badge variant="info">
                {hw.classId?.name} - {hw.sectionName} • {hw.subjectId?.name}
              </Badge>
              <span className="text-xs text-slate-500">
                Due: {new Date(hw.dueDate).toLocaleDateString()}
              </span>
            </div>
            <h3 className="mt-2 font-bold text-slate-900">{hw.title}</h3>
            <p className="mt-1 text-xs text-slate-600">{hw.description}</p>
            {(hw.attachments || []).length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {hw.attachments.map((a, i) => (
                  <a
                    key={i}
                    href={resolveMediaUrl(a.url)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-blue-700 underline"
                  >
                    {a.title}
                  </a>
                ))}
              </div>
            )}
            <div className="mt-4 flex items-center justify-between border-t pt-3">
              <span className="text-xs text-slate-500">
                Submissions: {(hw.submissions || []).length}
              </span>
              <button
                onClick={() => setViewHw(hw)}
                className="rounded-lg bg-[#0B2447] px-3 py-1.5 text-xs font-semibold text-white"
              >
                Submissions & Review
              </button>
            </div>
          </Card>
        ))}
      </div>

      <Pagination
        page={pag.page}
        totalPages={pag.totalPages}
        totalItems={pag.totalItems}
        onPageChange={pag.setPage}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Assign New Homework">
        <form onSubmit={createHw} className="space-y-3">
          <Input
            label="Title"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          <div className="grid grid-cols-3 gap-3">
            <Select label="Class" required value={form.classId} onChange={(e) => setForm({ ...form, classId: e.target.value })}>
              <option value="">Select Class</option>
              {classes.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Select label="Subject" required value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })}>
              <option value="">Select Subject</option>
              {subjects.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name}
                </option>
              ))}
            </Select>
            <Input
              label="Due Date"
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
            />
          </div>
          <textarea
            rows={3}
            placeholder="Instructions..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full rounded-lg border p-2.5 text-sm"
          />
          <div>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold">
              <Upload className="h-3.5 w-3.5" /> Attach PDF / Image
              <input type="file" className="hidden" onChange={handleAttachment} />
            </label>
            <span className="ml-2 text-xs text-slate-500">{form.attachments.length} file(s) attached</span>
          </div>
          <button type="submit" className="rounded-lg bg-[#0B2447] px-5 py-2 text-xs font-semibold text-white">
            Publish Homework
          </button>
        </form>
      </Modal>

      <Modal open={Boolean(viewHw)} onClose={() => setViewHw(null)} title={`Homework • ${viewHw?.title}`}>
        {viewHw && (
          <div className="space-y-4">
            <form onSubmit={submitStudentWork} className="space-y-2 rounded-lg bg-slate-50 p-3">
              <h5 className="text-xs font-bold uppercase text-slate-600">Submit Assignment</h5>
              <Input
                label="Notes / Answer"
                value={subNotes}
                onChange={(e) => setSubNotes(e.target.value)}
              />
              <div className="flex items-center gap-2">
                <input
                  type="file"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      const up = await uploadFile(f, 'submissions');
                      setSubFile(up.url);
                    }
                  }}
                  className="text-xs"
                />
                <button type="submit" className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white">
                  Submit
                </button>
              </div>
            </form>

            <div className="space-y-2">
              <h5 className="text-xs font-bold uppercase text-slate-600">Submitted Work</h5>
              {(viewHw.submissions || []).map((s) => (
                <div key={s._id} className="flex items-center justify-between rounded-lg border p-3 text-xs">
                  <div>
                    <div className="font-bold">{s.studentName}</div>
                    <div>{s.notes}</div>
                    {s.teacherRemarks && (
                      <div className="text-emerald-700">
                        Marks: {s.marks} • {s.teacherRemarks}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={s.status === 'Reviewed' ? 'success' : 'warning'}>{s.status}</Badge>
                    {can('homework', 'edit') && (
                      <button
                        onClick={() => reviewSub(s._id)}
                        className="inline-flex items-center gap-1 rounded bg-blue-600 px-2 py-1 text-white"
                      >
                        <CheckCircle className="h-3 w-3" /> Review
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
