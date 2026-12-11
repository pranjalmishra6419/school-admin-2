import React, { useEffect, useMemo, useState } from 'react';
import { Plus, ClipboardCheck, Trash2 } from 'lucide-react';
import api, { resolveMediaUrl } from '../api/client';
import { Badge, Card, ImageUploadField, Input, Modal, PageHeader, Pagination, SearchInput, Select, usePagination } from '../components/UI';
import { useAuth } from '../context/AuthContext';

export default function StaffPage() {
  const { can } = useAuth();
  const [staff, setStaff] = useState([]);
  const [roleFilter, setRoleFilter] = useState('');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    roleType: 'Peon',
    phone: '',
    photo: '',
    shift: 'Morning (07:00 AM - 03:00 PM)',
    dutyArea: 'Main Block',
    salaryConfig: { basicSalary: 15000, allowances: 2000, deductions: 500 },
  });
  const [dutyModal, setDutyModal] = useState(null);
  const [dutyForm, setDutyForm] = useState({ title: '', schedule: 'Daily 08:00 AM', status: 'Pending' });

  const loadData = async () => {
    const { data } = await api.get('/staff', { params: { roleType: roleFilter || undefined } });
    setStaff(data);
  };

  useEffect(() => {
    loadData();
  }, [roleFilter]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return staff;
    return staff.filter(
      (m) =>
        m.name?.toLowerCase().includes(q) ||
        m.employeeId?.toLowerCase().includes(q) ||
        m.dutyArea?.toLowerCase().includes(q) ||
        m.phone?.toLowerCase().includes(q)
    );
  }, [staff, search]);
  const pag = usePagination(filtered, 20);

  const handleSave = async (e) => {
    e.preventDefault();
    await api.post('/staff', form);
    setModalOpen(false);
    loadData();
  };

  const assignDuty = async (e) => {
    e.preventDefault();
    await api.post(`/staff/${dutyModal._id}/duties`, dutyForm);
    setDutyModal(null);
    setDutyForm({ title: '', schedule: 'Daily 08:00 AM', status: 'Pending' });
    loadData();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff & Work Management"
        subtitle="Manage Peon, Chowkidar, Cleaner, Driver & other non-teaching staff, shifts & duty completion"
        actions={
          can('staff', 'create') && (
            <button
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950"
            >
              <Plus className="h-4 w-4" /> Add Staff Member
            </button>
          )
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {['', 'Peon', 'Chowkidar', 'Cleaner', 'Driver', 'Other'].map((r) => (
            <button
              key={r}
              onClick={() => {
                setRoleFilter(r);
                pag.setPage(1);
              }}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                roleFilter === r ? 'bg-[#122659] text-white' : 'bg-white border text-slate-600'
              }`}
            >
              {r || 'All Staff'}
            </button>
          ))}
        </div>
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            pag.setPage(1);
          }}
          placeholder="Search staff name, ID, duty area..."
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {pag.paginatedItems.map((m) => (
          <Card key={m._id} className="p-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                {m.photo ? (
                  <img src={resolveMediaUrl(m.photo)} alt="" className="h-11 w-11 rounded-full object-cover" />
                ) : (
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-200 font-bold">
                    {m.name?.[0]}
                  </div>
                )}
                <div>
                  <h3 className="font-bold text-slate-900">{m.name}</h3>
                  <p className="text-xs text-slate-500">
                    {m.employeeId} • {m.phone}
                  </p>
                </div>
              </div>
              <Badge variant="info">{m.roleType}</Badge>
            </div>
            <div className="mt-3 text-xs text-slate-600 space-y-1">
              <div>Shift: {m.shift}</div>
              <div>Area: {m.dutyArea}</div>
            </div>
            <div className="mt-3 border-t pt-2 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-slate-600">
                <span>Assigned Duties</span>
                {can('staff', 'edit') && (
                  <button onClick={() => setDutyModal(m)} className="text-blue-700 hover:underline">
                    + Assign Duty
                  </button>
                )}
              </div>
              {(m.duties || []).map((d) => (
                <div key={d._id} className="flex items-center justify-between rounded bg-slate-50 px-2 py-1 text-xs">
                  <span>{d.title}</span>
                  <button
                    onClick={() =>
                      api
                        .put(`/staff/${m._id}/duties/${d._id}`, {
                          status: d.status === 'Completed' ? 'Pending' : 'Completed',
                        })
                        .then(loadData)
                    }
                    className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                      d.status === 'Completed' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {d.status}
                  </button>
                </div>
              ))}
            </div>
            {can('staff', 'delete') && (
              <div className="mt-2 flex justify-end">
                <button
                  onClick={() => api.delete(`/staff/${m._id}`).then(loadData)}
                  className="text-rose-600 p-1"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            )}
          </Card>
        ))}
      </div>

      <Pagination
        page={pag.page}
        totalPages={pag.totalPages}
        totalItems={pag.totalItems}
        onPageChange={pag.setPage}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Non-Teaching Staff">
        <form onSubmit={handleSave} className="space-y-3">
          <ImageUploadField
            label="Staff Photo"
            value={form.photo}
            onChange={(url) => setForm({ ...form, photo: url })}
            folder="staff"
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Full Name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <Select
              label="Staff Category"
              value={form.roleType}
              onChange={(e) => setForm({ ...form, roleType: e.target.value })}
            >
              {['Peon', 'Chowkidar', 'Cleaner', 'Driver', 'Other'].map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </Select>
            <Input
              label="Phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
            <Input
              label="Shift"
              value={form.shift}
              onChange={(e) => setForm({ ...form, shift: e.target.value })}
            />
            <Input
              label="Duty Area"
              value={form.dutyArea}
              onChange={(e) => setForm({ ...form, dutyArea: e.target.value })}
            />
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
          </div>
          <button type="submit" className="rounded-lg bg-[#0B2447] px-5 py-2 text-xs font-semibold text-white">
            Save Staff
          </button>
        </form>
      </Modal>

      <Modal open={Boolean(dutyModal)} onClose={() => setDutyModal(null)} title={`Assign Duty • ${dutyModal?.name}`}>
        <form onSubmit={assignDuty} className="space-y-3">
          <Input
            label="Duty Title"
            required
            value={dutyForm.title}
            onChange={(e) => setDutyForm({ ...dutyForm, title: e.target.value })}
          />
          <Input
            label="Schedule"
            value={dutyForm.schedule}
            onChange={(e) => setDutyForm({ ...dutyForm, schedule: e.target.value })}
          />
          <button type="submit" className="inline-flex items-center gap-1 rounded-lg bg-[#0B2447] px-5 py-2 text-xs font-semibold text-white">
            <ClipboardCheck className="h-4 w-4" /> Assign Duty
          </button>
        </form>
      </Modal>
    </div>
  );
}
