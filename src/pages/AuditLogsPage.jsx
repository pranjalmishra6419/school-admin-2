import React, { useEffect, useMemo, useState } from 'react';
import { History, LogIn, UserCheck, CalendarPlus, ShieldAlert } from 'lucide-react';
import api from '../api/client';
import {
  Badge,
  Card,
  Modal,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  StatCard,
  usePagination,
} from '../components/UI';

export default function AuditLogsPage() {
  const [tab, setTab] = useState('logins'); // 'logins' | 'trail'
  const [logs, setLogs] = useState([]);
  const [usersActivity, setUsersActivity] = useState([]);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [historyModalUser, setHistoryModalUser] = useState(null);

  useEffect(() => {
    Promise.all([
      api.get('/audit-logs').catch(() => ({ data: [] })),
      api.get('/audit-logs/users-activity').catch(() => ({ data: [] })),
    ]).then(([lRes, uRes]) => {
      setLogs(lRes.data || []);
      setUsersActivity(uRes.data || []);
    });
  }, []);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return usersActivity.filter((u) => {
      const matchRole = !roleFilter || u.role === roleFilter;
      const matchQ =
        !q ||
        u.name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.role?.toLowerCase().includes(q);
      return matchRole && matchQ;
    });
  }, [usersActivity, search, roleFilter]);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((l) => {
      const matchAction = !actionFilter || l.action === actionFilter;
      const matchQ =
        !q ||
        l.userName?.toLowerCase().includes(q) ||
        l.userRole?.toLowerCase().includes(q) ||
        l.module?.toLowerCase().includes(q) ||
        l.summary?.toLowerCase().includes(q);
      return matchAction && matchQ;
    });
  }, [logs, search, actionFilter]);

  const userPag = usePagination(filteredUsers, 20);
  const logPag = usePagination(filteredLogs, 20);

  const rolesList = useMemo(
    () => Array.from(new Set(usersActivity.map((u) => u.role).filter(Boolean))),
    [usersActivity]
  );

  const loginLogsCount = logs.filter((l) => l.action === 'LOGIN').length;
  const usersLoggedInCount = usersActivity.filter((u) => Boolean(u.lastLogin)).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Audit Logs & Login Activity"
        subtitle="Track when accounts were created, last login timestamps, full login history & system changes"
        actions={
          <div className="flex gap-2">
            <button
              onClick={() => {
                setTab('logins');
                userPag.setPage(1);
              }}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                tab === 'logins'
                  ? 'bg-[#122659] text-white shadow'
                  : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              User Logins & Account Dates
            </button>
            <button
              onClick={() => {
                setTab('trail');
                logPag.setPage(1);
              }}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                tab === 'trail'
                  ? 'bg-[#122659] text-white shadow'
                  : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              System Audit Trail ({logs.length})
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Accounts" value={usersActivity.length} icon={UserCheck} color="blue" />
        <StatCard label="Logged In Users" value={usersLoggedInCount} icon={LogIn} color="emerald" />
        <StatCard label="Login Events Recorded" value={loginLogsCount} icon={History} color="amber" />
        <StatCard label="Total Audit Events" value={logs.length} icon={ShieldAlert} color="indigo" />
      </div>

      <Card className="p-5">
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              userPag.setPage(1);
              logPag.setPage(1);
            }}
            placeholder={
              tab === 'logins'
                ? 'Search user name, email, role...'
                : 'Search user, module, summary...'
            }
          />
          {tab === 'logins' ? (
            <Select
              className="w-52"
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                userPag.setPage(1);
              }}
            >
              <option value="">All Roles</option>
              {rolesList.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </Select>
          ) : (
            <Select
              className="w-52"
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value);
                logPag.setPage(1);
              }}
            >
              <option value="">All Actions</option>
              <option value="LOGIN">LOGIN Only</option>
              <option value="CREATE">CREATE</option>
              <option value="UPDATE">UPDATE</option>
              <option value="DELETE">DELETE</option>
            </Select>
          )}
        </div>

        {tab === 'logins' ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b bg-slate-50 text-xs font-extrabold uppercase text-slate-600">
                  <tr>
                    <th className="p-3">User & Role</th>
                    <th className="p-3">Account Created At</th>
                    <th className="p-3">Last Login</th>
                    <th className="p-3">Recent Login Timestamps</th>
                    <th className="p-3 text-right">Login History</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {userPag.paginatedItems.map((u) => (
                    <tr key={u._id} className="hover:bg-slate-50/70">
                      <td className="p-3">
                        <div className="font-bold text-slate-900">{u.name}</div>
                        <div className="text-xs font-medium text-slate-500">{u.email}</div>
                        <div className="mt-1 flex gap-1.5">
                          <Badge variant="info">{u.role}</Badge>
                          <Badge variant={u.status === 'Active' ? 'success' : 'danger'}>
                            {u.status}
                          </Badge>
                        </div>
                      </td>
                      <td className="p-3 text-xs font-semibold text-slate-700">
                        <div className="inline-flex items-center gap-1.5">
                          <CalendarPlus className="h-3.5 w-3.5 text-indigo-600" />
                          {u.createdAt ? new Date(u.createdAt).toLocaleString() : '-'}
                        </div>
                      </td>
                      <td className="p-3 text-xs">
                        {u.lastLogin ? (
                          <span className="font-bold text-emerald-700">
                            {new Date(u.lastLogin).toLocaleString()}
                          </span>
                        ) : (
                          <span className="font-semibold text-slate-400">Never logged in</span>
                        )}
                      </td>
                      <td className="p-3 text-xs">
                        {(u.loginHistory || []).length === 0 ? (
                          <span className="text-slate-400">No logins recorded</span>
                        ) : (
                          <div className="space-y-0.5">
                            {u.loginHistory.slice(0, 3).map((h, i) => (
                              <div key={i} className="font-medium text-slate-600">
                                • {new Date(h.loginAt).toLocaleString()}
                              </div>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="p-3 text-right">
                        <button
                          onClick={() => setHistoryModalUser(u)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#122659] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1C387D]"
                        >
                          <History className="h-3.5 w-3.5" /> All Logins ({(u.loginHistory || []).length})
                        </button>
                      </td>
                    </tr>
                  ))}
                  {userPag.paginatedItems.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-sm font-semibold text-slate-400">
                        No matching users found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <Pagination
              page={userPag.page}
              totalPages={userPag.totalPages}
              totalItems={userPag.totalItems}
              onPageChange={userPag.setPage}
            />
          </>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b bg-slate-50 text-xs font-extrabold uppercase text-slate-600">
                  <tr>
                    <th className="p-3">Date & Time</th>
                    <th className="p-3">User & Role</th>
                    <th className="p-3">Action</th>
                    <th className="p-3">Module</th>
                    <th className="p-3">Summary</th>
                    <th className="p-3">IP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logPag.paginatedItems.map((l) => (
                    <tr key={l._id} className="hover:bg-slate-50/70">
                      <td className="p-3 text-xs font-semibold text-slate-600 whitespace-nowrap">
                        {new Date(l.createdAt).toLocaleString()}
                      </td>
                      <td className="p-3 text-xs font-bold text-slate-900">
                        {l.userName} <span className="font-semibold text-slate-500">({l.userRole})</span>
                      </td>
                      <td className="p-3">
                        <Badge
                          variant={
                            l.action === 'LOGIN'
                              ? 'success'
                              : l.action === 'DELETE'
                              ? 'danger'
                              : l.action === 'CREATE'
                              ? 'info'
                              : 'warning'
                          }
                        >
                          {l.action}
                        </Badge>
                      </td>
                      <td className="p-3 text-xs font-bold uppercase text-slate-600">{l.module}</td>
                      <td className="p-3 text-xs font-medium text-slate-700">{l.summary}</td>
                      <td className="p-3 font-mono text-xs text-slate-400">{l.ip || '-'}</td>
                    </tr>
                  ))}
                  {logPag.paginatedItems.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-sm font-semibold text-slate-400">
                        No audit log entries match your search.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <Pagination
              page={logPag.page}
              totalPages={logPag.totalPages}
              totalItems={logPag.totalItems}
              onPageChange={logPag.setPage}
            />
          </>
        )}
      </Card>

      {/* Complete Login Timestamps Modal */}
      <Modal
        open={Boolean(historyModalUser)}
        onClose={() => setHistoryModalUser(null)}
        title={`Complete Login Timeline • ${historyModalUser?.name}`}
      >
        {historyModalUser && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs sm:grid-cols-3">
              <div>
                <div className="font-bold uppercase text-slate-400">Role</div>
                <div className="mt-0.5 font-extrabold text-slate-900">{historyModalUser.role}</div>
              </div>
              <div>
                <div className="font-bold uppercase text-slate-400">Account Created</div>
                <div className="mt-0.5 font-extrabold text-indigo-700">
                  {new Date(historyModalUser.createdAt).toLocaleString()}
                </div>
              </div>
              <div>
                <div className="font-bold uppercase text-slate-400">Last Login</div>
                <div className="mt-0.5 font-extrabold text-emerald-700">
                  {historyModalUser.lastLogin
                    ? new Date(historyModalUser.lastLogin).toLocaleString()
                    : 'Never'}
                </div>
              </div>
            </div>

            <div className="max-h-96 space-y-2 overflow-y-auto">
              {(historyModalUser.loginHistory || []).length === 0 ? (
                <p className="py-6 text-center text-sm font-semibold text-slate-400">
                  No logins recorded for this account yet.
                </p>
              ) : (
                historyModalUser.loginHistory.map((h, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3 text-xs"
                  >
                    <div>
                      <div className="font-extrabold text-slate-900">
                        #{i + 1} • {new Date(h.loginAt).toLocaleString()}
                      </div>
                      <div className="mt-0.5 max-w-md truncate font-medium text-slate-500">
                        IP: {h.ip || '127.0.0.1'} • {h.device || 'Browser'}
                      </div>
                    </div>
                    <Badge variant="success">{h.status || 'Success'}</Badge>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
