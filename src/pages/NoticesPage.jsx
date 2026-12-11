import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2, Bell, Edit, Globe, AlertTriangle, Megaphone } from 'lucide-react';
import api from '../api/client';
import {
  Badge,
  Card,
  Input,
  Modal,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  StatCard,
  usePagination,
} from '../components/UI';
import { useAuth } from '../context/AuthContext';

const emptyForm = {
  title: '',
  message: '',
  audience: 'All',
  targetClassId: '',
  category: 'Notice',
  publishedOnWebsite: true,
  channels: { inApp: true, email: false, sms: false },
};

export default function NoticesPage() {
  const { can } = useAuth();
  const [list, setList] = useState([]);
  const [classes, setClasses] = useState([]);
  const [search, setSearch] = useState('');
  const [audienceFilter, setAudienceFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const loadData = async () => {
    const [nRes, cRes] = await Promise.all([
      api.get('/notices', { silentError: true }),
      can('classes', 'view')
        ? api.get('/academics/classes', { silentError: true }).catch(() => ({ data: [] }))
        : Promise.resolve({ data: [] }),
    ]);
    setList(nRes.data || []);
    setClasses(cRes.data || []);
  };

  useEffect(() => {
    loadData();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return list.filter((n) => {
      if (audienceFilter && n.audience !== audienceFilter) return false;
      if (categoryFilter && n.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        n.title?.toLowerCase().includes(q) ||
        n.message?.toLowerCase().includes(q) ||
        n.createdBy?.toLowerCase().includes(q)
      );
    });
  }, [list, search, audienceFilter, categoryFilter]);

  const pag = usePagination(filtered, 20);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (n) => {
    setEditingId(n._id);
    setForm({
      title: n.title || '',
      message: n.message || '',
      audience: n.audience || 'All',
      targetClassId: n.targetClassId?._id || n.targetClassId || '',
      category: n.category || 'Notice',
      publishedOnWebsite: Boolean(n.publishedOnWebsite),
      channels: {
        inApp: n.channels?.inApp ?? true,
        email: Boolean(n.channels?.email),
        sms: Boolean(n.channels?.sms),
      },
    });
    setModalOpen(true);
  };

  const saveNotice = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      targetClassId: form.audience === 'Class' ? form.targetClassId || null : null,
    };
    if (editingId) {
      await api.put(`/notices/${editingId}`, payload);
    } else {
      await api.post('/notices', payload);
    }
    setModalOpen(false);
    loadData();
  };

  const toggleWebsite = async (n) => {
    await api.put(`/notices/${n._id}`, { publishedOnWebsite: !n.publishedOnWebsite });
    loadData();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notices & Communication Center"
        subtitle="Broadcast circulars to Students, Teachers, Parents, Staff & Public Website across In-App, Email & SMS"
        actions={
          can('notices', 'create') && (
            <button
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
            >
              <Plus className="h-4 w-4" /> Create Notice
            </button>
          )
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total Notices" value={list.length} icon={Megaphone} color="blue" />
        <StatCard
          label="Live on Website"
          value={list.filter((n) => n.publishedOnWebsite).length}
          icon={Globe}
          color="emerald"
        />
        <StatCard
          label="Urgent Alerts"
          value={list.filter((n) => n.category === 'Urgent').length}
          icon={AlertTriangle}
          color="rose"
        />
      </div>

      <Card className="p-5">
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              pag.setPage(1);
            }}
            placeholder="Search notice title, message, author..."
          />
          <Select
            className="w-44"
            value={audienceFilter}
            onChange={(e) => {
              setAudienceFilter(e.target.value);
              pag.setPage(1);
            }}
          >
            <option value="">All Audiences</option>
            {['All', 'Student', 'Teacher', 'Parent', 'Staff', 'Class'].map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </Select>
          <Select
            className="w-44"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              pag.setPage(1);
            }}
          >
            <option value="">All Categories</option>
            {['Notice', 'Holiday', 'Event', 'Urgent'].map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </div>

        <div className="space-y-3">
          {pag.paginatedItems.map((n) => (
            <div key={n._id} className="rounded-2xl border border-slate-200 bg-white p-4 transition hover:shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Bell className="h-4 w-4 text-amber-600" />
                    <h3 className="text-base font-extrabold text-slate-900">{n.title}</h3>
                    <Badge variant="info">{n.audience}</Badge>
                    <Badge variant={n.category === 'Urgent' ? 'danger' : 'default'}>{n.category}</Badge>
                    {n.publishedOnWebsite && <Badge variant="success">Live on Website</Badge>}
                    {n.targetClassId?.name && <Badge variant="warning">{n.targetClassId.name}</Badge>}
                  </div>
                  <p className="text-sm font-medium text-slate-600">{n.message}</p>
                  <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-400">
                    <span>
                      By {n.createdBy} • {new Date(n.createdAt).toLocaleString()}
                    </span>
                    <span>
                      Channels:{' '}
                      {[
                        n.channels?.inApp && 'In-App',
                        n.channels?.email && 'Email',
                        n.channels?.sms && 'SMS',
                      ]
                        .filter(Boolean)
                        .join(', ') || 'In-App'}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {can('notices', 'edit') && (
                    <>
                      <button
                        onClick={() => toggleWebsite(n)}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold ${
                          n.publishedOnWebsite
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border-slate-200 bg-slate-50 text-slate-600'
                        }`}
                        title="Toggle Public Website Visibility"
                      >
                        <Globe className="inline h-3.5 w-3.5 mr-1" />
                        {n.publishedOnWebsite ? 'On Site' : 'Hidden'}
                      </button>
                      <button
                        onClick={() => openEdit(n)}
                        className="rounded-lg p-1.5 text-blue-600 hover:bg-blue-50"
                        title="Edit Notice"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                    </>
                  )}
                  {can('notices', 'delete') && (
                    <button
                      onClick={() => api.delete(`/notices/${n._id}`).then(loadData)}
                      className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                      title="Delete Notice"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
          {pag.paginatedItems.length === 0 && (
            <div className="py-8 text-center text-sm font-semibold text-slate-400">
              No notices match your filter.
            </div>
          )}
        </div>

        <Pagination
          page={pag.page}
          totalPages={pag.totalPages}
          totalItems={pag.totalItems}
          onPageChange={pag.setPage}
        />
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Notice' : 'Publish New Notice'}
      >
        <form onSubmit={saveNotice} className="space-y-4">
          <Input
            label="Notice Title"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Target Audience"
              value={form.audience}
              onChange={(e) => setForm({ ...form, audience: e.target.value })}
            >
              {['All', 'Student', 'Teacher', 'Parent', 'Staff', 'Class'].map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </Select>
            <Select
              label="Category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {['Notice', 'Holiday', 'Event', 'Urgent'].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>
          {form.audience === 'Class' && (
            <Select
              label="Select Class"
              value={form.targetClassId}
              onChange={(e) => setForm({ ...form, targetClassId: e.target.value })}
            >
              <option value="">Choose Class</option>
              {classes.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </Select>
          )}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">Message</label>
            <textarea
              rows={4}
              required
              placeholder="Notice details..."
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              className="w-full rounded-xl border border-slate-300 p-3 text-sm font-medium focus:border-indigo-600 focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-700">
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={form.publishedOnWebsite}
                onChange={(e) => setForm({ ...form, publishedOnWebsite: e.target.checked })}
              />
              Publish on Public Website
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={form.channels.inApp}
                onChange={(e) =>
                  setForm({ ...form, channels: { ...form.channels, inApp: e.target.checked } })
                }
              />
              In-App
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={form.channels.email}
                onChange={(e) =>
                  setForm({ ...form, channels: { ...form.channels, email: e.target.checked } })
                }
              />
              Email
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={form.channels.sms}
                onChange={(e) =>
                  setForm({ ...form, channels: { ...form.channels, sms: e.target.checked } })
                }
              />
              SMS
            </label>
          </div>
          <button type="submit" className="rounded-xl bg-[#122659] px-5 py-2.5 text-xs font-bold text-white">
            {editingId ? 'Save Changes' : 'Publish Notice'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
