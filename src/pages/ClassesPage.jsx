import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Edit, Trash2, Users } from 'lucide-react';
import api from '../api/client';
import { Badge, Card, Input, Modal, PageHeader, Pagination, SearchInput, Select, usePagination } from '../components/UI';
import { useAuth } from '../context/AuthContext';

export default function ClassesPage() {
  const { can } = useAuth();
  const [classes, setClasses] = useState([]);
  const [search, setSearch] = useState('');
  const [sessions, setSessions] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: '',
    numericOrder: 1,
    sections: [
      { name: 'A', capacity: 40, roomNumber: '101', classTeacherId: '' },
      { name: 'B', capacity: 40, roomNumber: '102', classTeacherId: '' },
    ],
  });
  const [newSession, setNewSession] = useState('');
  const [rosterClass, setRosterClass] = useState(null);
  const [rosterStudents, setRosterStudents] = useState([]);

  const loadData = async () => {
    const [cRes, sRes, tRes] = await Promise.all([
      api.get('/academics/classes'),
      api.get('/academics/sessions'),
      api.get('/teachers'),
    ]);
    setClasses(cRes.data);
    setSessions(sRes.data);
    setTeachers(tRes.data);
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredClasses = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return classes;
    return classes.filter(
      (c) =>
        c.name?.toLowerCase().includes(q) ||
        (c.sections || []).some(
          (s) => s.name?.toLowerCase().includes(q) || s.classTeacherId?.name?.toLowerCase().includes(q)
        )
    );
  }, [classes, search]);
  const pag = usePagination(filteredClasses, 20);

  const openAdd = () => {
    setEditing(null);
    setForm({
      name: '',
      numericOrder: classes.length + 1,
      sections: [
        { name: 'A', capacity: 40, roomNumber: '', classTeacherId: '' },
        { name: 'B', capacity: 40, roomNumber: '', classTeacherId: '' },
      ],
    });
    setModalOpen(true);
  };

  const openEdit = (c) => {
    setEditing(c._id);
    setForm({
      name: c.name,
      numericOrder: c.numericOrder || 1,
      sections: (c.sections || []).map((s) => ({
        name: s.name,
        capacity: s.capacity,
        roomNumber: s.roomNumber || '',
        classTeacherId: s.classTeacherId?._id || s.classTeacherId || '',
      })),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const cleanForm = {
      ...form,
      sections: form.sections.map((s) => ({
        ...s,
        classTeacherId: s.classTeacherId || null,
      })),
    };
    if (editing) {
      await api.put(`/academics/classes/${editing}`, cleanForm);
    } else {
      await api.post('/academics/classes', cleanForm);
    }
    setModalOpen(false);
    loadData();
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this class?')) return;
    await api.delete(`/academics/classes/${id}`);
    loadData();
  };

  const addSession = async (e) => {
    e.preventDefault();
    if (!newSession.trim()) return;
    await api.post('/academics/sessions', { name: newSession, isActive: false });
    setNewSession('');
    loadData();
  };

  const viewStudents = async (cls) => {
    setRosterClass(cls);
    const { data } = await api.get('/students', { params: { classId: cls._id } });
    setRosterStudents(data);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Class, Section & Session Management"
        subtitle="Manage classes, sections (A, B...), class teachers, strength, available seats & empty classes"
        actions={
          can('classes', 'create') && (
            <button
              onClick={openAdd}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950"
            >
              <Plus className="h-4 w-4" /> Create Class
            </button>
          )
        }
      />

      {/* Academic Sessions */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase text-slate-500">Academic Sessions:</span>
            {sessions.map((s) => (
              <button
                key={s._id}
                onClick={() => api.put(`/academics/sessions/${s._id}/activate`).then(loadData)}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  s.isActive
                    ? 'bg-emerald-600 text-white'
                    : 'border border-slate-300 bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {s.name} {s.isActive ? '(Active)' : ''}
              </button>
            ))}
          </div>
          <form onSubmit={addSession} className="flex gap-2">
            <input
              type="text"
              placeholder="e.g. 2027-2028"
              value={newSession}
              onChange={(e) => setNewSession(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
            />
            <button type="submit" className="rounded-lg bg-[#0B2447] px-3 py-1.5 text-xs font-semibold text-white">
              Add Session
            </button>
          </form>
        </div>
      </Card>

      {/* Class Cards */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            pag.setPage(1);
          }}
          placeholder="Search class, section, class teacher..."
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {pag.paginatedItems.map((cls) => (
          <Card key={cls._id} className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{cls.name}</h3>
                <p className="text-xs text-slate-500">
                  Strength: <strong>{cls.totalStrength}</strong> / {cls.totalCapacity} • Available Seats:{' '}
                  <strong className="text-emerald-700">{cls.availableSeats}</strong>
                </p>
              </div>
              {cls.isEmpty ? (
                <Badge variant="warning">Empty Class</Badge>
              ) : (
                <Badge variant="success">Active</Badge>
              )}
            </div>

            <div className="mt-4 space-y-2">
              {(cls.sections || []).map((sec, idx) => (
                <div key={idx} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs">
                  <div>
                    <span className="font-bold text-slate-800">Section {sec.name}</span>
                    <span className="ml-2 text-slate-500">Room {sec.roomNumber || '-'}</span>
                    <div className="text-[11px] text-slate-500">
                      Class Teacher: {sec.classTeacherId?.name || 'Unassigned'}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold">
                      {sec.strength || 0}/{sec.capacity}
                    </div>
                    <div className="text-[11px] text-emerald-700">{sec.availableSeats} free</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 flex justify-between border-t pt-3">
              <button
                onClick={() => viewStudents(cls)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
              >
                <Users className="h-3.5 w-3.5" /> Student List
              </button>
              <div className="flex gap-1">
                {can('classes', 'edit') && (
                  <button onClick={() => openEdit(cls)} className="rounded p-1.5 text-blue-600 hover:bg-blue-50">
                    <Edit className="h-4 w-4" />
                  </button>
                )}
                {can('classes', 'delete') && (
                  <button
                    onClick={() => handleDelete(cls._id)}
                    className="rounded p-1.5 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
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

      {/* Create/Edit Class Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Class & Sections' : 'Create New Class'}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Class Name (e.g. Class 1)"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <Input
              label="Order"
              type="number"
              value={form.numericOrder}
              onChange={(e) => setForm({ ...form, numericOrder: Number(e.target.value) })}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase text-slate-600">Sections</label>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    sections: [
                      ...form.sections,
                      {
                        name: String.fromCharCode(65 + form.sections.length),
                        capacity: 40,
                        roomNumber: '',
                        classTeacherId: '',
                      },
                    ],
                  })
                }
                className="text-xs font-semibold text-blue-700 hover:underline"
              >
                + Add Section
              </button>
            </div>
            {form.sections.map((sec, i) => (
              <div key={i} className="grid grid-cols-4 gap-2 rounded-lg border p-2.5">
                <Input
                  label="Section"
                  value={sec.name}
                  onChange={(e) => {
                    const next = [...form.sections];
                    next[i].name = e.target.value;
                    setForm({ ...form, sections: next });
                  }}
                />
                <Input
                  label="Capacity"
                  type="number"
                  value={sec.capacity}
                  onChange={(e) => {
                    const next = [...form.sections];
                    next[i].capacity = Number(e.target.value);
                    setForm({ ...form, sections: next });
                  }}
                />
                <Input
                  label="Room"
                  value={sec.roomNumber}
                  onChange={(e) => {
                    const next = [...form.sections];
                    next[i].roomNumber = e.target.value;
                    setForm({ ...form, sections: next });
                  }}
                />
                <Select
                  label="Class Teacher"
                  value={sec.classTeacherId}
                  onChange={(e) => {
                    const next = [...form.sections];
                    next[i].classTeacherId = e.target.value;
                    setForm({ ...form, sections: next });
                  }}
                >
                  <option value="">Unassigned</option>
                  {teachers.map((t) => (
                    <option key={t._id} value={t._id}>
                      {t.name}
                    </option>
                  ))}
                </Select>
              </div>
            ))}
          </div>
          <div className="flex justify-end">
            <button type="submit" className="rounded-lg bg-[#0B2447] px-5 py-2 text-xs font-semibold text-white">
              Save Class
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(rosterClass)}
        onClose={() => setRosterClass(null)}
        title={`Students in ${rosterClass?.name}`}
      >
        <div className="space-y-2">
          {rosterStudents.length === 0 ? (
            <p className="text-sm text-slate-500">No students enrolled in this class yet.</p>
          ) : (
            rosterStudents.map((st) => (
              <div key={st._id} className="flex justify-between rounded-lg bg-slate-50 p-3 text-sm">
                <span className="font-semibold">
                  {st.firstName} {st.lastName}
                </span>
                <span className="text-xs text-slate-500">
                  Adm: {st.admissionNo} • Sec {st.sectionName}
                </span>
              </div>
            ))
          )}
        </div>
      </Modal>
    </div>
  );
}
