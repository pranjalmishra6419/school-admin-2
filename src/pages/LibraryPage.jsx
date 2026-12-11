import React, { useEffect, useMemo, useState } from 'react';
import { Plus, BookOpen, RotateCcw } from 'lucide-react';
import api from '../api/client';
import { Badge, Card, Input, Modal, PageHeader, Pagination, SearchInput, Select, StatCard, usePagination } from '../components/UI';
import { useAuth } from '../context/AuthContext';

export default function LibraryPage() {
  const { can } = useAuth();
  const [books, setBooks] = useState([]);
  const [issues, setIssues] = useState([]);
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [search, setSearch] = useState('');
  const [issueSearch, setIssueSearch] = useState('');

  const [bookModal, setBookModal] = useState(false);
  const [bookForm, setBookForm] = useState({
    title: '',
    author: '',
    isbn: '',
    bookCode: '',
    category: 'Science',
    totalCopies: 5,
    shelfLocation: '',
    price: 300,
  });

  const [issueModal, setIssueModal] = useState(false);
  const [issueForm, setIssueForm] = useState({
    bookId: '',
    borrowerType: 'Student',
    borrowerId: '',
    borrowerName: '',
    dueDate: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
  });

  const loadData = async () => {
    const [bRes, iRes, sRes, tRes] = await Promise.all([
      api.get('/library/books', { params: { search }, silentError: true }),
      api.get('/library/issues', { silentError: true }).catch(() => ({ data: [] })),
      can('students', 'view')
        ? api.get('/students', { silentError: true }).catch(() => ({ data: [] }))
        : Promise.resolve({ data: [] }),
      can('teachers', 'view')
        ? api.get('/teachers', { silentError: true }).catch(() => ({ data: [] }))
        : Promise.resolve({ data: [] }),
    ]);
    setBooks(bRes.data || []);
    setIssues(iRes.data || []);
    setStudents(sRes.data || []);
    setTeachers(tRes.data || []);
  };

  useEffect(() => {
    loadData();
  }, [search]);

  const booksPag = usePagination(books, 20);
  const filteredIssues = useMemo(() => {
    const q = issueSearch.trim().toLowerCase();
    if (!q) return issues;
    return issues.filter(
      (i) =>
        i.bookId?.title?.toLowerCase().includes(q) ||
        i.borrowerName?.toLowerCase().includes(q) ||
        i.borrowerType?.toLowerCase().includes(q)
    );
  }, [issues, issueSearch]);
  const issuesPag = usePagination(filteredIssues, 20);

  const totalCopies = books.reduce((s, b) => s + (b.totalCopies || 0), 0);
  const availableCopies = books.reduce((s, b) => s + (b.availableCopies || 0), 0);
  const issuedCount = issues.filter((i) => i.status === 'Issued' || i.status === 'Overdue').length;

  const addBook = async (e) => {
    e.preventDefault();
    await api.post('/library/books', bookForm);
    setBookModal(false);
    loadData();
  };

  const issueBook = async (e) => {
    e.preventDefault();
    await api.post('/library/issues', issueForm);
    setIssueModal(false);
    loadData();
  };

  const returnBook = async (issue, status = 'Returned') => {
    const isLate = new Date() > new Date(issue.dueDate);
    const fineAmount = isLate ? 50 : 0;
    await api.put(`/library/issues/${issue._id}/return`, { status, fineAmount, finePaid: true });
    loadData();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Library Management"
        subtitle="Books catalog, ISBN, categories, student/teacher circulation, overdue fines & lost book tracking"
        actions={
          can('library', 'create') && (
            <div className="flex gap-2">
              <button
                onClick={() => setIssueModal(true)}
                className="rounded-lg border border-blue-300 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-800"
              >
                Issue Book
              </button>
              <button
                onClick={() => setBookModal(true)}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950"
              >
                <Plus className="h-4 w-4" /> Add Book
              </button>
            </div>
          )
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total Book Copies" value={totalCopies} icon={BookOpen} color="blue" />
        <StatCard label="Available Copies" value={availableCopies} color="emerald" />
        <StatCard label="Currently Issued" value={issuedCount} color="amber" />
      </div>

      <Card className="p-4">
        <div className="mb-4">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              booksPag.setPage(1);
            }}
            placeholder="Search title, author, ISBN, code..."
          />
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-3">Title & Author</th>
              <th className="p-3">Code / ISBN</th>
              <th className="p-3">Category</th>
              <th className="p-3">Copies (Avail / Total)</th>
              <th className="p-3">Shelf</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {booksPag.paginatedItems.map((b) => (
              <tr key={b._id}>
                <td className="p-3">
                  <div className="font-semibold">{b.title}</div>
                  <div className="text-xs text-slate-500">{b.author}</div>
                </td>
                <td className="p-3 text-xs font-mono">
                  {b.bookCode} • {b.isbn || '-'}
                </td>
                <td className="p-3">
                  <Badge variant="info">{b.category}</Badge>
                </td>
                <td className="p-3 font-semibold">
                  {b.availableCopies} / {b.totalCopies}
                </td>
                <td className="p-3 text-xs">{b.shelfLocation || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pagination
          page={booksPag.page}
          totalPages={booksPag.totalPages}
          totalItems={booksPag.totalItems}
          onPageChange={booksPag.setPage}
        />
      </Card>

      <Card className="p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold">Circulation & Return History</h3>
          <SearchInput
            value={issueSearch}
            onChange={(v) => {
              setIssueSearch(v);
              issuesPag.setPage(1);
            }}
            placeholder="Search borrower or book..."
            className="w-64"
          />
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-3">Book</th>
              <th className="p-3">Borrower</th>
              <th className="p-3">Due Date</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {issuesPag.paginatedItems.map((i) => (
              <tr key={i._id}>
                <td className="p-3 font-semibold">{i.bookId?.title}</td>
                <td className="p-3 text-xs">
                  {i.borrowerName} ({i.borrowerType})
                </td>
                <td className="p-3 text-xs">{new Date(i.dueDate).toLocaleDateString()}</td>
                <td className="p-3">
                  <Badge variant={i.status === 'Returned' ? 'success' : 'warning'}>{i.status}</Badge>
                </td>
                <td className="p-3 text-right">
                  {i.status === 'Issued' && can('library', 'edit') && (
                    <div className="inline-flex gap-1.5">
                      <button
                        onClick={() => returnBook(i, 'Returned')}
                        className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-xs text-white"
                      >
                        <RotateCcw className="h-3 w-3" /> Return
                      </button>
                      <button
                        onClick={() => returnBook(i, 'Lost')}
                        className="rounded bg-rose-600 px-2.5 py-1 text-xs text-white"
                      >
                        Mark Lost
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pagination
          page={issuesPag.page}
          totalPages={issuesPag.totalPages}
          totalItems={issuesPag.totalItems}
          onPageChange={issuesPag.setPage}
        />
      </Card>

      <Modal open={bookModal} onClose={() => setBookModal(false)} title="Add Book to Library">
        <form onSubmit={addBook} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Book Title"
              required
              value={bookForm.title}
              onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })}
            />
            <Input
              label="Author"
              required
              value={bookForm.author}
              onChange={(e) => setBookForm({ ...bookForm, author: e.target.value })}
            />
            <Input
              label="Book Code"
              required
              value={bookForm.bookCode}
              onChange={(e) => setBookForm({ ...bookForm, bookCode: e.target.value })}
            />
            <Input
              label="ISBN"
              value={bookForm.isbn}
              onChange={(e) => setBookForm({ ...bookForm, isbn: e.target.value })}
            />
            <Input
              label="Category"
              value={bookForm.category}
              onChange={(e) => setBookForm({ ...bookForm, category: e.target.value })}
            />
            <Input
              label="Total Copies"
              type="number"
              value={bookForm.totalCopies}
              onChange={(e) => setBookForm({ ...bookForm, totalCopies: Number(e.target.value) })}
            />
            <Input
              label="Shelf Location"
              value={bookForm.shelfLocation}
              onChange={(e) => setBookForm({ ...bookForm, shelfLocation: e.target.value })}
            />
            <Input
              label="Price (₹)"
              type="number"
              value={bookForm.price}
              onChange={(e) => setBookForm({ ...bookForm, price: Number(e.target.value) })}
            />
          </div>
          <button type="submit" className="rounded-lg bg-[#0B2447] px-5 py-2 text-xs font-semibold text-white">
            Save Book
          </button>
        </form>
      </Modal>

      <Modal open={issueModal} onClose={() => setIssueModal(false)} title="Issue Book">
        <form onSubmit={issueBook} className="space-y-3">
          <Select
            label="Book"
            required
            value={issueForm.bookId}
            onChange={(e) => setIssueForm({ ...issueForm, bookId: e.target.value })}
          >
            <option value="">Select Available Book</option>
            {books
              .filter((b) => b.availableCopies > 0)
              .map((b) => (
                <option key={b._id} value={b._id}>
                  {b.title} ({b.availableCopies} avail)
                </option>
              ))}
          </Select>
          <Select
            label="Borrower Type"
            value={issueForm.borrowerType}
            onChange={(e) => setIssueForm({ ...issueForm, borrowerType: e.target.value, borrowerId: '' })}
          >
            <option value="Student">Student</option>
            <option value="Teacher">Teacher</option>
          </Select>
          <Select
            label="Select Borrower"
            required
            value={issueForm.borrowerId}
            onChange={(e) => {
              const id = e.target.value;
              const list = issueForm.borrowerType === 'Student' ? students : teachers;
              const match = list.find((x) => x._id === id);
              const name = match
                ? match.name || `${match.firstName} ${match.lastName}`
                : '';
              setIssueForm({ ...issueForm, borrowerId: id, borrowerName: name });
            }}
          >
            <option value="">Select {issueForm.borrowerType}</option>
            {(issueForm.borrowerType === 'Student' ? students : teachers).map((x) => (
              <option key={x._id} value={x._id}>
                {x.name || `${x.firstName} ${x.lastName}`}
              </option>
            ))}
          </Select>
          <Input
            label="Return Due Date"
            type="date"
            value={issueForm.dueDate}
            onChange={(e) => setIssueForm({ ...issueForm, dueDate: e.target.value })}
          />
          <button type="submit" className="rounded-lg bg-[#0B2447] px-5 py-2 text-xs font-semibold text-white">
            Confirm Issue
          </button>
        </form>
      </Modal>
    </div>
  );
}
