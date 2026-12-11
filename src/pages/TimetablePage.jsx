import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import api from '../api/client';
import { Badge, Card, Input, PageHeader, Pagination, SearchInput, Select, usePagination } from '../components/UI';
import { useAuth } from '../context/AuthContext';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function TimetablePage() {
  const { can } = useAuth();
  const [viewMode, setViewMode] = useState('class'); // class | teacher | subject
  const [classes, setClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [rows, setRows] = useState([]);

  const [filterClass, setFilterClass] = useState('');
  const [filterSection, setFilterSection] = useState('A');
  const [filterTeacher, setFilterTeacher] = useState('');
  const [filterSubject, setFilterSubject] = useState('');
  const [search, setSearch] = useState('');

  const [editDay, setEditDay] = useState('Monday');
  const [periods, setPeriods] = useState([
    { periodNo: 1, startTime: '08:00', endTime: '08:45', type: 'Class', subjectId: '', teacherId: '', room: '101', label: '' },
    { periodNo: 2, startTime: '09:30', endTime: '09:50', type: 'Break', subjectId: '', teacherId: '', room: '', label: 'Short Break' },
  ]);

  const loadMeta = async () => {
    const [cRes, tRes, sRes] = await Promise.all([
      api.get('/academics/classes'),
      api.get('/teachers'),
      api.get('/academics/subjects'),
    ]);
    setClasses(cRes.data);
    setTeachers(tRes.data);
    setSubjects(sRes.data);
    if (cRes.data[0] && !filterClass) setFilterClass(cRes.data[0]._id);
  };

  useEffect(() => {
    loadMeta();
  }, []);

  const loadTimetable = async () => {
    const params = {};
    if (viewMode === 'class' && filterClass) {
      params.classId = filterClass;
      params.sectionName = filterSection;
    }
    if (viewMode === 'teacher' && filterTeacher) params.teacherId = filterTeacher;
    if (viewMode === 'subject' && filterSubject) params.subjectId = filterSubject;

    const { data } = await api.get('/timetable', { params });
    setRows(data);
  };

  useEffect(() => {
    loadTimetable();
  }, [viewMode, filterClass, filterSection, filterTeacher, filterSubject]);

  const saveDayTimetable = async (e) => {
    e.preventDefault();
    if (!filterClass) return window.__erpToast?.warning('Select a class first');
    const cleanPeriods = periods.map((p, idx) => ({
      ...p,
      periodNo: idx + 1,
      subjectId: p.subjectId || null,
      teacherId: p.teacherId || null,
    }));
    await api.post('/timetable', {
      classId: filterClass,
      sectionName: filterSection,
      day: editDay,
      periods: cleanPeriods,
    });
    window.__erpToast?.success(`Saved ${editDay} timetable`);
    loadTimetable();
  };

  // Free periods summary for selected teacher
  const assignedTeacherIdsInView = new Set(
    rows.flatMap((r) => r.periods.map((p) => String(p.teacherId?._id || p.teacherId || '')))
  );

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.day?.toLowerCase().includes(q) ||
        r.classId?.name?.toLowerCase().includes(q) ||
        (r.periods || []).some(
          (p) =>
            p.subjectId?.name?.toLowerCase().includes(q) ||
            p.teacherId?.name?.toLowerCase().includes(q) ||
            p.room?.toLowerCase().includes(q)
        )
    );
  }, [rows, search]);
  const pag = usePagination(filteredRows, 20);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Timetable & Schedule Management"
        subtitle="Class-wise, teacher-wise & subject-wise timetables, break/lunch slots, rooms & free periods"
        actions={
          <div className="flex gap-2">
            {[
              { id: 'class', label: 'Class-wise' },
              { id: 'teacher', label: 'Teacher-wise' },
              { id: 'subject', label: 'Subject-wise' },
            ].map((m) => (
              <button
                key={m.id}
                onClick={() => setViewMode(m.id)}
                className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                  viewMode === m.id ? 'bg-[#0B2447] text-white' : 'border border-slate-300 bg-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        }
      />

      <Card className="p-4 flex flex-wrap gap-3">
        {viewMode === 'class' && (
          <>
            <Select label="Class" value={filterClass} onChange={(e) => setFilterClass(e.target.value)}>
              {classes.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Input
              label="Section"
              value={filterSection}
              onChange={(e) => setFilterSection(e.target.value)}
            />
          </>
        )}
        {viewMode === 'teacher' && (
          <Select label="Teacher" value={filterTeacher} onChange={(e) => setFilterTeacher(e.target.value)}>
            <option value="">All Teachers</option>
            {teachers.map((t) => (
              <option key={t._id} value={t._id}>
                {t.name}
              </option>
            ))}
          </Select>
        )}
        {viewMode === 'subject' && (
          <Select label="Subject" value={filterSubject} onChange={(e) => setFilterSubject(e.target.value)}>
            <option value="">All Subjects</option>
            {subjects.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name}
              </option>
            ))}
          </Select>
        )}
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            pag.setPage(1);
          }}
          placeholder="Search day, class, subject, teacher..."
          className="w-full sm:w-64 sm:self-end"
        />
      </Card>

      {/* Display Weekly Timetable */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {pag.paginatedItems.map((row) => (
          <Card key={row._id} className="p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">
                {row.day} • {row.classId?.name} ({row.sectionName})
              </h3>
              <Badge variant="info">{row.periods.length} Slots</Badge>
            </div>
            <div className="space-y-2">
              {row.periods.map((p, idx) => (
                <div
                  key={idx}
                  className={`flex items-center justify-between rounded-lg px-3 py-2 text-xs ${
                    p.type === 'Break' || p.type === 'Lunch'
                      ? 'bg-amber-50 text-amber-900'
                      : 'bg-slate-50 text-slate-800'
                  }`}
                >
                  <div>
                    <span className="font-bold">
                      P{p.periodNo} ({p.startTime} - {p.endTime})
                    </span>
                    <span className="ml-2 font-semibold">
                      {p.type === 'Class' || p.type === 'Special'
                        ? p.subjectId?.name || p.label || 'Class'
                        : p.label || p.type}
                    </span>
                  </div>
                  <div className="text-right text-slate-500">
                    {p.teacherId?.name && <span>{p.teacherId.name}</span>}
                    {p.room && <span className="ml-2">• Room {p.room}</span>}
                  </div>
                </div>
              ))}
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

      {/* Builder for Class-wise Timetable */}
      {can('timetable', 'create') && viewMode === 'class' && (
        <Card className="p-5">
          <h3 className="mb-3 text-sm font-bold text-slate-900">Create / Update Day Timetable</h3>
          <form onSubmit={saveDayTimetable} className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <Select label="Day" value={editDay} onChange={(e) => setEditDay(e.target.value)}>
                {DAYS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </Select>
              <button
                type="button"
                onClick={() =>
                  setPeriods([
                    ...periods,
                    {
                      periodNo: periods.length + 1,
                      startTime: '10:00',
                      endTime: '10:45',
                      type: 'Class',
                      subjectId: '',
                      teacherId: '',
                      room: '101',
                      label: '',
                    },
                  ])
                }
                className="mt-5 inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-semibold"
              >
                <Plus className="h-3.5 w-3.5" /> Add Period / Break / Lunch
              </button>
            </div>

            <div className="space-y-2">
              {periods.map((p, idx) => (
                <div key={idx} className="grid grid-cols-2 gap-2 rounded-lg border p-2.5 sm:grid-cols-7">
                  <Select
                    label="Type"
                    value={p.type}
                    onChange={(e) => {
                      const next = [...periods];
                      next[idx].type = e.target.value;
                      setPeriods(next);
                    }}
                  >
                    <option value="Class">Class</option>
                    <option value="Break">Break</option>
                    <option value="Lunch">Lunch</option>
                    <option value="Special">Special Class</option>
                  </Select>
                  <Input
                    label="Start"
                    type="time"
                    value={p.startTime}
                    onChange={(e) => {
                      const next = [...periods];
                      next[idx].startTime = e.target.value;
                      setPeriods(next);
                    }}
                  />
                  <Input
                    label="End"
                    type="time"
                    value={p.endTime}
                    onChange={(e) => {
                      const next = [...periods];
                      next[idx].endTime = e.target.value;
                      setPeriods(next);
                    }}
                  />
                  <Select
                    label="Subject"
                    value={p.subjectId}
                    onChange={(e) => {
                      const next = [...periods];
                      next[idx].subjectId = e.target.value;
                      setPeriods(next);
                    }}
                  >
                    <option value="">None</option>
                    {subjects.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.name}
                      </option>
                    ))}
                  </Select>
                  <Select
                    label="Teacher"
                    value={p.teacherId}
                    onChange={(e) => {
                      const next = [...periods];
                      next[idx].teacherId = e.target.value;
                      setPeriods(next);
                    }}
                  >
                    <option value="">None</option>
                    {teachers.map((t) => (
                      <option key={t._id} value={t._id}>
                        {t.name}
                      </option>
                    ))}
                  </Select>
                  <Input
                    label="Room / Label"
                    value={p.type === 'Break' || p.type === 'Lunch' ? p.label : p.room}
                    onChange={(e) => {
                      const next = [...periods];
                      if (p.type === 'Break' || p.type === 'Lunch') next[idx].label = e.target.value;
                      else next[idx].room = e.target.value;
                      setPeriods(next);
                    }}
                  />
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={() => setPeriods(periods.filter((_, i) => i !== idx))}
                      className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <button type="submit" className="rounded-lg bg-[#0B2447] px-5 py-2 text-xs font-semibold text-white">
              Save Timetable
            </button>
          </form>
        </Card>
      )}

      {/* Free Teachers Indicator */}
      <Card className="p-4">
        <h4 className="mb-2 text-xs font-bold uppercase text-slate-500">
          Teachers Not Scheduled in Current Filter View (Free)
        </h4>
        <div className="flex flex-wrap gap-2">
          {teachers
            .filter((t) => !assignedTeacherIdsInView.has(String(t._id)))
            .map((t) => (
              <Badge key={t._id} variant="success">
                {t.name}
              </Badge>
            ))}
        </div>
      </Card>
    </div>
  );
}
