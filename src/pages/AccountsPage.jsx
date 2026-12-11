import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import api from '../api/client';
import { Badge, Card, Input, Modal, PageHeader, Pagination, SearchInput, Select, StatCard, usePagination } from '../components/UI';
import { useAuth } from '../context/AuthContext';

export default function AccountsPage() {
  const { can } = useAuth();
  const [data, setData] = useState({ transactions: [], summary: { totalIncome: 0, totalExpense: 0, netProfit: 0 } });
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    type: 'Expense',
    category: 'Electricity Bills',
    title: '',
    amount: 0,
    date: new Date().toISOString().split('T')[0],
    referenceNo: '',
    description: '',
  });

  const loadData = async () => {
    const res = await api.get('/accounts');
    setData(res.data);
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredTx = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data.transactions || []).filter((tx) => {
      if (typeFilter && tx.type !== typeFilter) return false;
      if (!q) return true;
      return (
        tx.title?.toLowerCase().includes(q) ||
        tx.category?.toLowerCase().includes(q) ||
        tx.referenceNo?.toLowerCase().includes(q)
      );
    });
  }, [data.transactions, search, typeFilter]);
  const pag = usePagination(filteredTx, 20);

  const addTx = async (e) => {
    e.preventDefault();
    await api.post('/accounts', form);
    setModalOpen(false);
    loadData();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Accounts & Expense Management"
        subtitle="Income & expenses ledger (Fee income, Salaries, Electricity, Water, Maintenance, Stationery) & Profit/Loss"
        actions={
          can('accounts', 'create') && (
            <button
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950"
            >
              <Plus className="h-4 w-4" /> Record Transaction
            </button>
          )
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total Income" value={`₹${data.summary.totalIncome.toLocaleString()}`} color="emerald" />
        <StatCard label="Total Expenses" value={`₹${data.summary.totalExpense.toLocaleString()}`} color="rose" />
        <StatCard
          label="Net Profit / Surplus"
          value={`₹${data.summary.netProfit.toLocaleString()}`}
          color={data.summary.netProfit >= 0 ? 'blue' : 'amber'}
        />
      </div>

      <Card className="p-4 overflow-x-auto">
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              pag.setPage(1);
            }}
            placeholder="Search title, category, bill no..."
          />
          <Select
            className="w-44"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              pag.setPage(1);
            }}
          >
            <option value="">All Types</option>
            <option value="Income">Income</option>
            <option value="Expense">Expense</option>
          </Select>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-3">Date</th>
              <th className="p-3">Title & Category</th>
              <th className="p-3">Type</th>
              <th className="p-3">Amount</th>
              <th className="p-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {pag.paginatedItems.map((tx) => (
              <tr key={tx._id}>
                <td className="p-3 text-xs">{new Date(tx.date).toLocaleDateString()}</td>
                <td className="p-3">
                  <div className="font-semibold">{tx.title}</div>
                  <div className="text-xs text-slate-500">{tx.category}</div>
                </td>
                <td className="p-3">
                  <Badge variant={tx.type === 'Income' ? 'success' : 'danger'}>{tx.type}</Badge>
                </td>
                <td className="p-3 font-bold">₹{tx.amount.toLocaleString()}</td>
                <td className="p-3 text-right">
                  {can('accounts', 'delete') && (
                    <button
                      onClick={() => api.delete(`/accounts/${tx._id}`).then(loadData)}
                      className="p-1 text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Record Income / Expense">
        <form onSubmit={addTx} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Select label="Type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="Income">Income</option>
              <option value="Expense">Expense</option>
            </Select>
            <Select
              label="Category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {[
                'Fee Income',
                'Salary Expenses',
                'Electricity Bills',
                'Water Bills',
                'Maintenance Expenses',
                'Stationery Expenses',
                'Other Income',
                'Other Expenses',
              ].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
            <Input
              label="Title"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
            <Input
              label="Amount (₹)"
              type="number"
              required
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
            />
            <Input
              label="Date"
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
            <Input
              label="Reference / Bill No"
              value={form.referenceNo}
              onChange={(e) => setForm({ ...form, referenceNo: e.target.value })}
            />
          </div>
          <button type="submit" className="rounded-lg bg-[#0B2447] px-5 py-2 text-xs font-semibold text-white">
            Save Entry
          </button>
        </form>
      </Modal>
    </div>
  );
}
