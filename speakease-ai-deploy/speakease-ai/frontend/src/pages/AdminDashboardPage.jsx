import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  BarChart3,
  BookOpen,
  Edit3,
  ExternalLink,
  Eye,
  LayoutDashboard,
  Plus,
  Search,
  Server,
  ShieldCheck,
  ShieldOff,
  Trash2,
  UserCheck,
  UserCog,
  Users,
  UserX,
  X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'

const EMPTY_ISL_FORM = {
  word_or_letter: '',
  resource_type: 'word',
  handedness: 'one-handed',
  instructions: '',
  hand_shape_code: 'open',
  source_name: 'ISLRTC Official Dictionary',
  source_url: 'https://islrtc.nic.in/isl-dictionary/',
  is_supported_live: false,
}

const SIDEBAR_TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'users', label: 'User Management', icon: Users },
  { id: 'content', label: 'ISL Content', icon: BookOpen },
  { id: 'system', label: 'System Status', icon: Server },
]

export default function AdminDashboardPage() {
  const { user: currentAdmin } = useAuth()
  const [activeTab, setActiveTab] = useState('overview')

  const [stats, setStats] = useState(null)
  const [systemStatus, setSystemStatus] = useState(null)
  const [activity, setActivity] = useState([])
  const [users, setUsers] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedUser, setSelectedUser] = useState(null)
  const [categories, setCategories] = useState([])
  const [cards, setCards] = useState([])
  const [islResources, setIslResources] = useState([])
  const [resourceFilter, setResourceFilter] = useState('all')
  const [vocabulary, setVocabulary] = useState([])
  const [feedback, setFeedback] = useState(null)
  const [adminForm, setAdminForm] = useState({ full_name: '', email: '', username: '', password: '' })
  const [creatingAdmin, setCreatingAdmin] = useState(false)

  const [newCard, setNewCard] = useState({ category_id: '', label: '', word_token: '', emoji_or_icon: '💬' })
  const [islForm, setIslForm] = useState(EMPTY_ISL_FORM)
  const [editingResourceId, setEditingResourceId] = useState(null)

  const showToast = (type, msg) => {
    setFeedback({ type, msg })
    setTimeout(() => setFeedback(null), 3500)
  }

  const loadUsers = async (query = searchTerm) => {
    const { data } = await api.get('/admin/users', { params: query.trim() ? { search: query.trim() } : {} })
    setUsers(data)
  }

  const loadAdminData = async () => {
    const [st, sys, act, cats, cds, isl, voc] = await Promise.all([
      api.get('/admin/stats'),
      api.get('/admin/system-status'),
      api.get('/admin/activity?limit=25'),
      api.get('/categories'),
      api.get('/cards'),
      api.get('/isl/resources'),
      api.get('/admin/vocabulary'),
    ])
    setStats(st.data)
    setSystemStatus(sys.data)
    setActivity(act.data?.recent_recognitions || [])
    setCategories(cats.data)
    setCards(cds.data)
    setIslResources(isl.data)
    setVocabulary(voc.data?.supported_signs || [])
    if (cats.data.length > 0 && !newCard.category_id) {
      setNewCard((c) => ({ ...c, category_id: cats.data[0].id }))
    }
    await loadUsers(searchTerm)
  }

  useEffect(() => {
    loadAdminData().catch(() => showToast('error', 'Failed to load admin dashboard data.'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleCreateAdmin = async (e) => {
    e.preventDefault()
    setCreatingAdmin(true)
    try {
      const { data } = await api.post('/admin/admins', adminForm)
      setAdminForm({ full_name: '', email: '', username: '', password: '' })
      await loadAdminData()
      showToast('success', `Administrator account created for ${data.email}.`)
    } catch (err) {
      showToast('error', err?.response?.data?.detail || 'Could not create administrator account.')
    } finally {
      setCreatingAdmin(false)
    }
  }

  const handleSearchUsers = async (e) => {
    e.preventDefault()
    try {
      await loadUsers(searchTerm)
    } catch {
      showToast('error', 'Failed to search users.')
    }
  }

  const handleToggleUser = async (userId) => {
    try {
      await api.patch(`/admin/users/${userId}/toggle-active`)
      await loadAdminData()
      showToast('success', 'User account status updated.')
    } catch (err) {
      showToast('error', err?.response?.data?.detail || 'Could not update user status.')
    }
  }

  const handleToggleRole = async (u) => {
    const nextRole = u.role === 'admin' ? 'user' : 'admin'
    const actionLabel = nextRole === 'admin' ? 'promote to ADMIN' : 'revoke ADMIN privileges from'
    if (!window.confirm(`Are you sure you want to ${actionLabel} "${u.email}"?`)) return
    try {
      await api.patch(`/admin/users/${u.id}/role`, { role: nextRole })
      await loadAdminData()
      showToast('success', `Updated ${u.email} role to ${nextRole.toUpperCase()}.`)
    } catch (err) {
      showToast('error', err?.response?.data?.detail || 'Could not update user role.')
    }
  }

  const handleDeleteUser = async (u) => {
    if (!window.confirm(`Permanently delete user account "${u.email}"? This cannot be undone.`)) return
    try {
      await api.delete(`/admin/users/${u.id}`)
      if (selectedUser?.id === u.id) setSelectedUser(null)
      await loadAdminData()
      showToast('success', `Deleted user "${u.email}".`)
    } catch (err) {
      showToast('error', err?.response?.data?.detail || 'Could not delete user.')
    }
  }

  const handleViewUser = async (userId) => {
    try {
      const { data } = await api.get(`/admin/users/${userId}`)
      setSelectedUser(data)
    } catch {
      showToast('error', 'Could not load user details.')
    }
  }

  const handleAddCard = async (e) => {
    e.preventDefault()
    try {
      await api.post('/admin/cards', { ...newCard, category_id: Number(newCard.category_id) })
      setNewCard({ ...newCard, label: '', word_token: '' })
      await loadAdminData()
      showToast('success', 'Communication card added.')
    } catch (err) {
      showToast('error', err?.response?.data?.detail || 'Could not add card.')
    }
  }

  const handleSaveISL = async (e) => {
    e.preventDefault()
    try {
      if (editingResourceId) {
        await api.put(`/admin/isl-resources/${editingResourceId}`, islForm)
        showToast('success', 'ISL learning resource updated.')
      } else {
        await api.post('/admin/isl-resources', islForm)
        showToast('success', 'ISL learning resource added.')
      }
      setIslForm(EMPTY_ISL_FORM)
      setEditingResourceId(null)
      await loadAdminData()
    } catch (err) {
      showToast('error', err?.response?.data?.detail || 'Could not save ISL resource.')
    }
  }

  const startEditResource = (res) => {
    setEditingResourceId(res.id)
    setIslForm({
      word_or_letter: res.word_or_letter || '',
      resource_type: res.resource_type || 'word',
      handedness: res.handedness || 'one-handed',
      instructions: res.instructions || '',
      hand_shape_code: res.hand_shape_code || 'open',
      source_name: res.source_name || 'ISLRTC Official Dictionary',
      source_url: res.source_url || 'https://islrtc.nic.in/isl-dictionary/',
      is_supported_live: Boolean(res.is_supported_live),
    })
    setActiveTab('content')
  }

  const filteredResources = resourceFilter === 'all'
    ? islResources
    : islResources.filter((r) => r.resource_type === resourceFilter)

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Responsive Admin Sidebar */}
        <aside className="lg:w-64 shrink-0 space-y-4">
          <div className="rounded-3xl p-5 bg-gradient-to-br from-slate-900 via-indigo-950 to-purple-950 text-white border border-purple-500/30 shadow-xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-white/10 border border-white/20 text-purple-200">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <div className="font-display font-bold text-base leading-tight">Admin Console</div>
                <div className="text-[11px] text-purple-200/80 truncate max-w-[140px]">
                  {currentAdmin?.email}
                </div>
              </div>
            </div>

            <nav className="grid grid-cols-2 lg:grid-cols-1 gap-1.5" aria-label="Admin sections">
              {SIDEBAR_TABS.map((tab) => {
                const Icon = tab.icon
                const active = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold transition text-left ${
                      active
                        ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow'
                        : 'text-indigo-100/80 hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                )
              })}
            </nav>

            <div className="pt-2 border-t border-white/15">
              <Link
                to="/user/dashboard"
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 text-sm font-bold transition"
              >
                <ExternalLink className="w-4 h-4" />
                Open User Features
              </Link>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="flex-1 min-w-0 space-y-6">
          {/* Header Banner */}
          <div className="rounded-3xl p-6 bg-gradient-to-r from-slate-900 via-indigo-900 to-purple-900 text-white shadow-xl flex flex-wrap items-center justify-between gap-4 border border-purple-500/30">
            <div>
              <span className="inline-block text-[11px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-purple-500/30 text-purple-200 mb-1">
                Administrator Mode
              </span>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold">
                SpeakEase AI Admin Dashboard
              </h1>
              <p className="text-sm text-indigo-100/90 mt-0.5">
                Real-time database statistics, user &amp; role management, ISL content, and system monitoring.
              </p>
            </div>
            <Link
              to="/user/dashboard"
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 hover:brightness-110 text-white font-bold text-sm flex items-center gap-2 shadow-lg transition"
            >
              <ExternalLink className="w-4 h-4" />
              Open User Features
            </Link>
          </div>

          {feedback && (
            <div
              role="status"
              className={`p-3 rounded-xl text-sm font-semibold ${
                feedback.type === 'error'
                  ? 'bg-red-500/15 border border-red-500/40 text-red-600 dark:text-red-300'
                  : 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
              }`}
            >
              {feedback.msg}
            </div>
          )}

          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {stats && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {[
                    { label: 'Total Registered Users', val: stats.total_users, sub: `${stats.inactive_users} inactive` },
                    { label: 'Active Users', val: stats.active_users, sub: 'Currently enabled' },
                    { label: 'Total Administrators', val: stats.total_admins, sub: 'Verified ADMIN role' },
                    { label: 'Recognition Sessions', val: stats.total_sign_recognitions, sub: 'Live & practice logs' },
                    { label: 'Available ISL Signs', val: stats.total_supported_vocabulary, sub: 'Live webcam supported' },
                    { label: 'Learning Resources', val: stats.total_isl_resources, sub: `${stats.total_cards} comm cards` },
                  ].map((s) => (
                    <div key={s.label} className="glass-card rounded-2xl p-5">
                      <BarChart3 className="w-5 h-5 text-cyan-500 mb-2" />
                      <div className="font-display text-3xl font-extrabold">{s.val}</div>
                      <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">{s.label}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{s.sub}</div>
                    </div>
                  ))}
                </div>
              )}

              <div className="glass-card rounded-3xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-bold text-lg flex items-center gap-2">
                    <Activity className="w-5 h-5 text-purple-500" /> Recent Recognition Activity
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('system')}
                    className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline"
                  >
                    View Full System Status
                  </button>
                </div>
                {activity.length === 0 ? (
                  <p className="text-sm text-slate-500">No recognition sessions recorded in the database yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                          <th className="py-2 pr-3">User</th>
                          <th className="py-2 pr-3">Sign</th>
                          <th className="py-2 pr-3">Mode</th>
                          <th className="py-2 pr-3">Match</th>
                          <th className="py-2">Time</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activity.slice(0, 8).map((row) => (
                          <tr key={row.id} className="border-b border-slate-100 dark:border-slate-800/60">
                            <td className="py-2.5 pr-3">{row.user_name || row.user_email}</td>
                            <td className="py-2.5 pr-3 font-semibold">{row.recognized_sign}</td>
                            <td className="py-2.5 pr-3 uppercase text-xs text-cyan-600 dark:text-cyan-400">{row.mode}</td>
                            <td className="py-2.5 pr-3 text-xs">
                              {row.confidence !== null ? `${Math.round(row.confidence * 100)}%` : '—'}
                            </td>
                            <td className="py-2.5 text-xs text-slate-500">
                              {new Date(row.created_at).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* USER MANAGEMENT TAB */}
          {activeTab === 'users' && (
            <div className="glass-card rounded-3xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display font-bold text-xl flex items-center gap-2">
                  <Users className="w-5 h-5 text-blue-500" /> User &amp; Role Management ({users.length})
                </h2>

                <form onSubmit={handleSearchUsers} className="flex gap-2 w-full sm:w-auto">
                  <div className="relative flex-1 sm:w-72">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Search by name or email..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm"
                    />
                  </div>
                  <button type="submit" className="btn-primary !py-2 !px-4 text-sm">Search</button>
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => { setSearchTerm(''); loadUsers('') }}
                      className="px-3 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-semibold"
                    >
                      Reset
                    </button>
                  )}
                </form>
              </div>

              <section className="rounded-2xl border border-purple-500/25 bg-gradient-to-br from-indigo-500/5 to-purple-500/10 p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-purple-500" />
                  <div>
                    <h3 className="font-bold">Add Administrator</h3>
                    <p className="text-xs text-slate-500">Create an admin account here. No terminal commands are required.</p>
                  </div>
                </div>
                <form onSubmit={handleCreateAdmin} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input required minLength={2} maxLength={150} value={adminForm.full_name} onChange={(e) => setAdminForm({ ...adminForm, full_name: e.target.value })} placeholder="Administrator full name" className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm" />
                  <input required type="email" value={adminForm.email} onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })} placeholder="Administrator email" className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm" />
                  <input value={adminForm.username} onChange={(e) => setAdminForm({ ...adminForm, username: e.target.value })} placeholder="Username (optional; generated if blank)" className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm" />
                  <input required type="password" minLength={8} maxLength={128} autoComplete="new-password" value={adminForm.password} onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })} placeholder="Temporary password (8+ characters)" className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm" />
                  <div className="sm:col-span-2 flex justify-end">
                    <button type="submit" disabled={creatingAdmin} className="btn-primary !py-2.5 !px-5 text-sm disabled:opacity-60">{creatingAdmin ? 'Creating...' : 'Create Admin Account'}</button>
                  </div>
                </form>
              </section>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                      <th className="py-2.5 pr-3">Name</th>
                      <th className="py-2.5 pr-3">Email</th>
                      <th className="py-2.5 pr-3">Role</th>
                      <th className="py-2.5 pr-3">Status</th>
                      <th className="py-2.5 pr-3">Sessions</th>
                      <th className="py-2.5">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => {
                      const isSelf = currentAdmin?.id === u.id
                      return (
                        <tr key={u.id} className="border-b border-slate-100 dark:border-slate-800/60">
                          <td className="py-3 pr-3 font-semibold">
                            {u.full_name || u.username}
                            {isSelf && <span className="ml-1.5 text-[10px] font-bold text-cyan-500">(You)</span>}
                          </td>
                          <td className="py-3 pr-3">{u.email}</td>
                          <td className="py-3 pr-3">
                            <span className={`uppercase text-[11px] font-bold px-2 py-0.5 rounded-full ${
                              u.role === 'admin'
                                ? 'bg-purple-500/20 text-purple-600 dark:text-purple-300'
                                : 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                            }`}>
                              {u.role}
                            </span>
                          </td>
                          <td className="py-3 pr-3">
                            <span className={`text-xs font-semibold ${u.is_active ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}`}>
                              {u.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="py-3 pr-3">{u.recognition_count}</td>
                          <td className="py-3 flex flex-wrap gap-1.5">
                            <button
                              onClick={() => handleViewUser(u.id)}
                              className="px-2.5 py-1 rounded-lg bg-blue-500/15 text-blue-600 dark:text-cyan-300 text-xs font-semibold flex items-center gap-1"
                            >
                              <Eye className="w-3.5 h-3.5" /> Details
                            </button>
                            {!isSelf && (
                              <>
                                <button
                                  onClick={() => handleToggleRole(u)}
                                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 ${
                                    u.role === 'admin'
                                      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                      : 'bg-purple-500/15 text-purple-700 dark:text-purple-300'
                                  }`}
                                >
                                  {u.role === 'admin' ? <ShieldOff className="w-3.5 h-3.5" /> : <UserCog className="w-3.5 h-3.5" />}
                                  {u.role === 'admin' ? 'Revoke Admin' : 'Make Admin'}
                                </button>
                                <button
                                  onClick={() => handleToggleUser(u.id)}
                                  className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-800 text-xs font-semibold flex items-center gap-1"
                                >
                                  {u.is_active ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                                  {u.is_active ? 'Deactivate' : 'Activate'}
                                </button>
                                {u.role !== 'admin' && (
                                  <button
                                    onClick={() => handleDeleteUser(u)}
                                    className="px-2.5 py-1 rounded-lg bg-red-500/15 text-red-600 dark:text-red-400 text-xs font-semibold flex items-center gap-1"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" /> Delete
                                  </button>
                                )}
                              </>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                    {users.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-6 text-center text-slate-500">No matching users found.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ISL CONTENT MANAGEMENT TAB */}
          {activeTab === 'content' && (
            <div className="space-y-6">
              {/* Supported Vocabulary */}
              <div className="glass-card rounded-3xl p-6 space-y-4">
                <h2 className="font-display font-bold text-xl flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-purple-500" /> Supported Live ISL Vocabulary ({vocabulary.length})
                </h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {vocabulary.map((item) => (
                    <div key={item.sign} className="p-3 rounded-xl bg-slate-100/80 dark:bg-slate-800/60 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm">{item.sign}</span>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-600 dark:text-cyan-300">
                          {item.hands} hand{item.hands > 1 ? 's' : ''}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{item.description}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid lg:grid-cols-2 gap-6">
                {/* Add/Edit ISL Learning Resource */}
                <div className="glass-card rounded-3xl p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display font-bold text-xl">
                      {editingResourceId ? 'Edit ISL Learning Resource' : 'Add ISL Learning Resource'}
                    </h2>
                    {editingResourceId && (
                      <button
                        type="button"
                        onClick={() => { setEditingResourceId(null); setIslForm(EMPTY_ISL_FORM) }}
                        className="text-xs text-slate-500 hover:underline"
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>
                  <form onSubmit={handleSaveISL} className="space-y-3">
                    <input
                      type="text" required placeholder="Word or Letter (e.g. School)"
                      value={islForm.word_or_letter}
                      onChange={(e) => setIslForm({ ...islForm, word_or_letter: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={islForm.resource_type}
                        onChange={(e) => setIslForm({ ...islForm, resource_type: e.target.value })}
                        className="px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm"
                      >
                        <option value="word">Word</option>
                        <option value="alphabet">Alphabet</option>
                        <option value="phrase">Phrase</option>
                      </select>
                      <select
                        value={islForm.handedness}
                        onChange={(e) => setIslForm({ ...islForm, handedness: e.target.value })}
                        className="px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm"
                      >
                        <option value="one-handed">One-Handed</option>
                        <option value="two-handed">Two-Handed</option>
                      </select>
                    </div>
                    <input
                      type="text" placeholder="3D Hand Shape Code (e.g. open, fist, c_shape)"
                      value={islForm.hand_shape_code}
                      onChange={(e) => setIslForm({ ...islForm, hand_shape_code: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text" placeholder="Source Name"
                        value={islForm.source_name}
                        onChange={(e) => setIslForm({ ...islForm, source_name: e.target.value })}
                        className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm"
                      />
                      <input
                        type="url" placeholder="Reference / Video / Image URL"
                        value={islForm.source_url}
                        onChange={(e) => setIslForm({ ...islForm, source_url: e.target.value })}
                        className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm"
                      />
                    </div>
                    <textarea
                      rows={2} required placeholder="ISL Signing Instructions"
                      value={islForm.instructions}
                      onChange={(e) => setIslForm({ ...islForm, instructions: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
                    />
                    <label className="flex items-center gap-2 text-xs font-medium">
                      <input
                        type="checkbox"
                        checked={islForm.is_supported_live}
                        onChange={(e) => setIslForm({ ...islForm, is_supported_live: e.target.checked })}
                      />
                      Mark as Live Recognition Supported
                    </label>
                    <button type="submit" className="btn-primary">
                      {editingResourceId ? <Edit3 className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                      {editingResourceId ? 'Save Changes' : 'Add ISL Resource'}
                    </button>
                  </form>

                  <div className="flex gap-1.5 pt-2">
                    {['all', 'alphabet', 'word', 'phrase'].map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setResourceFilter(f)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold capitalize ${
                          resourceFilter === f
                            ? 'bg-purple-600 text-white'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>

                  <div className="max-h-64 overflow-y-auto space-y-1.5">
                    {filteredResources.map((r) => (
                      <div key={r.id} className="flex items-center justify-between gap-2 text-sm p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800/60">
                        <div className="min-w-0">
                          <span className="font-semibold">{r.word_or_letter}</span>
                          <span className="text-xs ml-2 text-slate-500">({r.resource_type} · {r.handedness})</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => startEditResource(r)}
                            aria-label={`Edit ${r.word_or_letter}`}
                            className="text-blue-500 hover:text-blue-400"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={async () => {
                              await api.delete(`/admin/isl-resources/${r.id}`)
                              await loadAdminData()
                              showToast('success', 'ISL resource deleted.')
                            }}
                            aria-label={`Delete ${r.word_or_letter}`}
                            className="text-red-500 hover:text-red-400"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Add/Delete Communication Cards */}
                <div className="glass-card rounded-3xl p-6 space-y-4">
                  <h2 className="font-display font-bold text-xl">Communication Cards</h2>
                  <form onSubmit={handleAddCard} className="space-y-3">
                    <select
                      value={newCard.category_id}
                      onChange={(e) => setNewCard({ ...newCard, category_id: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
                    >
                      {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    <input
                      type="text" required placeholder="Label (e.g. Juice)"
                      value={newCard.label} onChange={(e) => setNewCard({ ...newCard, label: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
                    />
                    <input
                      type="text" required placeholder="Word Token (e.g. juice)"
                      value={newCard.word_token} onChange={(e) => setNewCard({ ...newCard, word_token: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
                    />
                    <button type="submit" className="btn-primary"><Plus className="w-4 h-4" /> Add Card</button>
                  </form>
                  <div className="max-h-64 overflow-y-auto space-y-1.5 pt-2">
                    {cards.map((c) => (
                      <div key={c.id} className="flex items-center justify-between text-sm p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800/60">
                        <span>{c.emoji_or_icon} {c.label} ({c.category_name})</span>
                        <button
                          onClick={async () => {
                            await api.delete(`/admin/cards/${c.id}`)
                            await loadAdminData()
                            showToast('success', 'Card deleted.')
                          }}
                          className="text-red-500"
                          aria-label={`Delete ${c.label}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SYSTEM STATUS TAB */}
          {activeTab === 'system' && (
            <div className="space-y-6">
              {systemStatus && (
                <div className="glass-card rounded-3xl p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display font-bold text-xl flex items-center gap-2">
                      <Server className="w-5 h-5 text-emerald-500" /> Application Status &amp; Platform Metrics
                    </h2>
                    <span className="text-xs font-bold uppercase px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-300">
                      {systemStatus.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">Auth Mode: {systemStatus.auth_mode}</p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { label: 'Alphabet Resources', val: systemStatus.alphabet_resources },
                      { label: 'Word Resources', val: systemStatus.word_resources },
                      { label: 'Phrase Resources', val: systemStatus.phrase_resources },
                      { label: 'Live ISL Signs', val: systemStatus.supported_live_signs },
                      { label: 'Categories', val: systemStatus.total_categories },
                      { label: 'Comm Cards', val: systemStatus.total_cards },
                      { label: 'User Favorites', val: systemStatus.total_favorites },
                      { label: 'Custom Cards', val: systemStatus.total_custom_cards },
                    ].map((m) => (
                      <div key={m.label} className="p-3.5 rounded-2xl bg-slate-100/80 dark:bg-slate-800/60">
                        <div className="font-display text-2xl font-extrabold">{m.val}</div>
                        <div className="text-xs text-slate-500">{m.label}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="glass-card rounded-3xl p-6 space-y-4">
                <h2 className="font-display font-bold text-lg flex items-center gap-2">
                  <Activity className="w-5 h-5 text-cyan-500" /> Recent Recognition Activity ({activity.length})
                </h2>
                {activity.length === 0 ? (
                  <p className="text-sm text-slate-500">No recognition activity recorded yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                          <th className="py-2 pr-3">User</th>
                          <th className="py-2 pr-3">Sign</th>
                          <th className="py-2 pr-3">Mode</th>
                          <th className="py-2 pr-3">Match Score</th>
                          <th className="py-2">Timestamp</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activity.map((row) => (
                          <tr key={row.id} className="border-b border-slate-100 dark:border-slate-800/60">
                            <td className="py-2.5 pr-3">{row.user_name || row.user_email}</td>
                            <td className="py-2.5 pr-3 font-semibold">{row.recognized_sign}</td>
                            <td className="py-2.5 pr-3 uppercase text-xs text-cyan-600 dark:text-cyan-400">{row.mode}</td>
                            <td className="py-2.5 pr-3 text-xs">
                              {row.confidence !== null ? `${Math.round(row.confidence * 100)}%` : '—'}
                            </td>
                            <td className="py-2.5 text-xs text-slate-500">
                              {new Date(row.created_at).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* User Details Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-card rounded-3xl p-6 max-w-md w-full space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-xl">User Account Details</h3>
              <button onClick={() => setSelectedUser(null)} className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2 text-sm">
              <p><strong>Full Name:</strong> {selectedUser.full_name || '—'}</p>
              <p><strong>Username:</strong> {selectedUser.username}</p>
              <p><strong>Email:</strong> {selectedUser.email}</p>
              <p><strong>Role:</strong> <span className="uppercase font-bold">{selectedUser.role}</span></p>
              <p><strong>Status:</strong> {selectedUser.is_active ? 'Active' : 'Inactive'}</p>
              <p><strong>Language:</strong> {selectedUser.preferred_language}</p>
              <p><strong>Mode:</strong> {selectedUser.communication_mode}</p>
              <p><strong>Recognition Sessions:</strong> {selectedUser.recognition_count}</p>
              <p><strong>Communications Logged:</strong> {selectedUser.communication_count}</p>
              <p><strong>Joined:</strong> {new Date(selectedUser.created_at).toLocaleString()}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
