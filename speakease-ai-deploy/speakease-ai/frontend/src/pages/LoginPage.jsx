import React, { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { LogIn, ShieldCheck, Sparkles, User } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

function extractErrorMessage(err, fallback) {
  const detail = err?.response?.data?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg
  return fallback
}

export default function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const initialMode = location.state?.mode === 'admin' ? 'admin' : 'user'

  const [mode, setMode] = useState(initialMode)
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (user) {
      navigate(user.role === 'admin' ? '/admin/dashboard' : '/user/dashboard', { replace: true })
    }
  }, [user, navigate])

  const handleModeSwitch = (nextMode) => {
    setMode(nextMode)
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const trimmedEmail = form.email.trim().toLowerCase()
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.')
      return
    }
    if (!form.password) {
      setError('Please enter your password.')
      return
    }
    setLoading(true)
    try {
      const authenticatedUser = await login(trimmedEmail, form.password, mode)
      navigate(authenticatedUser.role === 'admin' ? '/admin/dashboard' : '/user/dashboard', { replace: true })
    } catch (err) {
      setError(extractErrorMessage(err, 'Login failed. Please check your email and password.'))
    } finally {
      setLoading(false)
    }
  }

  const isAdminMode = mode === 'admin'

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md glass-card rounded-3xl p-8 space-y-6"
      >
        <div className="text-center space-y-2">
          <div
            className={`w-12 h-12 mx-auto rounded-2xl text-white flex items-center justify-center shadow-lg transition-colors ${
              isAdminMode
                ? 'bg-gradient-to-br from-indigo-700 via-purple-700 to-fuchsia-600'
                : 'bg-gradient-to-br from-blue-600 via-purple-600 to-cyan-500'
            }`}
          >
            {isAdminMode ? <ShieldCheck className="w-6 h-6" /> : <Sparkles className="w-6 h-6" />}
          </div>
          <h1 className="font-display text-2xl font-bold">
            {isAdminMode ? 'Administrator Login' : 'User Login'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {isAdminMode
              ? 'Sign in with your administrator credentials to manage SpeakEase AI'
              : 'Sign in to access your SpeakEase AI learning dashboard'}
          </p>
        </div>

        {/* Role Selector Tabs: User Login vs Admin Login */}
        <div
          role="tablist"
          aria-label="Login account type"
          className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-slate-200/70 dark:bg-slate-800/80"
        >
          <button
            type="button"
            role="tab"
            aria-selected={!isAdminMode}
            onClick={() => handleModeSwitch('user')}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-semibold transition ${
              !isAdminMode
                ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow'
                : 'text-slate-700 dark:text-slate-300 hover:bg-white/50 dark:hover:bg-slate-700/50'
            }`}
          >
            <User className="w-4 h-4" />
            User Login
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isAdminMode}
            onClick={() => handleModeSwitch('admin')}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-semibold transition ${
              isAdminMode
                ? 'bg-gradient-to-r from-indigo-700 to-purple-600 text-white shadow'
                : 'text-slate-700 dark:text-slate-300 hover:bg-white/50 dark:hover:bg-slate-700/50'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            Admin Login
          </button>
        </div>

        {error && (
          <div role="alert" className="p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-red-600 dark:text-red-300 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="login-email" className="block text-sm font-medium mb-1">
              {isAdminMode ? 'Admin Email Address' : 'Email Address'}
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder={isAdminMode ? 'admin@yourdomain.com' : 'you@example.com'}
              className={`w-full px-4 py-3 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 focus:ring-2 focus:outline-none ${
                isAdminMode ? 'focus:ring-indigo-500' : 'focus:ring-cyan-500'
              }`}
            />
          </div>
          <div>
            <label htmlFor="login-password" className="block text-sm font-medium mb-1">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="••••••••"
              className={`w-full px-4 py-3 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 focus:ring-2 focus:outline-none ${
                isAdminMode ? 'focus:ring-indigo-500' : 'focus:ring-cyan-500'
              }`}
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className={`w-full py-3.5 rounded-xl font-semibold text-white inline-flex items-center justify-center gap-2 shadow-lg transition disabled:opacity-60 ${
              isAdminMode
                ? 'bg-gradient-to-r from-indigo-700 via-purple-700 to-fuchsia-600 hover:brightness-110'
                : 'btn-primary'
            }`}
          >
            <LogIn className="w-5 h-5" />
            {loading
              ? isAdminMode ? 'Verifying Admin...' : 'Signing in...'
              : isAdminMode ? 'Sign In as Admin' : 'Sign In as User'}
          </button>
        </form>

        <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-cyan-500 shrink-0" />
          <span>Account roles are verified strictly on the backend using hashed passwords and JWT authorization.</span>
        </div>

        {!isAdminMode ? (
          <p className="text-center text-sm text-slate-600 dark:text-slate-400">
            New to SpeakEase AI?{' '}
            <Link to="/register" className="font-semibold text-purple-600 dark:text-cyan-400 hover:underline">
              Create a User Account
            </Link>
          </p>
        ) : (
          <p className="text-center text-xs text-slate-500 dark:text-slate-400">
            Admin accounts cannot be created through public registration.
          </p>
        )}
      </motion.div>
    </div>
  )
}
