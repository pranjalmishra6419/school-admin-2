import React, { useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import api from '../api/client';
import { Badge, Card, Input, Modal, PageHeader, Pagination, SearchInput, Select, usePagination } from '../components/UI';
import { useAuth } from '../context/AuthContext';

export default function InventoryPage() {
  const { can } = useAuth();
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    category: 'Furniture',
    totalQty: 10,
    availableQty: 10,
    unitPrice: 1000,
    location: 'Main Store',
  });

  const loadData = async () => {
    const { data } = await api.get('/inventory');
    setItems(data);
  };

  useEffect(() => {
    loadData();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.name?.toLowerCase().includes(q) ||
        i.category?.toLowerCase().includes(q) ||
        i.location?.toLowerCase().includes(q)
    );
  }, [items, search]);
  const pag = usePagination(filtered, 20);

  const addItem = async (e) => {
    e.preventDefault();
    await api.post('/inventory', form);
    setModalOpen(false);
    loadData();
  };

  const stockMove = async (id, type) => {
    const qty = Number(prompt(`Enter quantity for ${type}:`, '1'));
    if (!qty || qty <= 0) return;
    await api.post(`/inventory/${id}/transaction`, { type, qty, note: `${type} via ERP` });
    loadData();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory & Asset Management"
        subtitle="Track furniture, computers, projectors, lab & sports equipment, stationery, stock in/out & damaged items"
        actions={
          can('inventory', 'create') && (
            <button
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950"
            >
              <Plus className="h-4 w-4" /> Add Asset / Item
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
            placeholder="Search item, category, location..."
          />
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-3">Item</th>
              <th className="p-3">Category</th>
              <th className="p-3">Total / Available / Damaged</th>
              <th className="p-3">Location</th>
              <th className="p-3 text-right">Stock Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {pag.paginatedItems.map((item) => (
              <tr key={item._id}>
                <td className="p-3 font-semibold">{item.name}</td>
                <td className="p-3">
                  <Badge variant="info">{item.category}</Badge>
                </td>
                <td className="p-3 text-xs">
                  Total: <strong>{item.totalQty}</strong> • Avail:{' '}
                  <strong className="text-emerald-700">{item.availableQty}</strong> • Damaged:{' '}
                  <strong className="text-rose-600">{item.damagedQty}</strong>
                </td>
                <td className="p-3 text-xs">{item.location}</td>
                <td className="p-3 text-right space-x-1">
                  {can('inventory', 'edit') && (
                    <>
                      <button
                        onClick={() => stockMove(item._id, 'In')}
                        className="rounded bg-emerald-600 px-2 py-1 text-xs text-white"
                      >
                        + Stock In
                      </button>
                      <button
                        onClick={() => stockMove(item._id, 'Out')}
                        className="rounded bg-blue-600 px-2 py-1 text-xs text-white"
                      >
                        - Issue
                      </button>
                      <button
                        onClick={() => stockMove(item._id, 'Damaged')}
                        className="rounded bg-rose-600 px-2 py-1 text-xs text-white"
                      >
                        Damaged
                      </button>
                    </>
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Inventory Item">
        <form onSubmit={addItem} className="space-y-3">
          <Input
            label="Item Name"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <Select
            label="Category"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
          >
            {[
              'Furniture',
              'Computers',
              'Projectors',
              'Laboratory Equipment',
              'Sports Equipment',
              'Stationery',
              'Other',
            ].map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
          <div className="grid grid-cols-3 gap-3">
            <Input
              label="Total Qty"
              type="number"
              value={form.totalQty}
              onChange={(e) =>
                setForm({ ...form, totalQty: Number(e.target.value), availableQty: Number(e.target.value) })
              }
            />
            <Input
              label="Unit Price (₹)"
              type="number"
              value={form.unitPrice}
              onChange={(e) => setForm({ ...form, unitPrice: Number(e.target.value) })}
            />
            <Input
              label="Location"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
          </div>
          <button type="submit" className="rounded-lg bg-[#0B2447] px-5 py-2 text-xs font-semibold text-white">
            Save Item
          </button>
        </form>
      </Modal>
    </div>
  );
}
