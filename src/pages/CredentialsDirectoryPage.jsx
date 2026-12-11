import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, Eye, EyeOff, Copy, Check, Trash2, EyeOff as HideIcon, ShieldAlert } from 'lucide-react';
import api from '../api/client';
import { Badge, Card, PageHeader, Pagination, SearchInput, Select, usePagination } from '../components/UI';
import { useAuth } from '../context/AuthContext';

export default function CredentialsDirectoryPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [revealed, setRevealed] = useState({});
  const [revealAll, setRevealAll] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');

  const loadDirectory = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/credentials-directory');
      setUsers(data.users || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'Super Admin') {
      loadDirectory();
    } else {
      setLoading(false);
    }
  }, [user?.role]);

  const roles = useMemo(
    () => Array.from(new Set(users.map((u) => u.role).filter(Boolean))).sort(),
    [users]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        (u.name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.role || '').toLowerCase().includes(q)
      );
    });
  }, [users, search, roleFilter]);

  const pag = usePagination(filtered, 25);

  const copyText = async (key, text) => {
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1500);
  };

  const hideSection = async () => {
    if (!window.confirm('Hide / remove this Credentials Directory section from the Super Admin sidebar? (Can be restored anytime in Settings.)')) {
      return;
    }
    await api.patch('/credentials-directory/toggle', { enabled: false });
    window.dispatchEvent(new CustomEvent('erp:credentials-dir-changed', { detail: false }));
    window.__erpToast?.info('Credentials Directory section hidden from sidebar.');
    navigate('/');
  };

  const clearPasswords = async () => {
    if (!window.confirm('Clear all stored directory passwords from the database? Users will still keep their login, only the visible copy will be cleared.')) {
      return;
    }
    await api.delete('/credentials-directory/clear-passwords');
    window.__erpToast?.success('Stored directory passwords cleared.');
    loadDirectory();
  };

  if (user?.role !== 'Super Admin') {
    return (
      <Card className="p-8 text-center">
        <ShieldAlert className="mx-auto mb-2 h-8 w-8 text-rose-500" />
        <h2 className="text-lg font-bold text-slate-900">Super Admin Access Only</h2>
        <p className="mt-1 text-sm text-slate-500">Only the Super Admin can view this section.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Credentials Directory"
        subtitle="Super Admin-only view of all portal login emails and passwords. Hide or clear anytime."
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setRevealAll((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              {revealAll ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              {revealAll ? 'Hide All Passwords' : 'Show All Passwords'}
            </button>
            <button
              type="button"
              onClick={clearPasswords}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100"
            >
              <Trash2 className="h-4 w-4" /> Clear Passwords
            </button>
            <button
              type="button"
              onClick={hideSection}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-700"
            >
              <HideIcon className="h-4 w-4" /> Remove Section
            </button>
          </div>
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
            placeholder="Search by name, email, or role..."
          />
          <Select
            className="w-48"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              pag.setPage(1);
            }}
          >
            <option value="">All Roles ({users.length})</option>
            {roles.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </Select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="p-3">User Name</th>
                <th className="p-3">Role</th>
                <th className="p-3">Login Email</th>
                <th className="p-3">Password</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-xs text-slate-500">
                    Loading directory...
                  </td>
                </tr>
              ) : (
                pag.paginatedItems.map((u) => {
                  const isShown = revealAll || Boolean(revealed[u._id]);
                  const pass = u.directoryPassword || '';
                  return (
                    <tr key={u._id} className="hover:bg-slate-50/70">
                      <td className="p-3 font-semibold text-slate-900">{u.name}</td>
                      <td className="p-3">
                        <Badge variant={u.role === 'Super Admin' ? 'warning' : 'info'}>{u.role}</Badge>
                      </td>
                      <td className="p-3">
                        <div className="inline-flex items-center gap-2 font-mono text-xs text-slate-800">
                          <span>{u.email}</span>
                          <button
                            type="button"
                            onClick={() => copyText(`e-${u._id}`, u.email)}
                            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            title="Copy email"
                          >
                            {copiedKey === `e-${u._id}` ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="p-3">
                        {pass ? (
                          <div className="inline-flex items-center gap-2 font-mono text-xs">
                            <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-800">
                              {isShown ? pass : '••••••••••'}
                            </span>
                            <button
                              type="button"
                              onClick={() => setRevealed((prev) => ({ ...prev, [u._id]: !prev[u._id] }))}
                              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                              title={isShown ? 'Hide password' : 'Show password'}
                            >
                              {isShown ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => copyText(`p-${u._id}`, pass)}
                              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                              title="Copy password"
                            >
                              {copiedKey === `p-${u._id}` ? (
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs italic text-slate-400">Cleared / Not recorded</span>
                        )}
                      </td>
                      <td className="p-3">
                        <Badge variant={u.status === 'Active' ? 'success' : 'danger'}>{u.status}</Badge>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={pag.page}
          totalPages={pag.totalPages}
          totalItems={pag.totalItems}
          onPageChange={pag.setPage}
        />
      </Card>
    </div>
  );
}
