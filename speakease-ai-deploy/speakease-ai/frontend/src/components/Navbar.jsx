import React, { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  Contrast,
  Globe,
  LogOut,
  Menu,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
  X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { useLanguage } from '../context/LanguageContext'

export default function Navbar() {
  const { user, logout } = useAuth()
  const { darkMode, toggleDarkMode, highContrast, toggleHighContrast, fontSize, setFontSize } = useTheme()
  const { language, setLanguage, LANGUAGES, t } = useLanguage()
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)

  const isAdmin = user?.role === 'admin'
  const onAdminDashboard = location.pathname.startsWith('/admin')

  const navLinks = user
    ? [
        ...(isAdmin ? [{ to: '/admin/dashboard', label: 'Admin' }] : []),
        { to: '/user/dashboard', label: isAdmin ? 'User Features' : t('dashboard') },
        { to: '/isl', label: t('isl') },
        { to: '/text-to-sign', label: t('textToSign') },
        { to: '/voice', label: t('voice') },
        { to: '/pictures', label: t('pictures') },
        { to: '/ai-assistant', label: t('ai') },
        { to: '/emotions', label: t('emotions') },
        { to: '/history', label: t('history') },
      ]
    : []

  const homePath = user ? (isAdmin ? '/admin/dashboard' : '/user/dashboard') : '/'

  return (
    <header className="sticky top-0 z-50 backdrop-blur-xl bg-white/80 dark:bg-slate-950/80 border-b border-slate-200/70 dark:border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          <Link to={homePath} className="flex items-center gap-2 font-display font-extrabold text-xl shrink-0">
            <span className={`p-2 rounded-xl text-white shadow ${
              isAdmin
                ? 'bg-gradient-to-br from-indigo-700 via-purple-700 to-fuchsia-600'
                : 'bg-gradient-to-br from-blue-600 via-purple-600 to-pink-500'
            }`}>
              {isAdmin ? <ShieldCheck className="w-5 h-5" /> : <Sparkles className="w-5 h-5" />}
            </span>
            <span className="gradient-text">{t('appName')}</span>
          </Link>

          <nav className="hidden xl:flex items-center gap-1 overflow-x-auto">
            {navLinks.map((item) => {
              const active = location.pathname === item.to
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`px-2.5 py-1.5 rounded-lg text-sm font-medium transition whitespace-nowrap ${
                    active
                      ? isAdmin && item.to === '/admin/dashboard'
                        ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow'
                        : 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {item.label}
                </Link>
              )
            })}
          </nav>

          <div className="flex items-center gap-2">
            {/* Persistent Back to Admin Dashboard pill when Admin is using user-facing features */}
            {isAdmin && !onAdminDashboard && (
              <Link
                to="/admin/dashboard"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs font-bold shadow hover:brightness-110 transition whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Admin Dashboard
              </Link>
            )}

            {/* Language Selector */}
            <div className="hidden sm:flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-lg">
              <Globe className="w-4 h-4 text-cyan-500" />
              <select
                aria-label="Interface Language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="bg-transparent text-xs font-medium focus:outline-none"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code} className="bg-white dark:bg-slate-900">
                    {l.native}
                  </option>
                ))}
              </select>
            </div>

            {/* Font Size Control */}
            <div className="hidden md:flex items-center bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5 text-xs">
              {['sm', 'md', 'lg', 'xl'].map((sz) => (
                <button
                  key={sz}
                  onClick={() => setFontSize(sz)}
                  aria-label={`Font size ${sz}`}
                  className={`px-1.5 py-1 rounded ${fontSize === sz ? 'bg-blue-600 text-white font-bold' : 'text-slate-600 dark:text-slate-300'}`}
                >
                  {sz.toUpperCase()}
                </button>
              ))}
            </div>

            <button
              onClick={toggleHighContrast}
              aria-label="Toggle high contrast mode"
              title="High Contrast Mode"
              className={`p-2 rounded-lg transition ${
                highContrast ? 'bg-yellow-400 text-black' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
              }`}
            >
              <Contrast className="w-4 h-4" />
            </button>

            <button
              onClick={toggleDarkMode}
              aria-label="Toggle dark mode"
              className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            {user && (
              <Link
                to="/emergency"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold shadow-lg shadow-red-600/30 animate-pulse"
              >
                <AlertTriangle className="w-4 h-4" />
                <span className="hidden sm:inline">SOS</span>
              </Link>
            )}

            {user ? (
              <div className="flex items-center gap-1.5">
                {isAdmin && (
                  <Link
                    to="/admin/dashboard"
                    className="p-2 rounded-lg bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300"
                    title="Admin Dashboard"
                  >
                    <ShieldCheck className="w-4 h-4" />
                  </Link>
                )}
                <Link
                  to="/profile"
                  className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                  title="Profile & Settings"
                >
                  <User className="w-4 h-4" />
                </Link>
                <button
                  onClick={() => {
                    logout()
                    navigate('/login')
                  }}
                  aria-label="Logout"
                  title="Logout"
                  className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-red-500"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login" className="px-3 py-1.5 rounded-lg text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800">
                  Login
                </Link>
                <Link to="/register" className="btn-primary !py-1.5 !px-3.5 text-sm">
                  Get Started
                </Link>
              </div>
            )}

            {user && (
              <button
                onClick={() => setMobileOpen(!mobileOpen)}
                className="xl:hidden p-2 rounded-lg bg-slate-100 dark:bg-slate-800"
                aria-label="Toggle Menu"
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            )}
          </div>
        </div>

        {mobileOpen && user && (
          <div className="xl:hidden py-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-3 gap-2">
            {isAdmin && !onAdminDashboard && (
              <Link
                to="/admin/dashboard"
                onClick={() => setMobileOpen(false)}
                className="col-span-2 sm:col-span-3 px-3 py-2 rounded-xl text-sm font-bold bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-center"
              >
                ← Back to Admin Dashboard
              </Link>
            )}
            {navLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2 rounded-xl text-sm font-medium bg-slate-100 dark:bg-slate-800/80"
              >
                {item.label}
              </Link>
            ))}
          </div>
        )}
      </div>
    </header>
  )
}
