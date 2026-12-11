import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Award, FileText } from 'lucide-react';
import api from '../api/client';
import { Badge, Card, Input, Modal, PageHeader, Pagination, PrintButton, SearchInput, Select, usePagination } from '../components/UI';
import { useAuth } from '../context/AuthContext';

export default function ExamsPage() {
  const { can } = useAuth();
  const [tab, setTab] = useState('exams');
  const [exams, setExams] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [students, setStudents] = useState([]);

  const [examModal, setExamModal] = useState(false);
  const [examForm, setExamForm] = useState({
    name: '',
    examType: 'Unit Test',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    published: true,
  });

  // Marks entry state
  const [selectedExam, setSelectedExam] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [marksMap, setMarksMap] = useState({});
  const [results, setResults] = useState([]);
  const [reportCard, setReportCard] = useState(null);
  const [search, setSearch] = useState('');

  const loadMeta = async () => {
    const [eRes, cRes, sRes, stRes] = await Promise.all([
      api.get('/exams', { silentError: true }),
      can('classes', 'view')
        ? api.get('/academics/classes', { silentError: true }).catch(() => ({ data: [] }))
        : Promise.resolve({ data: [] }),
      can('subjects', 'view')
        ? api.get('/academics/subjects', { silentError: true }).catch(() => ({ data: [] }))
        : Promise.resolve({ data: [] }),
      can('students', 'view')
        ? api.get('/students', { silentError: true }).catch(() => ({ data: [] }))
        : Promise.resolve({ data: [] }),
    ]);
    setExams(eRes.data || []);
    setClasses(cRes.data || []);
    setSubjects(sRes.data || []);
    setStudents(stRes.data || []);
    if (eRes.data?.[0] && !selectedExam) setSelectedExam(eRes.data[0]._id);
    if (cRes.data?.[0] && !selectedClass) setSelectedClass(cRes.data[0]._id);
    if (sRes.data?.[0] && !selectedSubject) setSelectedSubject(sRes.data[0]._id);
  };

  useEffect(() => {
    loadMeta();
  }, []);

  const loadResults = async () => {
    if (!selectedExam) return;
    const { data } = await api.get(`/exams/results/${selectedExam}`, {
      params: { classId: selectedClass || undefined },
    });
    setResults(data);
  };

  useEffect(() => {
    if (tab === 'results') loadResults();
  }, [tab, selectedExam, selectedClass]);

  const classStudents = students.filter(
    (s) => !selectedClass || String(s.classId?._id || s.classId) === String(selectedClass)
  );

  const q = search.trim().toLowerCase();
  const filteredExams = useMemo(
    () => exams.filter((ex) => !q || ex.name?.toLowerCase().includes(q) || ex.examType?.toLowerCase().includes(q)),
    [exams, q]
  );
  const filteredClassStudents = useMemo(
    () =>
      classStudents.filter(
        (st) =>
          !q ||
          `${st.firstName} ${st.lastName}`.toLowerCase().includes(q) ||
          (st.admissionNo || '').toLowerCase().includes(q)
      ),
    [classStudents, q]
  );
  const filteredResults = useMemo(
    () =>
      results.filter(
        (r) =>
          !q ||
          `${r.student?.firstName || ''} ${r.student?.lastName || ''}`.toLowerCase().includes(q)
      ),
    [results, q]
  );
  const examPag = usePagination(filteredExams, 20);
  const marksPag = usePagination(filteredClassStudents, 20);
  const resPag = usePagination(filteredResults, 20);

  const createExam = async (e) => {
    e.preventDefault();
    await api.post('/exams', { ...examForm, classIds: classes.map((c) => c._id) });
    setExamModal(false);
    loadMeta();
  };

  const saveMarks = async () => {
    const entries = classStudents.map((st) => ({
      studentId: st._id,
      marksObtained: Number(marksMap[st._id] || 0),
    }));
    await api.post('/exams/marks/bulk', {
      examId: selectedExam,
      classId: selectedClass,
      subjectId: selectedSubject,
      maxMarks: 100,
      passingMarks: 33,
      entries,
    });
    window.__erpToast?.success('Marks saved!');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Examination & Result Management"
        subtitle="Unit Tests, Half Yearly, Annual & Practical exams, marks entry, auto grading, rankings & report cards"
        actions={
          <div className="flex gap-2">
            {[
              { id: 'exams', label: 'Examinations' },
              ...(can('exams', 'create') ? [{ id: 'marks', label: 'Marks Entry' }] : []),
              { id: 'results', label: 'Results & Report Cards' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                  tab === t.id ? 'bg-[#0B2447] text-white' : 'border border-slate-300 bg-white'
                }`}
              >
                {t.label}
              </button>
            ))}
            {can('exams', 'create') && (
              <button
                onClick={() => setExamModal(true)}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950"
              >
                <Plus className="h-4 w-4" /> Create Exam
              </button>
            )}
          </div>
        }
      />

      <SearchInput
        value={search}
        onChange={(v) => {
          setSearch(v);
          examPag.setPage(1);
          marksPag.setPage(1);
          resPag.setPage(1);
        }}
        placeholder="Search exam, student name, admission no..."
      />

      {tab === 'exams' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {examPag.paginatedItems.map((ex) => (
              <Card key={ex._id} className="p-4">
                <div className="flex justify-between">
                  <Badge variant="info">{ex.examType}</Badge>
                  <Badge variant={ex.published ? 'success' : 'warning'}>
                    {ex.published ? 'Published' : 'Draft'}
                  </Badge>
                </div>
                <h3 className="mt-2 font-bold text-slate-900">{ex.name}</h3>
                <p className="mt-1 text-xs text-slate-500">
                  {new Date(ex.startDate).toLocaleDateString()} – {new Date(ex.endDate).toLocaleDateString()}
                </p>
              </Card>
            ))}
          </div>
          <Pagination
            page={examPag.page}
            totalPages={examPag.totalPages}
            totalItems={examPag.totalItems}
            onPageChange={examPag.setPage}
          />
        </div>
      )}

      {tab === 'marks' && (
        <Card className="p-5 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Select label="Exam" value={selectedExam} onChange={(e) => setSelectedExam(e.target.value)}>
              {exams.map((ex) => (
                <option key={ex._id} value={ex._id}>
                  {ex.name}
                </option>
              ))}
            </Select>
            <Select label="Class" value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)}>
              {classes.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Select label="Subject" value={selectedSubject} onChange={(e) => setSelectedSubject(e.target.value)}>
              {subjects.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name} ({s.code})
                </option>
              ))}
            </Select>
          </div>

          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="p-3">Student</th>
                <th className="p-3">Adm No</th>
                <th className="p-3">Marks Obtained (Out of 100)</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {marksPag.paginatedItems.map((st) => (
                <tr key={st._id}>
                  <td className="p-3 font-semibold">
                    {st.firstName} {st.lastName}
                  </td>
                  <td className="p-3 text-xs">{st.admissionNo}</td>
                  <td className="p-3">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={marksMap[st._id] ?? ''}
                      onChange={(e) => setMarksMap({ ...marksMap, [st._id]: e.target.value })}
                      className="w-28 rounded-lg border px-3 py-1.5 text-sm"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination
            page={marksPag.page}
            totalPages={marksPag.totalPages}
            totalItems={marksPag.totalItems}
            onPageChange={marksPag.setPage}
          />

          {can('exams', 'create') && (
            <button onClick={saveMarks} className="rounded-lg bg-emerald-600 px-5 py-2 text-xs font-semibold text-white">
              Save Subject Marks
            </button>
          )}
        </Card>
      )}

      {tab === 'results' && (
        <Card className="p-5 space-y-4">
          <div className="flex flex-wrap gap-3">
            <Select label="Select Exam" value={selectedExam} onChange={(e) => setSelectedExam(e.target.value)}>
              {exams.map((ex) => (
                <option key={ex._id} value={ex._id}>
                  {ex.name}
                </option>
              ))}
            </Select>
            <Select label="Filter Class" value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)}>
              <option value="">All Classes</option>
              {classes.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>

          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="p-3">Rank</th>
                <th className="p-3">Student</th>
                <th className="p-3">Total Marks</th>
                <th className="p-3">Percentage</th>
                <th className="p-3">Grade</th>
                <th className="p-3">Result</th>
                <th className="p-3 text-right">Report Card</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {resPag.paginatedItems.map((r) => (
                <tr key={r.student._id}>
                  <td className="p-3 font-bold text-amber-600">#{r.rank}</td>
                  <td className="p-3 font-semibold">
                    {r.student.firstName} {r.student.lastName}
                  </td>
                  <td className="p-3">
                    {r.totalObtained} / {r.totalMax}
                  </td>
                  <td className="p-3 font-bold">{r.percentage}%</td>
                  <td className="p-3">
                    <Badge variant="info">{r.grade}</Badge>
                  </td>
                  <td className="p-3">
                    <Badge variant={r.resultStatus === 'PASS' ? 'success' : 'danger'}>
                      {r.resultStatus}
                    </Badge>
                  </td>
                  <td className="p-3 text-right">
                    <button
                      onClick={() => setReportCard(r)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0B2447] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      <FileText className="h-3.5 w-3.5" /> Report Card
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination
            page={resPag.page}
            totalPages={resPag.totalPages}
            totalItems={resPag.totalItems}
            onPageChange={resPag.setPage}
          />
        </Card>
      )}

      <Modal open={examModal} onClose={() => setExamModal(false)} title="Create New Examination">
        <form onSubmit={createExam} className="space-y-3">
          <Input
            label="Exam Title"
            required
            value={examForm.name}
            onChange={(e) => setExamForm({ ...examForm, name: e.target.value })}
          />
          <Select
            label="Exam Type"
            value={examForm.examType}
            onChange={(e) => setExamForm({ ...examForm, examType: e.target.value })}
          >
            <option value="Unit Test">Unit Test</option>
            <option value="Half Yearly">Half Yearly Exam</option>
            <option value="Annual">Annual Exam</option>
            <option value="Practical">Practical Exam</option>
          </Select>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Start Date"
              type="date"
              value={examForm.startDate}
              onChange={(e) => setExamForm({ ...examForm, startDate: e.target.value })}
            />
            <Input
              label="End Date"
              type="date"
              value={examForm.endDate}
              onChange={(e) => setExamForm({ ...examForm, endDate: e.target.value })}
            />
          </div>
          <button type="submit" className="rounded-lg bg-[#0B2447] px-5 py-2 text-xs font-semibold text-white">
            Create Exam
          </button>
        </form>
      </Modal>

      <Modal open={Boolean(reportCard)} onClose={() => setReportCard(null)} title="Student Academic Report Card">
        {reportCard && (
          <div className="space-y-4">
            <div className="rounded-xl border-2 border-[#0B2447] p-5">
              <div className="flex justify-between border-b pb-3">
                <div>
                  <h3 className="text-lg font-bold text-[#0B2447]">ACADEMIC REPORT CARD</h3>
                  <p className="text-xs text-slate-500">
                    {reportCard.student.firstName} {reportCard.student.lastName} • {reportCard.className}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-xl font-bold text-amber-600">{reportCard.percentage}%</div>
                  <div className="text-xs font-bold">
                    Rank #{reportCard.rank} • Grade {reportCard.grade}
                  </div>
                </div>
              </div>
              <table className="mt-4 w-full text-left text-xs">
                <thead className="border-b bg-slate-50">
                  <tr>
                    <th className="p-2">Subject</th>
                    <th className="p-2">Max Marks</th>
                    <th className="p-2">Obtained</th>
                    <th className="p-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {reportCard.subjects.map((sub, i) => (
                    <tr key={i}>
                      <td className="p-2 font-semibold">{sub.subjectName}</td>
                      <td className="p-2">{sub.maxMarks}</td>
                      <td className="p-2 font-bold">{sub.marksObtained}</td>
                      <td className="p-2">{sub.passed ? 'Pass' : 'Fail'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end">
              <PrintButton label="Print Report Card" />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
