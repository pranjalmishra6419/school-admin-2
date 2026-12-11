import React, { useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import api from '../api/client';
import { Badge, Card, Input, Modal, PageHeader, Pagination, SearchInput, Select, usePagination } from '../components/UI';
import { useAuth } from '../context/AuthContext';

export default function ComplaintsPage() {
  const { can } = useAuth();
  const [list, setList] = useState([]);
  const [managers, setManagers] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    targetType: 'General',
    targetName: '',
    subject: '',
    description: '',
  });
  const [replyItem, setReplyItem] = useState(null);
  const [replyForm, setReplyForm] = useState({ status: 'Resolved', adminReply: '', assignedToName: '' });

  const loadData = async () => {
    const [cRes, uRes] = await Promise.all([
      api.get('/complaints', { silentError: true }),
      can('users', 'view')
        ? api.get('/users', { params: { role: 'Manager' }, silentError: true }).catch(() => ({ data: [] }))
        : Promise.resolve({ data: [] }),
    ]);
    setList(cRes.data || []);
    setManagers(uRes.data || []);
  };

  useEffect(() => {
    loadData();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return list.filter((c) => {
      if (statusFilter && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.subject?.toLowerCase().includes(q) ||
        c.description?.toLowerCase().includes(q) ||
        c.complainantName?.toLowerCase().includes(q) ||
        c.targetType?.toLowerCase().includes(q)
      );
    });
  }, [list, search, statusFilter]);
  const pag = usePagination(filtered, 20);

  const submitComplaint = async (e) => {
    e.preventDefault();
    await api.post('/complaints', form);
    setModalOpen(false);
    setForm({ targetType: 'General', targetName: '', subject: '', description: '' });
    loadData();
  };

  const updateComplaint = async (e) => {
    e.preventDefault();
    await api.put(`/complaints/${replyItem._id}`, replyForm);
    setReplyItem(null);
    loadData();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Complaint Management"
        subtitle="Submit complaints against teacher/student/staff/general, assign to manager & track resolutions"
        actions={
          can('complaints', 'create') && (
            <button
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950"
            >
              <Plus className="h-4 w-4" /> Submit Complaint
            </button>
          )
        }
      />

      <Card className="p-4">
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              pag.setPage(1);
            }}
            placeholder="Search subject, complainant, details..."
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
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
          </Select>
        </div>

        <div className="space-y-3">
          {pag.paginatedItems.map((c) => (
          <Card key={c._id} className="p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant="info">{c.targetType}</Badge>
                  <h3 className="font-bold text-slate-900">{c.subject}</h3>
                </div>
                <p className="mt-1 text-sm text-slate-600">{c.description}</p>
                <p className="mt-1 text-xs text-slate-400">
                  By {c.complainantName} ({c.complainantRole}) • Assigned to:{' '}
                  {c.assignedToName || 'Admin Desk'}
                </p>
                {c.adminReply && (
                  <div className="mt-2 rounded-lg bg-emerald-50 p-2 text-xs text-emerald-900">
                    <strong>Admin Reply:</strong> {c.adminReply}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Badge
                  variant={
                    c.status === 'Resolved' ? 'success' : c.status === 'In Progress' ? 'info' : 'warning'
                  }
                >
                  {c.status}
                </Badge>
                {can('complaints', 'edit') && (
                  <button
                    onClick={() => {
                      setReplyItem(c);
                      setReplyForm({
                        status: c.status,
                        adminReply: c.adminReply || '',
                        assignedToName: c.assignedToName || managers[0]?.name || 'Campus Manager',
                      });
                    }}
                    className="rounded-lg bg-[#0B2447] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Manage / Reply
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
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Submit Complaint">
        <form onSubmit={submitComplaint} className="space-y-3">
          <Select
            label="Complaint Against"
            value={form.targetType}
            onChange={(e) => setForm({ ...form, targetType: e.target.value })}
          >
            <option value="General">General</option>
            <option value="Teacher">Teacher</option>
            <option value="Student">Student</option>
            <option value="Staff">Staff</option>
          </Select>
          <Input
            label="Target Person Name (Optional)"
            value={form.targetName}
            onChange={(e) => setForm({ ...form, targetName: e.target.value })}
          />
          <Input
            label="Subject"
            required
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
          />
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Description</label>
            <textarea
              required
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
            />
          </div>
          <button type="submit" className="rounded-lg bg-[#0B2447] px-5 py-2 text-xs font-semibold text-white">
            Submit Complaint
          </button>
        </form>
      </Modal>

      <Modal open={Boolean(replyItem)} onClose={() => setReplyItem(null)} title="Manage & Reply to Complaint">
        <form onSubmit={updateComplaint} className="space-y-3">
          <Input
            label="Assign to Manager"
            value={replyForm.assignedToName}
            onChange={(e) => setReplyForm({ ...replyForm, assignedToName: e.target.value })}
          />
          <Select
            label="Status"
            value={replyForm.status}
            onChange={(e) => setReplyForm({ ...replyForm, status: e.target.value })}
          >
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
          </Select>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Admin / Manager Reply</label>
            <textarea
              rows={3}
              value={replyForm.adminReply}
              onChange={(e) => setReplyForm({ ...replyForm, adminReply: e.target.value })}
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
            />
          </div>
          <button type="submit" className="rounded-lg bg-emerald-600 px-5 py-2 text-xs font-semibold text-white">
            Save Update
          </button>
        </form>
      </Modal>
    </div>
  );
}
