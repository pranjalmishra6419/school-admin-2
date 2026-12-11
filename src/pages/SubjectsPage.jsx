import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Edit, Trash2 } from 'lucide-react';
import api from '../api/client';
import { Badge, Card, Input, Modal, PageHeader, Pagination, SearchInput, Select, usePagination } from '../components/UI';
import { useAuth } from '../context/AuthContext';

const emptySubject = {
  name: '',
  code: '',
  type: 'Theory',
  category: 'Compulsory',
  maxMarks: 100,
  passingMarks: 33,
  classIds: [],
  teacherIds: [],
};

export default function SubjectsPage() {
  const { can } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [classes, setClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptySubject);

  const loadData = async () => {
    const [sRes, cRes, tRes] = await Promise.all([
      api.get('/academics/subjects'),
      api.get('/academics/classes'),
      api.get('/teachers'),
    ]);
    setSubjects(sRes.data);
    setClasses(cRes.data);
    setTeachers(tRes.data);
  };

  useEffect(() => {
    loadData();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return subjects;
    return subjects.filter(
      (s) =>
        s.name?.toLowerCase().includes(q) ||
        s.code?.toLowerCase().includes(q) ||
        (s.teacherIds || []).some((t) => t.name?.toLowerCase().includes(q))
    );
  }, [subjects, search]);
  const pag = usePagination(filtered, 20);

  const handleSave = async (e) => {
    e.preventDefault();
    if (editing) {
      await api.put(`/academics/subjects/${editing}`, form);
    } else {
      await api.post('/academics/subjects', form);
    }
    setModalOpen(false);
    loadData();
  };

  const openEdit = (s) => {
    setEditing(s._id);
    setForm({
      ...s,
      classIds: (s.classIds || []).map((c) => c._id || c),
      teacherIds: (s.teacherIds || []).map((t) => t._id || t),
    });
    setModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete subject?')) return;
    await api.delete(`/academics/subjects/${id}`);
    loadData();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subject Management"
        subtitle="Manage theory/practical subjects, compulsory/optional categories, marks config & teacher/class mapping"
        actions={
          can('subjects', 'create') && (
            <button
              onClick={() => {
                setEditing(null);
                setForm(emptySubject);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950"
            >
              <Plus className="h-4 w-4" /> Add Subject
            </button>
          )
        }
      />

      <Card className="p-4 overflow-x-auto">
        <div className="mb-4">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              pag.setPage(1);
            }}
            placeholder="Search subject, code, teacher..."
          />
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-3">Subject & Code</th>
              <th className="p-3">Type / Category</th>
              <th className="p-3">Marks (Max / Pass)</th>
              <th className="p-3">Assigned Classes</th>
              <th className="p-3">Teachers</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {pag.paginatedItems.map((sub) => (
              <tr key={sub._id} className="hover:bg-slate-50">
                <td className="p-3">
                  <div className="font-bold text-slate-900">{sub.name}</div>
                  <div className="font-mono text-xs text-slate-500">{sub.code}</div>
                </td>
                <td className="p-3 space-x-1">
                  <Badge variant="info">{sub.type}</Badge>
                  <Badge variant={sub.category === 'Compulsory' ? 'success' : 'warning'}>
                    {sub.category}
                  </Badge>
                </td>
                <td className="p-3 text-xs">
                  {sub.maxMarks} / {sub.passingMarks}
                </td>
                <td className="p-3 text-xs">
                  {(sub.classIds || []).map((c) => c.name).join(', ') || '-'}
                </td>
                <td className="p-3 text-xs">
                  {(sub.teacherIds || []).map((t) => t.name).join(', ') || '-'}
                </td>
                <td className="p-3 text-right">
                  {can('subjects', 'edit') && (
                    <button onClick={() => openEdit(sub)} className="rounded p-1.5 text-blue-600 hover:bg-blue-50">
                      <Edit className="h-4 w-4" />
                    </button>
                  )}
                  {can('subjects', 'delete') && (
                    <button onClick={() => handleDelete(sub._id)} className="rounded p-1.5 text-rose-600 hover:bg-rose-50">
                      <Trash2 className="h-4 w-4" />
                    </button>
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Subject' : 'Add Subject'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Subject Name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <Input
              label="Subject Code"
              required
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
            />
            <Select label="Type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="Theory">Theory</option>
              <option value="Practical">Practical</option>
              <option value="Both">Both</option>
            </Select>
            <Select
              label="Category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              <option value="Compulsory">Compulsory</option>
              <option value="Optional">Optional</option>
            </Select>
            <Input
              label="Maximum Marks"
              type="number"
              value={form.maxMarks}
              onChange={(e) => setForm({ ...form, maxMarks: Number(e.target.value) })}
            />
            <Input
              label="Passing Marks"
              type="number"
              value={form.passingMarks}
              onChange={(e) => setForm({ ...form, passingMarks: Number(e.target.value) })}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Assign to Classes</label>
            <div className="flex flex-wrap gap-2">
              {classes.map((c) => (
                <label key={c._id} className="flex items-center gap-1 rounded border px-2 py-1 text-xs">
                  <input
                    type="checkbox"
                    checked={form.classIds.includes(c._id)}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        classIds: e.target.checked
                          ? [...form.classIds, c._id]
                          : form.classIds.filter((x) => x !== c._id),
                      })
                    }
                  />
                  {c.name}
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Assign Teachers</label>
            <div className="flex flex-wrap gap-2">
              {teachers.map((t) => (
                <label key={t._id} className="flex items-center gap-1 rounded border px-2 py-1 text-xs">
                  <input
                    type="checkbox"
                    checked={form.teacherIds.includes(t._id)}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        teacherIds: e.target.checked
                          ? [...form.teacherIds, t._id]
                          : form.teacherIds.filter((x) => x !== t._id),
                      })
                    }
                  />
                  {t.name}
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" className="rounded-lg bg-[#0B2447] px-5 py-2 text-xs font-semibold text-white">
              Save Subject
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
