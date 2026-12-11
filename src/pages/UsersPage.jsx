import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Shield, History, Ban, CheckCircle2, Trash2, Edit, Lock } from 'lucide-react';
import Swal from 'sweetalert2';
import api from '../api/client';
import { Badge, Card, Input, Modal, PageHeader, Pagination, SearchInput, Select, usePagination } from '../components/UI';
import { useAuth } from '../context/AuthContext';

const FALLBACK_RANK = {
  'Super Admin': 100,
  Admin: 80,
  Manager: 60,
  Teacher: 40,
  Accountant: 40,
  Librarian: 40,
  Receptionist: 40,
  Peon: 20,
  Chowkidar: 20,
  Parent: 10,
  Student: 10,
};

export default function UsersPage() {
  const { user: currentUser, can } = useAuth();
  const [tab, setTab] = useState('users');
  const [users, setUsers] = useState([]);
  const [matrixData, setMatrixData] = useState({ roles: [], modules: [], matrix: {}, roleRank: FALLBACK_RANK, manageableRoles: [] });
  const [selectedRole, setSelectedRole] = useState('Teacher');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [historyUser, setHistoryUser] = useState(null);
  const [permUser, setPermUser] = useState(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'Student',
    password: '',
    status: 'Active',
  });

  const roleRankMap = matrixData.roleRank || FALLBACK_RANK;
  const myRank = roleRankMap[currentUser?.role] || 0;

  const canManageTargetRole = (targetRole) => {
    if (!currentUser?.role || !targetRole) return false;
    return myRank > (roleRankMap[targetRole] || 0);
  };

  const manageableRoles = useMemo(() => {
    if (Array.isArray(matrixData.manageableRoles) && matrixData.manageableRoles.length > 0) {
      return matrixData.manageableRoles;
    }
    return (matrixData.roles || []).filter((r) => canManageTargetRole(r));
  }, [matrixData, currentUser?.role]);

  const loadData = async () => {
    const [uRes, mRes] = await Promise.all([
      api.get('/users', { params: { search, role: roleFilter } }),
      api.get('/users/roles/matrix'),
    ]);
    setUsers(uRes.data);
    setMatrixData(mRes.data);
    const allowed = mRes.data?.manageableRoles || [];
    if (allowed.length > 0 && !allowed.includes(selectedRole)) {
      setSelectedRole(allowed[0]);
    }
  };

  useEffect(() => {
    loadData();
  }, [search, roleFilter]);

  const userPag = usePagination(users, 20);

  const openCreate = () => {
    setEditing(null);
    const defaultRole = manageableRoles.includes('Teacher')
      ? 'Teacher'
      : manageableRoles[0] || 'Student';
    setForm({ name: '', email: '', phone: '', role: defaultRole, password: '', status: 'Active' });
    setModalOpen(true);
  };

  const openEdit = (u) => {
    setEditing(u);
    setForm({
      name: u.name,
      email: u.email,
      phone: u.phone || '',
      role: u.role,
      password: '',
      status: u.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (editing) {
      await api.put(`/users/${editing._id}`, form);
    } else {
      await api.post('/users', form);
    }
    setModalOpen(false);
    loadData();
  };

  const toggleStatus = async (u) => {
    const actionLabel = u.status === 'Active' ? 'Block' : 'Activate';
    const res = await Swal.fire({
      title: `${actionLabel} Account?`,
      text: `Do you want to ${actionLabel.toLowerCase()} ${u.name} (${u.role})?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: u.status === 'Active' ? '#d97706' : '#059669',
      confirmButtonText: `Yes, ${actionLabel}`,
      reverseButtons: true,
    });
    if (!res.isConfirmed) return;
    await api.patch(`/users/${u._id}/toggle-status`);
    loadData();
  };

  const deleteUser = async (u) => {
    const res = await Swal.fire({
      title: 'Delete User Account?',
      text: `Permanently delete ${u.name} (${u.role})? This cannot be undone.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#e11d48',
      confirmButtonText: 'Yes, Delete',
      reverseButtons: true,
    });
    if (!res.isConfirmed) return;
    await api.delete(`/users/${u._id}`);
    loadData();
  };

  const toggleRolePerm = (mod, action) => {
    if (mod === 'settings' && selectedRole !== 'Super Admin') return;
    const current = matrixData.matrix[selectedRole] || {};
    const modObj = current[mod] || { view: false, create: false, edit: false, delete: false };
    setMatrixData((prev) => ({
      ...prev,
      matrix: {
        ...prev.matrix,
        [selectedRole]: {
          ...current,
          [mod]: { ...modObj, [action]: !modObj[action] },
        },
      },
    }));
  };

  const saveRoleMatrix = async () => {
    await api.put(`/users/roles/matrix/${encodeURIComponent(selectedRole)}`, {
      permissions: matrixData.matrix[selectedRole],
    });
    window.__erpToast?.success(`Permissions updated for role: ${selectedRole}`);
  };

  const saveUserCustomPerms = async () => {
    await api.put(`/users/${permUser._id}`, { customPermissions: permUser.customPermissions });
    setPermUser(null);
    loadData();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="User & Role Management"
        subtitle={`Strict downward hierarchy: as ${currentUser?.role}, you can only create and manage roles lower than your own level`}
        actions={
          <div className="flex gap-2">
            <button
              onClick={() => setTab('users')}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
                tab === 'users' ? 'bg-[#0B2447] text-white' : 'border border-slate-300 bg-white text-slate-700'
              }`}
            >
              Users Directory
            </button>
            <button
              onClick={() => setTab('roles')}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
                tab === 'roles' ? 'bg-[#0B2447] text-white' : 'border border-slate-300 bg-white text-slate-700'
              }`}
            >
              Role Permissions Matrix
            </button>
            {can('users', 'create') && manageableRoles.length > 0 && (
              <button
                onClick={openCreate}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
              >
                <Plus className="h-4 w-4" /> Create User
              </button>
            )}
          </div>
        }
      />

      {tab === 'users' ? (
        <Card className="p-4">
          <div className="mb-4 flex flex-wrap items-end gap-3">
            <SearchInput
              value={search}
              onChange={(v) => {
                setSearch(v);
                userPag.setPage(1);
              }}
              placeholder="Search name or email..."
            />
            <Select
              className="w-52"
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                userPag.setPage(1);
              }}
            >
              <option value="">All Roles</option>
              {matrixData.roles.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </Select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="p-3">User</th>
                  <th className="p-3">Role</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Last Login</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {userPag.paginatedItems.map((u) => {
                  const isSelf = String(u._id) === String(currentUser?._id);
                  const canManage = canManageTargetRole(u.role);
                  return (
                    <tr key={u._id} className="hover:bg-slate-50">
                      <td className="p-3">
                        <div className="font-semibold text-slate-900">
                          {u.name} {isSelf && <span className="ml-1 text-[11px] font-bold text-blue-600">(You)</span>}
                        </div>
                        <div className="text-xs text-slate-500">{u.email}</div>
                      </td>
                      <td className="p-3">
                        <Badge variant={u.role === 'Super Admin' ? 'warning' : 'info'}>{u.role}</Badge>
                      </td>
                      <td className="p-3">
                        <Badge variant={u.status === 'Active' ? 'success' : 'danger'}>{u.status}</Badge>
                      </td>
                      <td className="p-3 text-xs text-slate-500">
                        {u.lastLogin ? new Date(u.lastLogin).toLocaleString() : 'Never'}
                      </td>
                      <td className="p-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            title="Login History"
                            onClick={() => setHistoryUser(u)}
                            className="rounded p-1.5 text-slate-500 hover:bg-slate-100"
                          >
                            <History className="h-4 w-4" />
                          </button>
                          {can('users', 'edit') && (canManage || isSelf) && (
                            <button
                              title="Edit / Password"
                              onClick={() => openEdit(u)}
                              className="rounded p-1.5 text-blue-600 hover:bg-blue-50"
                            >
                              <Edit className="h-4 w-4" />
                            </button>
                          )}
                          {can('users', 'edit') && canManage && !isSelf && (
                            <>
                              <button
                                title="Custom Permissions"
                                onClick={() =>
                                  setPermUser({
                                    ...u,
                                    customPermissions:
                                      Object.keys(u.customPermissions || {}).length > 0
                                        ? u.customPermissions
                                        : structuredClone(matrixData.matrix[u.role] || {}),
                                  })
                                }
                                className="rounded p-1.5 text-indigo-600 hover:bg-indigo-50"
                              >
                                <Shield className="h-4 w-4" />
                              </button>
                              <button
                                title={u.status === 'Active' ? 'Block User' : 'Activate User'}
                                onClick={() => toggleStatus(u)}
                                className="rounded p-1.5 text-amber-600 hover:bg-amber-50"
                              >
                                {u.status === 'Active' ? (
                                  <Ban className="h-4 w-4" />
                                ) : (
                                  <CheckCircle2 className="h-4 w-4" />
                                )}
                              </button>
                            </>
                          )}
                          {can('users', 'delete') && canManage && !isSelf && (
                            <button
                              title="Delete"
                              onClick={() => deleteUser(u)}
                              className="rounded p-1.5 text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                          {!canManage && !isSelf && (
                            <span
                              title="Higher or equal role — locked by role hierarchy"
                              className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-500"
                            >
                              <Lock className="h-3 w-3" /> Protected
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination
            page={userPag.page}
            totalPages={userPag.totalPages}
            totalItems={userPag.totalItems}
            onPageChange={userPag.setPage}
          />
        </Card>
      ) : (
        <Card className="p-5">
          {manageableRoles.length === 0 ? (
            <div className="p-6 text-center text-sm font-semibold text-slate-500">
              No lower roles available for your role level to configure.
            </div>
          ) : (
            <>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <label className="text-xs font-bold uppercase text-slate-600">Select Lower Role:</label>
                  <Select
                    className="w-56"
                    value={selectedRole}
                    onChange={(e) => setSelectedRole(e.target.value)}
                  >
                    {manageableRoles.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </Select>
                </div>
                {canManageTargetRole(selectedRole) && (
                  <button
                    onClick={saveRoleMatrix}
                    className="rounded-lg bg-[#0B2447] px-4 py-2 text-xs font-semibold text-white hover:bg-[#19376D]"
                  >
                    Save Role Permissions
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {matrixData.modules
                  .filter((mod) => mod !== 'settings')
                  .map((mod) => {
                    const perm = matrixData.matrix[selectedRole]?.[mod] || {};
                    return (
                      <div key={mod} className="rounded-lg border border-slate-200 p-3">
                        <div className="mb-2 text-xs font-bold uppercase text-slate-800">{mod}</div>
                        <div className="flex gap-3 text-xs">
                          {['view', 'create', 'edit', 'delete'].map((act) => (
                            <label key={act} className="flex items-center gap-1 capitalize">
                              <input
                                type="checkbox"
                                checked={Boolean(perm[act])}
                                onChange={() => toggleRolePerm(mod, act)}
                              />
                              {act}
                            </label>
                          ))}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </>
          )}
        </Card>
      )}

      {/* Create / Edit User Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit User & Password Management' : 'Create New ERP User'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Full Name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <Input
              label="Email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <Input
              label="Phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
            <Select
              label="Assign Role (Lower Ranks Only)"
              disabled={editing && String(editing._id) === String(currentUser?._id)}
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
            >
              {(editing && String(editing._id) === String(currentUser?._id)
                ? [editing.role]
                : manageableRoles
              ).map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </Select>
            <Input
              label={editing ? 'New Password (leave blank to keep)' : 'Password'}
              type="password"
              required={!editing}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
            <Select
              label="Account Status"
              disabled={editing && String(editing._id) === String(currentUser?._id)}
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="Active">Active</option>
              <option value="Blocked">Blocked</option>
            </Select>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0B2447] px-4 py-2 text-xs font-semibold text-white"
            >
              Save User
            </button>
          </div>
        </form>
      </Modal>

      {/* Login History Modal */}
      <Modal
        open={Boolean(historyUser)}
        onClose={() => setHistoryUser(null)}
        title={`Login History • ${historyUser?.name}`}
      >
        <div className="space-y-2">
          {(historyUser?.loginHistory || []).length === 0 ? (
            <p className="text-sm text-slate-500">No login records yet.</p>
          ) : (
            historyUser.loginHistory.map((h, i) => (
              <div key={i} className="flex items-center justify-between rounded-lg bg-slate-50 p-3 text-xs">
                <div>
                  <div className="font-semibold">{h.ip}</div>
                  <div className="max-w-sm truncate text-slate-500">{h.device}</div>
                </div>
                <div className="text-right">
                  <Badge variant="success">{h.status}</Badge>
                  <div className="mt-1 text-slate-400">{new Date(h.loginAt).toLocaleString()}</div>
                </div>
              </div>
            ))
          )}
        </div>
      </Modal>

      {/* Per-User Custom Permissions Modal */}
      <Modal
        open={Boolean(permUser)}
        onClose={() => setPermUser(null)}
        title={`Assign Custom Permissions • ${permUser?.name}`}
        maxWidth="max-w-4xl"
      >
        {permUser && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {matrixData.modules
                .filter((mod) => mod !== 'settings')
                .map((mod) => {
                  const perm = permUser.customPermissions?.[mod] || {};
                  return (
                    <div key={mod} className="rounded-lg border border-slate-200 p-2.5">
                      <div className="mb-1.5 text-xs font-bold uppercase text-slate-800">{mod}</div>
                      <div className="flex gap-2.5 text-xs">
                        {['view', 'create', 'edit', 'delete'].map((act) => (
                          <label key={act} className="flex items-center gap-1 capitalize">
                            <input
                              type="checkbox"
                              checked={Boolean(perm[act])}
                              onChange={() =>
                                setPermUser((prev) => ({
                                  ...prev,
                                  customPermissions: {
                                    ...prev.customPermissions,
                                    [mod]: { ...perm, [act]: !perm[act] },
                                  },
                                }))
                              }
                            />
                            {act}
                          </label>
                        ))}
                      </div>
                    </div>
                  );
                })}
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={saveUserCustomPerms}
                className="rounded-lg bg-[#0B2447] px-4 py-2 text-xs font-semibold text-white"
              >
                Save User Permissions
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
