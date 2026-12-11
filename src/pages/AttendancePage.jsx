import React, { useEffect, useMemo, useState } from 'react';
import { Check, Upload, FileSpreadsheet } from 'lucide-react';
import api from '../api/client';
import { Badge, Card, Input, Modal, PageHeader, Pagination, SearchInput, Select, usePagination } from '../components/UI';
import { useAuth } from '../context/AuthContext';

export default function AttendancePage() {
  const { user, can } = useAuth();
  const [tab, setTab] = useState(can('attendance', 'create') ? 'mark' : 'report');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [targetType, setTargetType] = useState(
    user?.role === 'Peon' || user?.role === 'Chowkidar' ? 'Staff' : 'Student'
  );
  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState('');

  const [entities, setEntities] = useState([]);
  const [search, setSearch] = useState('');
  const [statuses, setStatuses] = useState({});
  const [lateTimes, setLateTimes] = useState({});
  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [leaveForm, setLeaveForm] = useState({
    applicantType: 'Teacher',
    applicantId: '',
    applicantName: '',
    fromDate: '',
    toDate: '',
    leaveType: 'Casual Leave',
    reason: '',
  });
  const [biometricOpen, setBiometricOpen] = useState(false);
  const [biometricText, setBiometricText] = useState('');

  const loadMeta = async () => {
    const [cRes, lvRes] = await Promise.all([
      can('classes', 'view')
        ? api.get('/academics/classes', { silentError: true }).catch(() => ({ data: [] }))
        : Promise.resolve({ data: [] }),
      api.get('/attendance/leaves', { silentError: true }).catch(() => ({ data: [] })),
    ]);
    setClasses(cRes.data || []);
    setLeaves(lvRes.data || []);
  };

  useEffect(() => {
    loadMeta();
  }, []);

  const loadRosterAndRecords = async () => {
    let list = [];
    if (targetType === 'Student' && can('students', 'view')) {
      const { data } = await api.get('/students', { params: { classId, status: 'Active' }, silentError: true }).catch(() => ({ data: [] }));
      list = data.map((s) => ({
        _id: s._id,
        name: `${s.firstName} ${s.lastName}`,
        sub: `${s.admissionNo} • ${s.classId?.name || ''}-${s.sectionName}`,
        classId: s.classId?._id,
        sectionName: s.sectionName,
      }));
    } else if (targetType === 'Teacher' && can('teachers', 'view')) {
      const { data } = await api.get('/teachers', { silentError: true }).catch(() => ({ data: [] }));
      list = data.map((t) => ({ _id: t._id, name: t.name, sub: t.employeeId }));
    } else if (targetType === 'Staff' && can('staff', 'view')) {
      const { data } = await api.get('/staff', { silentError: true }).catch(() => ({ data: [] }));
      list = data.map((s) => ({ _id: s._id, name: s.name, sub: `${s.employeeId} (${s.roleType})` }));
    }
    setEntities(list);

    const [attRes, sumRes] = await Promise.all([
      api
        .get('/attendance', {
          params: {
            ...(can('attendance', 'create') ? { date } : { month }),
            targetType,
            classId: classId || undefined,
          },
          silentError: true,
        })
        .catch(() => ({ data: [] })),
      api.get('/attendance/summary', { params: { month, targetType }, silentError: true }).catch(() => ({ data: [] })),
    ]);
    setRecords(attRes.data);
    setSummary(sumRes.data);

    const stMap = {};
    const ltMap = {};
    for (const item of list) {
      const existing = attRes.data.find((r) => String(r.targetId) === String(item._id));
      stMap[item._id] = existing ? existing.status : 'Present';
      ltMap[item._id] = existing?.lateTime || '';
    }
    setStatuses(stMap);
    setLateTimes(ltMap);
  };

  useEffect(() => {
    loadRosterAndRecords();
  }, [date, month, targetType, classId]);

  const q = search.trim().toLowerCase();
  const filteredEntities = useMemo(
    () => entities.filter((e) => !q || e.name?.toLowerCase().includes(q) || e.sub?.toLowerCase().includes(q)),
    [entities, q]
  );
  const filteredSummary = useMemo(
    () => summary.filter((s) => !q || s.targetName?.toLowerCase().includes(q)),
    [summary, q]
  );
  const filteredRecords = useMemo(
    () => records.filter((r) => !q || r.targetName?.toLowerCase().includes(q)),
    [records, q]
  );
  const filteredLeaves = useMemo(
    () => leaves.filter((l) => !q || l.applicantName?.toLowerCase().includes(q) || l.reason?.toLowerCase().includes(q)),
    [leaves, q]
  );

  const entityPag = usePagination(filteredEntities, 20);
  const sumPag = usePagination(filteredSummary, 20);
  const recPag = usePagination(filteredRecords, 20);
  const leavePag = usePagination(filteredLeaves, 20);

  const saveBulk = async () => {
    const payload = entities.map((e) => ({
      targetId: e._id,
      targetName: e.name,
      classId: e.classId || null,
      sectionName: e.sectionName || '',
      status: statuses[e._id] || 'Present',
      lateTime: lateTimes[e._id] || '',
    }));
    await api.post('/attendance/mark-bulk', {
      date,
      targetType,
      records: payload,
      source: 'Manual',
    });
    window.__erpToast?.success('Attendance saved!');
    loadRosterAndRecords();
  };

  const handleBiometricImport = async () => {
    try {
      const lines = biometricText
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      const parsed = [];
      for (const line of lines) {
        const [nameOrId, status = 'Present', lateTime = ''] = line.split(',').map((x) => x.trim());
        const match = entities.find(
          (e) =>
            e.name.toLowerCase() === nameOrId.toLowerCase() ||
            e.sub.toLowerCase().includes(nameOrId.toLowerCase())
        );
        if (match) {
          parsed.push({
            targetId: match._id,
            targetName: match.name,
            classId: match.classId || null,
            sectionName: match.sectionName || '',
            status,
            lateTime,
          });
        }
      }
      await api.post('/attendance/mark-bulk', {
        date,
        targetType,
        records: parsed,
        source: 'Biometric',
      });
      setBiometricOpen(false);
      window.__erpToast?.success(`Imported ${parsed.length} biometric logs`);
      loadRosterAndRecords();
    } catch (err) {
      window.__erpToast?.error('Failed to parse biometric data');
    }
  };

  const reviewCorrection = async (id, decision) => {
    await api.put(`/attendance/${id}/correction-review`, { decision });
    loadRosterAndRecords();
  };

  const submitLeave = async (e) => {
    e.preventDefault();
    await api.post('/attendance/leaves', {
      ...leaveForm,
      applicantId: entities[0]?._id || '000000000000000000000000',
    });
    setLeaveForm({ ...leaveForm, reason: '' });
    loadMeta();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance & Leave Management"
        subtitle="Student, Teacher & Staff attendance, late entries, biometric import, correction approvals & monthly percentage"
        actions={
          <div className="flex flex-wrap gap-2">
            {[
              ...(can('attendance', 'create') ? [{ id: 'mark', label: 'Daily Attendance' }] : []),
              { id: 'report', label: 'Monthly % Report' },
              { id: 'corrections', label: can('attendance', 'edit') ? 'Corrections' : 'Daily Log' },
              { id: 'leaves', label: 'Leave Requests' },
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
            {can('attendance', 'create') && (
              <button
                onClick={() => setBiometricOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-xs font-bold text-slate-950"
              >
                <FileSpreadsheet className="h-4 w-4" /> Biometric Import
              </button>
            )}
          </div>
        }
      />

      <Card className="p-4">
        <div className="flex flex-wrap items-end gap-3">
          <Select label="Category" value={targetType} onChange={(e) => setTargetType(e.target.value)}>
            {user?.role !== 'Peon' && user?.role !== 'Chowkidar' && <option value="Student">Students</option>}
            {['Super Admin', 'Admin', 'Manager', 'Teacher'].includes(user?.role) && (
              <option value="Teacher">Teachers</option>
            )}
            {['Super Admin', 'Admin', 'Manager', 'Peon', 'Chowkidar'].includes(user?.role) && (
              <option value="Staff">Non-Teaching Staff</option>
            )}
          </Select>
          {targetType === 'Student' && can('classes', 'view') && (
            <Select label="Class Filter" value={classId} onChange={(e) => setClassId(e.target.value)}>
              <option value="">All Classes</option>
              {classes.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </Select>
          )}
          <Input label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <Input label="Report Month" type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              entityPag.setPage(1);
              sumPag.setPage(1);
              recPag.setPage(1);
              leavePag.setPage(1);
            }}
            placeholder="Search student, teacher, staff..."
          />
        </div>
      </Card>

      {tab === 'mark' && (
        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              Mark {targetType} Attendance ({date})
            </h3>
            {can('attendance', 'create') && (
              <button
                onClick={saveBulk}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <Check className="h-4 w-4" /> Save Attendance
              </button>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="p-3">Name</th>
                  <th className="p-3">Details</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Late Entry Time</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {entityPag.paginatedItems.map((e) => (
                  <tr key={e._id}>
                    <td className="p-3 font-semibold">{e.name}</td>
                    <td className="p-3 text-xs text-slate-500">{e.sub}</td>
                    <td className="p-3">
                      <div className="flex gap-1.5">
                        {['Present', 'Absent', 'Leave', 'Late'].map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setStatuses({ ...statuses, [e._id]: st })}
                            className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                              statuses[e._id] === st
                                ? st === 'Present'
                                  ? 'bg-emerald-600 text-white'
                                  : st === 'Absent'
                                  ? 'bg-rose-600 text-white'
                                  : st === 'Late'
                                  ? 'bg-amber-500 text-slate-950'
                                  : 'bg-blue-600 text-white'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="p-3">
                      {statuses[e._id] === 'Late' && (
                        <input
                          type="time"
                          value={lateTimes[e._id] || '08:25'}
                          onChange={(ev) => setLateTimes({ ...lateTimes, [e._id]: ev.target.value })}
                          className="rounded border px-2 py-1 text-xs"
                        />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={entityPag.page}
            totalPages={entityPag.totalPages}
            totalItems={entityPag.totalItems}
            onPageChange={entityPag.setPage}
          />
        </Card>
      )}

      {tab === 'report' && (
        <Card className="p-4">
          <h3 className="mb-3 text-sm font-bold">Monthly Attendance Percentage ({month})</h3>
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="p-3">Name</th>
                <th className="p-3">Present</th>
                <th className="p-3">Absent</th>
                <th className="p-3">Leave</th>
                <th className="p-3">Late</th>
                <th className="p-3">Attendance %</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {sumPag.paginatedItems.map((s) => (
                <tr key={s.targetId}>
                  <td className="p-3 font-semibold">{s.targetName}</td>
                  <td className="p-3 text-emerald-700 font-semibold">{s.present}</td>
                  <td className="p-3 text-rose-600">{s.absent}</td>
                  <td className="p-3">{s.leave}</td>
                  <td className="p-3 text-amber-600">{s.late}</td>
                  <td className="p-3">
                    <Badge variant={s.percentage >= 75 ? 'success' : 'danger'}>{s.percentage}%</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination
            page={sumPag.page}
            totalPages={sumPag.totalPages}
            totalItems={sumPag.totalItems}
            onPageChange={sumPag.setPage}
          />
        </Card>
      )}

      {tab === 'corrections' && (
        <Card className="p-4">
          <h3 className="mb-3 text-sm font-bold">Attendance Records & Correction Approvals</h3>
          <div className="space-y-2">
            {recPag.paginatedItems.map((r) => (
              <div key={r._id} className="flex flex-wrap items-center justify-between rounded-lg border p-3 text-xs">
                <div>
                  <span className="font-bold">{r.targetName}</span> ({r.date}) — Current:{' '}
                  <Badge>{r.status}</Badge> • Source: {r.source}
                  {r.correctionRequest?.status === 'Pending' && (
                    <span className="ml-2 font-semibold text-amber-700">
                      Requested: {r.correctionRequest.requestedStatus} ({r.correctionRequest.reason})
                    </span>
                  )}
                </div>
                <div className="flex gap-2">
                  {r.correctionRequest?.status === 'Pending' && can('attendance', 'edit') ? (
                    <>
                      <button
                        onClick={() => reviewCorrection(r._id, 'Approved')}
                        className="rounded bg-emerald-600 px-2.5 py-1 text-white"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => reviewCorrection(r._id, 'Rejected')}
                        className="rounded bg-rose-600 px-2.5 py-1 text-white"
                      >
                        Reject
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={async () => {
                        const reqStatus = prompt('Request new status (Present/Absent/Leave/Late)', 'Present');
                        if (!reqStatus) return;
                        await api.post(`/attendance/${r._id}/correction-request`, {
                          requestedStatus: reqStatus,
                          reason: 'Correction requested',
                        });
                        loadRosterAndRecords();
                      }}
                      className="rounded border px-2.5 py-1 text-slate-700 hover:bg-slate-50"
                    >
                      Request Correction
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
          <Pagination
            page={recPag.page}
            totalPages={recPag.totalPages}
            totalItems={recPag.totalItems}
            onPageChange={recPag.setPage}
          />
        </Card>
      )}

      {tab === 'leaves' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="p-4">
            <h3 className="mb-3 text-sm font-bold">Apply Leave</h3>
            <form onSubmit={submitLeave} className="space-y-3">
              <Select
                label="Applicant Type"
                value={leaveForm.applicantType}
                onChange={(e) => setLeaveForm({ ...leaveForm, applicantType: e.target.value })}
              >
                <option value="Teacher">Teacher</option>
                <option value="Staff">Staff</option>
                <option value="Student">Student</option>
              </Select>
              <Input
                label="Applicant Name"
                required
                value={leaveForm.applicantName}
                onChange={(e) => setLeaveForm({ ...leaveForm, applicantName: e.target.value })}
              />
              <Input
                label="From Date"
                type="date"
                required
                value={leaveForm.fromDate}
                onChange={(e) => setLeaveForm({ ...leaveForm, fromDate: e.target.value })}
              />
              <Input
                label="To Date"
                type="date"
                required
                value={leaveForm.toDate}
                onChange={(e) => setLeaveForm({ ...leaveForm, toDate: e.target.value })}
              />
              <Input
                label="Reason"
                required
                value={leaveForm.reason}
                onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })}
              />
              <button type="submit" className="w-full rounded-lg bg-[#0B2447] py-2 text-xs font-semibold text-white">
                Submit Leave Request
              </button>
            </form>
          </Card>

          <Card className="p-4 lg:col-span-2">
            <h3 className="mb-3 text-sm font-bold">Leave Applications</h3>
            <div className="space-y-2">
              {leavePag.paginatedItems.map((lv) => (
                <div key={lv._id} className="flex items-center justify-between rounded-lg bg-slate-50 p-3 text-xs">
                  <div>
                    <div className="font-bold">
                      {lv.applicantName} ({lv.applicantType})
                    </div>
                    <div className="text-slate-500">
                      {new Date(lv.fromDate).toLocaleDateString()} to {new Date(lv.toDate).toLocaleDateString()} •{' '}
                      {lv.reason}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        lv.status === 'Approved' ? 'success' : lv.status === 'Rejected' ? 'danger' : 'warning'
                      }
                    >
                      {lv.status}
                    </Badge>
                    {lv.status === 'Pending' && can('attendance', 'edit') && (
                      <>
                        <button
                          onClick={() =>
                            api.put(`/attendance/leaves/${lv._id}`, { status: 'Approved' }).then(loadMeta)
                          }
                          className="rounded bg-emerald-600 px-2 py-1 text-white"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() =>
                            api.put(`/attendance/leaves/${lv._id}`, { status: 'Rejected' }).then(loadMeta)
                          }
                          className="rounded bg-rose-600 px-2 py-1 text-white"
                        >
                          Reject
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <Pagination
              page={leavePag.page}
              totalPages={leavePag.totalPages}
              totalItems={leavePag.totalItems}
              onPageChange={leavePag.setPage}
            />
          </Card>
        </div>
      )}

      <Modal open={biometricOpen} onClose={() => setBiometricOpen(false)} title="Biometric Attendance Device Import">
        <div className="space-y-3 text-xs">
          <p className="text-slate-600">
            Paste CSV lines from your biometric machine in format: <code>NameOrID, Status, LateTime</code> (e.g.{' '}
            <code>Aarav Tiwari, Present</code> or <code>TCH-101, Late, 08:25</code>).
          </p>
          <textarea
            rows={6}
            value={biometricText}
            onChange={(e) => setBiometricText(e.target.value)}
            placeholder="Aarav Tiwari, Present&#10;Diya Singh, Late, 08:25"
            className="w-full rounded-lg border p-3 font-mono text-xs"
          />
          <button
            onClick={handleBiometricImport}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B2447] px-4 py-2 font-semibold text-white"
          >
            <Upload className="h-4 w-4" /> Import Biometric Logs
          </button>
        </div>
      </Modal>
    </div>
  );
}
