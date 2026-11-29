import React, { useState, useEffect } from 'react';
import { Users, UserPlus, Shield, Check, X, RefreshCw, Key, Eye, EyeOff } from 'lucide-react';
import { User, UserRole } from '../types/index';
import { api } from '../lib/api';
import { useNotifications } from '../context/NotificationContext';
import { formatRelativeTime } from '../lib/utils';
import { Modal } from '../components/layout/Modal';
import { permissionGroups, defaultPermissionsByRole } from '../constants/permissions';
import { useAuth } from '../context/AuthContext';

export const UsersView: React.FC = () => {
  const { showToast } = useNotifications();
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  // New User Form State
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<UserRole>('OPERATOR');
  const [permissions, setPermissions] = useState<string[]>(defaultPermissionsByRole.OPERATOR);

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const data = await api.getUsers();
      setUsers(data);
    } catch (e: any) {
      showToast('Error', e.message, 'CRITICAL');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingUser) {
        await api.updateUser(editingUser.id, { email, password: password || undefined, role, permissions });
        showToast('User Updated', `Access settings for '${username}' have been saved`, 'INFO');
      } else {
        await api.createUser({ username, email, password, role, permissions });
        showToast('User Created', `User account for '${username}' has been provisioned`, 'INFO');
      }
      setShowCreateModal(false);
      setEditingUser(null);
      setUsername('');
      setEmail('');
      setPassword('');
      setPermissions(defaultPermissionsByRole.OPERATOR);
      fetchUsers();
    } catch (err: any) {
      showToast('Creation Failed', err.message, 'CRITICAL');
    }
  };

  const handleToggleStatus = async (user: User) => {
    try {
      await api.updateUser(user.id, { isActive: !user.isActive });
      showToast('User Updated', `Account status updated for ${user.username}`, 'INFO');
      fetchUsers();
    } catch (err: any) {
      showToast('Error', err.message, 'CRITICAL');
    }
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">User Administration & RBAC Roles</h2>
          <p className="text-xs text-slate-400">
            Role-based access control, security permissions, and operator credentials
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchUsers}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 rounded-xl text-xs font-semibold transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-cyan-600/20 transition-all"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add User</span>
          </button>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 font-semibold uppercase tracking-wider border-b border-slate-800 text-[11px]">
              <tr>
                <th className="py-3.5 px-4">Operator</th>
                <th className="py-3.5 px-4">Email Address</th>
                <th className="py-3.5 px-4">Assigned Role</th>
                <th className="py-3.5 px-4">Account Status</th>
                <th className="py-3.5 px-4">Last Login</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-medium">
              {users.map(user => (
                <tr key={user.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-slate-800 flex items-center justify-center font-bold text-cyan-400 text-xs uppercase border border-slate-700">
                        {user.username.substring(0, 2)}
                      </div>
                      <span className="font-bold text-white text-sm">{user.username}</span>
                    </div>
                  </td>

                  <td className="py-4 px-4 font-mono text-slate-300">
                    {user.email}
                  </td>

                  <td className="py-4 px-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                      user.role === 'ADMIN'
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                        : (user.role === 'OPERATOR' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-slate-800 text-slate-400')
                    }`}>
                      {user.role}
                    </span>
                  </td>

                  <td className="py-4 px-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      user.isActive ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                    }`}>
                      {user.isActive ? 'ACTIVE' : 'DEACTIVATED'}
                    </span>
                  </td>

                  <td className="py-4 px-4 font-mono text-slate-400">
                    {user.lastLoginAt ? formatRelativeTime(user.lastLoginAt) : 'Never'}
                  </td>

                  <td className="py-4 px-4 text-right">
                    {user.username !== 'admin' && <div className="flex justify-end gap-2">
                      <button onClick={() => { setEditingUser(user); setUsername(user.username); setEmail(user.email); setPassword(''); setRole(user.role); setPermissions(user.permissions || []); setShowCreateModal(true); }} className="px-2.5 py-1 bg-cyan-950 hover:bg-cyan-900 text-cyan-300 rounded-lg text-xs font-semibold">Permissions</button>
                      <button onClick={() => handleToggleStatus(user)} className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold">{user.isActive ? 'Deactivate' : 'Activate'}</button>
                    </div>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create User Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        ariaLabelledBy="create-user-modal-title"
      >
        <div 
          id="create-user-modal"
          className="w-[96vw] md:w-[min(72vw,1050px)] max-w-none h-[86vh] md:h-[70vh] min-h-[540px] max-h-[800px] bg-slate-900 border border-slate-700 rounded-2xl p-5 md:p-7 shadow-2xl space-y-4 flex flex-col"
        >
          <div className="flex items-center justify-between">
            <h3 id="create-user-modal-title" className="text-base font-bold text-white">{editingUser ? `Permissions: ${editingUser.username}` : 'Add Infrastructure Operator'}</h3>
            <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleCreateUser} className="grid grid-cols-1 lg:grid-cols-[0.85fr_1.15fr] gap-6 text-sm overflow-y-auto pr-2 flex-1 min-h-0">
            <div className="space-y-5">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Username</label>
              <input
                type="text"
                required
                readOnly={Boolean(editingUser)}
                placeholder="e.g. jdoe"
                value={username}
                onChange={e => setUsername(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Email Address</label>
              <input
                type="email"
                required
                placeholder="jdoe@company.internal"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Initial Password</label>
              <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required={!editingUser}
                placeholder="••••••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full px-3 py-2 pr-11 bg-slate-950 border border-slate-700 rounded-xl text-white focus:border-cyan-500"
              />
              <button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Assigned Role</label>
              <select
                value={role}
                onChange={e => { const nextRole = e.target.value as UserRole; setRole(nextRole); setPermissions(defaultPermissionsByRole[nextRole] || []); }}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:border-cyan-500"
              >
                {currentUser?.role === 'SUPERADMIN' && <option value="SUPERADMIN">SUPERADMIN (Unrestricted access)</option>}
                <option value="ADMIN">ADMIN (Configured admin access)</option>
                <option value="EDITOR">EDITOR (Choose access below)</option>
                <option value="OPERATOR">OPERATOR (Power control & app management)</option>
                <option value="VIEWER">VIEWER (Read only)</option>
              </select>
            </div>

            </div>

            <div className="rounded-xl border border-slate-800 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <p className="font-bold text-white">Permissions</p>
                {role !== 'SUPERADMIN' && <button type="button" onClick={() => setPermissions(defaultPermissionsByRole[role] || [])} className="text-cyan-400 hover:text-cyan-300">Use {role} defaults</button>}
              </div>
              {role === 'SUPERADMIN' ? <p className="text-amber-300">Superadmin always has full access. Permissions cannot be restricted.</p> : permissionGroups.map(group => (
                <fieldset key={group.label} className="space-y-1.5">
                  <legend className="text-slate-400 font-semibold">{group.label}</legend>
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-x-5">{group.items.map(([key, label]) => (
                    <label key={key} className="flex items-center gap-2 py-1 text-slate-300">
                      <input type="checkbox" checked={permissions.includes(key)} onChange={e => setPermissions(current => e.target.checked ? [...current, key] : current.filter(item => item !== key))} className="accent-cyan-500" />
                      {label}
                    </label>
                  ))}</div>
                </fieldset>
              ))}
            </div>

            <div className="sticky bottom-0 col-span-full flex flex-wrap justify-end items-center gap-3 pt-4 pb-1 bg-slate-900 border-t border-slate-800">
              <button
                type="button"
                onClick={() => { setShowCreateModal(false); setEditingUser(null); }}
                className="min-w-28 px-5 py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 rounded-xl font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-w-36 inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold rounded-xl shadow-lg shadow-cyan-950/40 transition-colors"
              >
                <Check className="w-4 h-4" />
                {editingUser ? 'Save Access' : 'Create User'}
              </button>
            </div>
          </form>
        </div>
      </Modal>
    </div>
  );
};
