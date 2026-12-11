import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2, CalendarDays, Edit, Users, Globe } from 'lucide-react';
import api, { resolveMediaUrl } from '../api/client';
import {
  Badge,
  Card,
  ImageUploadField,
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

const emptyEvent = {
  title: '',
  category: 'Annual Function',
  startDate: new Date().toISOString().split('T')[0],
  endDate: new Date().toISOString().split('T')[0],
  venue: 'Main Auditorium',
  description: '',
  bannerImage: '',
  registrationRequired: true,
  showOnWebsite: true,
};

export default function EventsPage() {
  const { can } = useAuth();
  const [events, setEvents] = useState([]);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyEvent);
  const [participantsModal, setParticipantsModal] = useState(null);

  const loadData = async () => {
    const { data } = await api.get('/events');
    setEvents(data);
  };

  useEffect(() => {
    loadData();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((ev) => {
      if (catFilter && ev.category !== catFilter) return false;
      if (!q) return true;
      return (
        ev.title?.toLowerCase().includes(q) ||
        ev.venue?.toLowerCase().includes(q) ||
        ev.description?.toLowerCase().includes(q)
      );
    });
  }, [events, search, catFilter]);

  const pag = usePagination(filtered, 20);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyEvent);
    setModalOpen(true);
  };

  const openEdit = (ev) => {
    setEditingId(ev._id);
    setForm({
      title: ev.title || '',
      category: ev.category || 'Annual Function',
      startDate: ev.startDate ? ev.startDate.split('T')[0] : new Date().toISOString().split('T')[0],
      endDate: ev.endDate ? ev.endDate.split('T')[0] : '',
      venue: ev.venue || '',
      description: ev.description || '',
      bannerImage: ev.bannerImage || '',
      registrationRequired: Boolean(ev.registrationRequired),
      showOnWebsite: Boolean(ev.showOnWebsite),
    });
    setModalOpen(true);
  };

  const saveEvent = async (e) => {
    e.preventDefault();
    if (editingId) {
      await api.put(`/events/${editingId}`, form);
    } else {
      await api.post('/events', form);
    }
    setModalOpen(false);
    loadData();
  };

  const totalRegistrations = events.reduce(
    (s, e) => s + (e.registeredParticipants || []).length,
    0
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Events & Holiday Calendar"
        subtitle="Annual functions, sports day, PTMs, school holidays, website sync & participant registrations"
        actions={
          can('events', 'create') && (
            <button
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
            >
              <Plus className="h-4 w-4" /> Create Event / Holiday
            </button>
          )
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total Events & Holidays" value={events.length} icon={CalendarDays} color="blue" />
        <StatCard
          label="Shown on Website"
          value={events.filter((e) => e.showOnWebsite).length}
          icon={Globe}
          color="emerald"
        />
        <StatCard label="Total Registrations" value={totalRegistrations} icon={Users} color="amber" />
      </div>

      <Card className="p-5">
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              pag.setPage(1);
            }}
            placeholder="Search event title, venue, description..."
          />
          <Select
            className="w-52"
            value={catFilter}
            onChange={(e) => {
              setCatFilter(e.target.value);
              pag.setPage(1);
            }}
          >
            <option value="">All Categories</option>
            {['Annual Function', 'Sports Day', 'Cultural Program', 'PTM', 'Holiday', 'Academic', 'Other'].map(
              (c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              )
            )}
          </Select>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {pag.paginatedItems.map((ev) => (
            <div key={ev._id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs transition hover:shadow-md">
              {ev.bannerImage && (
                <img src={resolveMediaUrl(ev.bannerImage)} alt="" className="h-40 w-full object-cover" />
              )}
              <div className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1">
                    <Badge variant="info">{ev.category}</Badge>
                    {ev.showOnWebsite && <Badge variant="success">Website</Badge>}
                  </div>
                  <span className="text-xs font-bold text-slate-500">
                    {new Date(ev.startDate).toLocaleDateString()}
                  </span>
                </div>
                <h3 className="mt-2.5 text-base font-extrabold text-slate-900">{ev.title}</h3>
                <p className="text-xs font-semibold text-slate-500">{ev.venue}</p>
                <p className="mt-1.5 text-xs font-medium text-slate-600">{ev.description}</p>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => api.post(`/events/${ev._id}/register`, {}).then(loadData)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700 hover:underline"
                    >
                      <CalendarDays className="h-3.5 w-3.5" /> Register
                    </button>
                    <button
                      onClick={() => setParticipantsModal(ev)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:underline"
                    >
                      <Users className="h-3.5 w-3.5" /> ({(ev.registeredParticipants || []).length})
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    {can('events', 'edit') && (
                      <button
                        onClick={() => openEdit(ev)}
                        className="rounded-lg p-1.5 text-blue-600 hover:bg-blue-50"
                        title="Edit Event"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                    )}
                    {can('events', 'delete') && (
                      <button
                        onClick={() => api.delete(`/events/${ev._id}`).then(loadData)}
                        className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                        title="Delete Event"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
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
        title={editingId ? 'Edit Event / Holiday' : 'Add School Event or Holiday'}
      >
        <form onSubmit={saveEvent} className="space-y-3">
          <ImageUploadField
            label="Event Banner Photo (Optional)"
            value={form.bannerImage}
            onChange={(url) => setForm({ ...form, bannerImage: url })}
            folder="events"
          />
          <Input
            label="Event Title"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {['Annual Function', 'Sports Day', 'Cultural Program', 'PTM', 'Holiday', 'Academic', 'Other'].map(
                (c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                )
              )}
            </Select>
            <Input
              label="Venue"
              value={form.venue}
              onChange={(e) => setForm({ ...form, venue: e.target.value })}
            />
            <Input
              label="Start Date"
              type="date"
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
            />
            <Input
              label="End Date"
              type="date"
              value={form.endDate}
              onChange={(e) => setForm({ ...form, endDate: e.target.value })}
            />
          </div>
          <textarea
            rows={3}
            placeholder="Event description..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full rounded-xl border border-slate-300 p-3 text-sm font-medium focus:border-indigo-600 focus:outline-none"
          />
          <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-700">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.showOnWebsite}
                onChange={(e) => setForm({ ...form, showOnWebsite: e.target.checked })}
              />
              Show on Public Website
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.registrationRequired}
                onChange={(e) => setForm({ ...form, registrationRequired: e.target.checked })}
              />
              Allow Registration
            </label>
          </div>
          <button type="submit" className="rounded-xl bg-[#122659] px-5 py-2.5 text-xs font-bold text-white">
            {editingId ? 'Save Changes' : 'Save Event'}
          </button>
        </form>
      </Modal>

      <Modal
        open={Boolean(participantsModal)}
        onClose={() => setParticipantsModal(null)}
        title={`Registered Participants • ${participantsModal?.title}`}
      >
        {participantsModal && (
          <div className="space-y-2">
            {(participantsModal.registeredParticipants || []).length === 0 ? (
              <p className="py-4 text-center text-sm font-semibold text-slate-400">
                No participants registered yet.
              </p>
            ) : (
              participantsModal.registeredParticipants.map((p, i) => (
                <div key={i} className="flex items-center justify-between rounded-xl border bg-slate-50 p-3 text-xs">
                  <span className="font-bold text-slate-900">{p.name}</span>
                  <Badge variant="info">{p.role}</Badge>
                </div>
              ))
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
