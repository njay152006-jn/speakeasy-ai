import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  Award,
  BookOpen,
  Brain,
  Camera,
  Clock,
  Grid,
  Heart,
  Layers,
  ArrowLeft,
  Mic,
  ShieldCheck,
  Target,
  User,
  Volume2,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useVoice } from '../context/VoiceContext'
import api from '../services/api'

const LEARNING_MODULES = [
  { to: '/isl', title: 'ISL Alphabet Learning', desc: 'Explore supported Indian Sign Language letters & guides', icon: BookOpen, grad: 'from-cyan-500 to-teal-500' },
  { to: '/text-to-sign', title: '3D Sign Learning', desc: 'Convert text into step-by-step 3D hand poses', icon: Award, grad: 'from-indigo-500 to-purple-500' },
  { to: '/isl', title: 'Live Sign Recognition', desc: 'Real-time MediaPipe webcam ISL detection', icon: Camera, grad: 'from-blue-500 to-cyan-500' },
  { to: '/isl', title: 'Sign-to-Sentence', desc: 'Auto-collect stable signs into editable sentences', icon: Layers, grad: 'from-purple-500 to-blue-500' },
  { to: '/isl', title: 'Practice Mode', desc: 'Test signs with live webcam feedback', icon: Target, grad: 'from-blue-600 to-indigo-500' },
  { to: '/voice', title: 'Text-to-Speech & Voice', desc: 'Speech synthesis, recognition & commands', icon: Mic, grad: 'from-purple-500 to-pink-500' },
]

const SUPPORT_TOOLS = [
  { to: '/pictures', title: 'Picture Board', desc: '10 categories & custom communication cards', icon: Grid, grad: 'from-cyan-500 to-blue-500' },
  { to: '/ai-assistant', title: 'AI Assistant', desc: 'Keywords to sentences, grammar & simplify', icon: Brain, grad: 'from-violet-500 to-purple-500' },
  { to: '/emotions', title: 'Emotions', desc: 'Express feelings clearly with one tap', icon: Heart, grad: 'from-pink-500 to-rose-500' },
  { to: '/history', title: 'Personal History', desc: 'Private recognition & communication logs', icon: Clock, grad: 'from-emerald-500 to-cyan-500' },
  { to: '/profile', title: 'Profile & Settings', desc: 'Account info, language & accessibility', icon: User, grad: 'from-slate-600 to-slate-800' },
  { to: '/emergency', title: 'Emergency SOS', desc: 'One-touch urgent messages & contacts', icon: AlertTriangle, grad: 'from-red-600 to-orange-500' },
]

export default function DashboardPage() {
  const { user } = useAuth()
  const { speak, startListening, isListening, lastCommand } = useVoice()
  const [quickText, setQuickText] = useState('')
  const [history, setHistory] = useState([])
  const [signHistory, setSignHistory] = useState([])

  useEffect(() => {
    api.get('/history?limit=50').then((r) => setHistory(r.data)).catch(() => {})
    api.get('/isl/history?limit=50').then((r) => setSignHistory(r.data)).catch(() => {})
  }, [])

  const uniqueSigns = new Set(signHistory.map((item) => item.recognized_sign).filter(Boolean)).size
  const practiceSessions = signHistory.filter((item) => item.mode === 'practice').length
  const recentHistory = history.slice(0, 5)
  const recentSigns = signHistory.slice(0, 5)

  const handleQuickSpeak = async (e) => {
    e.preventDefault()
    if (!quickText.trim()) return
    speak(quickText)
    try {
      const { data } = await api.post('/history', {
        source_module: 'dashboard_quick_speak',
        message_text: quickText,
        language: user?.profile?.preferred_language || 'en',
      })
      setHistory((prev) => [data, ...prev])
      setQuickText('')
    } catch {}
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* User Learning Hub Hero Banner */}
      <div className="rounded-3xl p-6 sm:p-8 bg-gradient-to-r from-blue-600 via-cyan-600 to-teal-500 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/20">
              Learner Dashboard
            </span>
            <span className="text-xs font-semibold uppercase px-2.5 py-1 rounded-full bg-white/15">
              {user?.role}
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold mt-2">
            Welcome, {user?.profile?.full_name || user?.username}
          </h1>
          <p className="text-white/90 text-sm mt-1">
            {user?.email} · Practice Indian Sign Language, convert signs to speech, and track your personal progress.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {user?.role === 'admin' && (
            <Link
              to="/admin/dashboard"
              className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl font-bold bg-indigo-950/90 hover:bg-indigo-950 text-white border border-white/25 shadow-md transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <ShieldCheck className="w-4 h-4 text-purple-300" />
              Back to Admin Dashboard
            </Link>
          )}
          <button
            onClick={() => startListening('en-IN', true)}
          className={`inline-flex items-center gap-2 px-5 py-3 rounded-2xl font-semibold transition shrink-0 ${
            isListening
              ? 'bg-pink-500 text-white animate-pulse'
              : 'bg-white text-blue-700 hover:bg-blue-50 shadow-md'
          }`}
        >
          <Mic className="w-5 h-5" />
          {isListening ? 'Listening...' : 'Voice Command'}
          </button>
        </div>
      </div>

      {lastCommand && (
        <div className="p-3 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-sm font-medium">
          Last Voice Command: {lastCommand}
        </div>
      )}

      {/* Personal Learning Progress */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Signs Recognized', val: signHistory.length, icon: Camera, color: 'text-blue-500' },
          { label: 'Unique Signs Tried', val: uniqueSigns, icon: Award, color: 'text-cyan-500' },
          { label: 'Practice Attempts', val: practiceSessions, icon: Target, color: 'text-purple-500' },
          { label: 'Messages Spoken', val: history.length, icon: Volume2, color: 'text-teal-500' },
        ].map((stat) => {
          const Icon = stat.icon
          return (
            <div key={stat.label} className="glass-card rounded-2xl p-4 flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800">
                <Icon className={`w-5 h-5 ${stat.color}`} />
              </div>
              <div>
                <div className="font-display text-2xl font-extrabold">{stat.val}</div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{stat.label}</div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Quick Speak Bar */}
      <form onSubmit={handleQuickSpeak} className="glass-card rounded-2xl p-4 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={quickText}
          onChange={(e) => setQuickText(e.target.value)}
          placeholder="Type anything here to speak aloud immediately..."
          aria-label="Quick message to speak"
          className="flex-1 px-4 py-3 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-cyan-500 focus:outline-none text-base"
        />
        <button type="submit" className="btn-primary px-6 py-3">
          <Volume2 className="w-5 h-5" />
          Speak Now
        </button>
      </form>

      {/* ISL Learning & Recognition Modules */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold">ISL Learning &amp; Recognition</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {LEARNING_MODULES.map((m, i) => {
            const Icon = m.icon
            return (
              <motion.div
                key={m.title}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
              >
                <Link
                  to={m.to}
                  className="block glass-card rounded-2xl p-6 hover:-translate-y-1 transition-all h-full"
                >
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${m.grad} text-white flex items-center justify-center mb-4 shadow-md`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="font-display font-bold text-lg">{m.title}</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{m.desc}</p>
                </Link>
              </motion.div>
            )
          })}
        </div>
      </section>

      {/* Communication & Accessibility Tools */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold">Communication &amp; Daily Tools</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {SUPPORT_TOOLS.map((m, i) => {
            const Icon = m.icon
            return (
              <motion.div
                key={m.title}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
              >
                <Link
                  to={m.to}
                  className="block glass-card rounded-2xl p-6 hover:-translate-y-1 transition-all h-full"
                >
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${m.grad} text-white flex items-center justify-center mb-4 shadow-md`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="font-display font-bold text-lg">{m.title}</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{m.desc}</p>
                </Link>
              </motion.div>
            )
          })}
        </div>
      </section>

      {/* Private History Overview */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="glass-card rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-lg flex items-center gap-2">
              <Camera className="w-5 h-5 text-cyan-500" /> Personal Recognition History
            </h2>
            <Link to="/history" className="text-sm font-semibold text-blue-600 dark:text-cyan-400 hover:underline">
              View All
            </Link>
          </div>
          {recentSigns.length === 0 ? (
            <p className="text-sm text-slate-500">No sign detections logged yet. Try Live Sign Recognition!</p>
          ) : (
            <ul className="space-y-2">
              {recentSigns.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-100/80 dark:bg-slate-800/60"
                >
                  <div>
                    <span className="font-bold">{item.recognized_sign}</span>
                    <span className="text-xs ml-2 uppercase text-purple-600 dark:text-cyan-400">{item.mode}</span>
                  </div>
                  {item.confidence !== null && (
                    <span className="text-xs font-semibold text-slate-500">
                      Match: {Math.round(item.confidence * 100)}%
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="glass-card rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-lg flex items-center gap-2">
              <Clock className="w-5 h-5 text-blue-500" /> Recent Communications
            </h2>
            <Link to="/history" className="text-sm font-semibold text-blue-600 dark:text-cyan-400 hover:underline">
              View All
            </Link>
          </div>
          {recentHistory.length === 0 ? (
            <p className="text-sm text-slate-500">No messages recorded yet. Try speaking a message or using the Picture Board!</p>
          ) : (
            <ul className="space-y-2">
              {recentHistory.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-100/80 dark:bg-slate-800/60"
                >
                  <div>
                    <span className="text-xs uppercase font-bold text-purple-600 dark:text-cyan-400">{item.source_module}</span>
                    <p className="font-medium">{item.message_text}</p>
                  </div>
                  <button
                    onClick={() => speak(item.message_text)}
                    aria-label={`Speak ${item.message_text}`}
                    className="p-2 rounded-lg bg-blue-600 text-white hover:bg-blue-500"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
