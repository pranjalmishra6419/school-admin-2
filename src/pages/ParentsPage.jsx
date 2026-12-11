import React, { useEffect, useMemo, useState } from 'react';
import { Plus, MessageCircle } from 'lucide-react';
import api from '../api/client';
import { Badge, Card, Input, Modal, PageHeader, Pagination, SearchInput, usePagination } from '../components/UI';
import { useAuth } from '../context/AuthContext';

export default function ParentsPage() {
  const { can } = useAuth();
  const [parents, setParents] = useState([]);
  const [students, setStudents] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', address: '', occupation: '', childrenIds: [] });
  const [chatParent, setChatParent] = useState(null);
  const [msgText, setMsgText] = useState('');
  const [search, setSearch] = useState('');

  const loadData = async () => {
    const [pRes, sRes] = await Promise.all([
      api.get('/parents', { silentError: true }),
      can('students', 'view')
        ? api.get('/students', { silentError: true }).catch(() => ({ data: [] }))
        : Promise.resolve({ data: [] }),
    ]);
    setParents(pRes.data || []);
    setStudents(sRes.data || []);
  };

  useEffect(() => {
    loadData();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return parents;
    return parents.filter(
      (p) =>
        p.name?.toLowerCase().includes(q) ||
        p.phone?.toLowerCase().includes(q) ||
        p.email?.toLowerCase().includes(q) ||
        (p.childrenIds || []).some((c) => `${c.firstName} ${c.lastName}`.toLowerCase().includes(q))
    );
  }, [parents, search]);
  const pag = usePagination(filtered, 20);

  const createParent = async (e) => {
    e.preventDefault();
    await api.post('/parents', form);
    setModalOpen(false);
    loadData();
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!msgText.trim()) return;
    const { data } = await api.post(`/parents/${chatParent._id}/messages`, { message: msgText });
    setChatParent(data);
    setMsgText('');
    loadData();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Parent Management & Portal"
        subtitle="Parent registration, multiple children linking & parent-teacher communication"
        actions={
          can('parents', 'create') && (
            <button
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950"
            >
              <Plus className="h-4 w-4" /> Register Parent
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
        placeholder="Search parent name, phone, child..."
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {pag.paginatedItems.map((p) => (
          <Card key={p._id} className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-bold text-slate-900">{p.name}</h3>
                <p className="text-xs text-slate-500">
                  {p.email} • {p.phone}
                </p>
                <p className="text-xs text-slate-400">
                  {p.occupation} • {p.address}
                </p>
              </div>
              <button
                onClick={() => setChatParent(p)}
                className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700"
              >
                <MessageCircle className="h-3.5 w-3.5" /> Remarks / Chat ({(p.messages || []).length})
              </button>
            </div>
            <div className="mt-4 border-t pt-3">
              <div className="mb-1.5 text-xs font-bold uppercase text-slate-500">Linked Children</div>
              <div className="flex flex-wrap gap-2">
                {(p.childrenIds || []).map((c) => (
                  <Badge key={c._id} variant="info">
                    {c.firstName} {c.lastName} ({c.classId?.name || ''} - {c.sectionName})
                  </Badge>
                ))}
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Parent Registration">
        <form onSubmit={createParent} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Input label="Parent Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Input label="Email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <Input label="Phone" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <Input label="Occupation" value={form.occupation} onChange={(e) => setForm({ ...form, occupation: e.target.value })} />
          </div>
          <Input label="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Link Children</label>
            <div className="flex flex-wrap gap-2">
              {students.map((s) => (
                <label key={s._id} className="flex items-center gap-1 rounded border px-2 py-1 text-xs">
                  <input
                    type="checkbox"
                    checked={form.childrenIds.includes(s._id)}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        childrenIds: e.target.checked
                          ? [...form.childrenIds, s._id]
                          : form.childrenIds.filter((x) => x !== s._id),
                      })
                    }
                  />
                  {s.firstName} {s.lastName}
                </label>
              ))}
            </div>
          </div>
          <button type="submit" className="rounded-lg bg-[#0B2447] px-5 py-2 text-xs font-semibold text-white">
            Save Parent
          </button>
        </form>
      </Modal>

      <Modal open={Boolean(chatParent)} onClose={() => setChatParent(null)} title={`Parent-Teacher Communication • ${chatParent?.name}`}>
        {chatParent && (
          <div className="space-y-4">
            <div className="max-h-60 space-y-2 overflow-y-auto rounded-lg bg-slate-50 p-3">
              {(chatParent.messages || []).map((m, i) => (
                <div key={i} className="rounded-lg bg-white p-2.5 shadow-xs text-xs">
                  <div className="font-bold text-[#0B2447]">
                    {m.senderName} ({m.senderRole})
                  </div>
                  <p className="mt-0.5 text-slate-700">{m.message}</p>
                </div>
              ))}
            </div>
            <form onSubmit={sendMessage} className="flex gap-2">
              <input
                type="text"
                placeholder="Write teacher remark or parent reply..."
                value={msgText}
                onChange={(e) => setMsgText(e.target.value)}
                className="flex-1 rounded-lg border px-3 py-2 text-xs"
              />
              <button type="submit" className="rounded-lg bg-[#0B2447] px-4 py-2 text-xs font-semibold text-white">
                Send
              </button>
            </form>
          </div>
        )}
      </Modal>
    </div>
  );
}
