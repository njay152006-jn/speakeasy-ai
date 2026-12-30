import React, { useState } from 'react'
import { Save, ShieldCheck, User } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { LANGUAGES, useLanguage } from '../context/LanguageContext'

export default function ProfileSettingsPage() {
  const { user, updateProfile } = useAuth()
  const { darkMode, toggleDarkMode, highContrast, toggleHighContrast, fontSize, setFontSize } = useTheme()
  const { setLanguage } = useLanguage()

  const [form, setForm] = useState({
    full_name: user?.profile?.full_name || '',
    preferred_language: user?.profile?.preferred_language || 'en',
    communication_mode: user?.profile?.communication_mode || 'multimodal',
    bio: user?.profile?.bio || '',
  })
  const [saved, setSaved] = useState('')
  const [error, setError] = useState('')

  const handleSave = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await updateProfile({
        ...form,
        accessibility_font_size: fontSize,
        high_contrast: highContrast,
      })
      setLanguage(form.preferred_language)
      setSaved('Profile & accessibility settings saved!')
      setTimeout(() => setSaved(''), 3000)
    } catch (err) {
      setError(err?.response?.data?.detail || 'Could not update profile.')
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <h1 className="font-display text-3xl font-bold gradient-text">Profile &amp; Accessibility Settings</h1>

      {/* Read-only Account Summary */}
      <div className="glass-card rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 via-purple-600 to-cyan-500 text-white flex items-center justify-center">
            <User className="w-6 h-6" />
          </div>
          <div>
            <div className="font-display font-bold text-lg">{user?.profile?.full_name || user?.username}</div>
            <div className="text-sm text-slate-500">{user?.email}</div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-purple-500/15 text-purple-600 dark:text-cyan-300 uppercase">
            <ShieldCheck className="w-3.5 h-3.5" /> Role: {user?.role}
          </span>
          <span className={`px-3 py-1 rounded-full ${user?.is_active ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-red-500/15 text-red-500'}`}>
            {user?.is_active ? 'Active' : 'Inactive'}
          </span>
        </div>
      </div>

      <form onSubmit={handleSave} className="glass-card rounded-3xl p-6 space-y-5">
        {saved && <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-sm font-semibold">{saved}</div>}
        {error && <div role="alert" className="p-3 rounded-xl bg-red-500/15 text-red-600 dark:text-red-300 text-sm font-semibold">{error}</div>}

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Full Name</label>
            <input
              type="text"
              required
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-white/80 dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Preferred Language</label>
            <select
              value={form.preferred_language}
              onChange={(e) => setForm({ ...form, preferred_language: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-white/80 dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>{l.name} ({l.native})</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Primary Communication Mode</label>
          <select
            value={form.communication_mode}
            onChange={(e) => setForm({ ...form, communication_mode: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl bg-white/80 dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
          >
            <option value="multimodal">Multimodal (ISL + Pictures + Voice + AI)</option>
            <option value="isl">Indian Sign Language (ISL)</option>
            <option value="picture">Picture Communication Board</option>
            <option value="voice">Text-to-Speech / Voice</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Communication Bio / Notes for Caregivers</label>
          <textarea
            rows={3}
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl bg-white/80 dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
          />
        </div>

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <h2 className="font-display font-bold text-lg">Accessibility Preferences</h2>
          <div className="flex flex-wrap gap-4">
            <button type="button" onClick={toggleDarkMode} className="px-4 py-2 rounded-xl glass-card text-sm font-semibold">
              Theme: {darkMode ? 'Dark Mode' : 'Light Mode'}
            </button>
            <button type="button" onClick={toggleHighContrast} className="px-4 py-2 rounded-xl glass-card text-sm font-semibold">
              High Contrast: {highContrast ? 'ON' : 'OFF'}
            </button>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">Text Size:</span>
              {['sm', 'md', 'lg', 'xl'].map((sz) => (
                <button
                  key={sz} type="button" onClick={() => setFontSize(sz)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold ${fontSize === sz ? 'bg-blue-600 text-white' : 'bg-slate-200 dark:bg-slate-800'}`}
                >
                  {sz.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button type="submit" className="btn-primary">
          <Save className="w-4 h-4" /> Save Profile
        </button>
      </form>
    </div>
  )
}
