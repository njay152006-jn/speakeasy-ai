import React, { useEffect, useState } from 'react'
import { AlertTriangle, Phone, Plus, Trash2, Volume2 } from 'lucide-react'
import api from '../services/api'
import { useVoice } from '../context/VoiceContext'

const EMERGENCY_MESSAGES = [
  'I need immediate help.',
  'Please call my family.',
  'I need medical assistance.',
  'I am feeling unwell.',
  'I cannot communicate verbally.',
]

export default function EmergencyPage() {
  const { speak } = useVoice()
  const [contacts, setContacts] = useState([])
  const [activeAlert, setActiveAlert] = useState(null)
  const [form, setForm] = useState({ name: '', relationship_label: 'Family', phone: '', email: '' })

  const loadContacts = () => {
    api.get('/emergency/contacts').then((r) => setContacts(r.data)).catch(() => {})
  }

  useEffect(() => {
    loadContacts()
  }, [])

  const triggerSOS = async (message) => {
    speak(message, { rate: 0.95, volume: 1.0 })
    try {
      const { data } = await api.post('/emergency/trigger', { message })
      setActiveAlert(data)
    } catch {
      setActiveAlert({
        message,
        notice: 'Spoken locally. No external SMS/call gateway is configured—please dial your emergency contact directly.',
      })
    }
  }

  const handleAddContact = async (e) => {
    e.preventDefault()
    await api.post('/emergency/contacts', form)
    setForm({ name: '', relationship_label: 'Family', phone: '', email: '' })
    loadContacts()
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="rounded-3xl p-6 bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-2xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 text-xs font-bold uppercase">
            <AlertTriangle className="w-4 h-4" /> Emergency Assistance
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold">One-Touch Emergency SOS</h1>
          <p className="text-white/90 text-sm max-w-xl">
            Tap any urgent message below to display it in large text and speak it aloud immediately.
          </p>
        </div>
        <button
          onClick={() => triggerSOS('I need immediate help.')}
          className="px-8 py-5 rounded-2xl bg-white text-red-600 font-display font-extrabold text-2xl shadow-xl hover:scale-105 active:scale-95 transition shrink-0"
        >
          🆘 SPEAK SOS NOW
        </button>
      </div>

      {activeAlert && (
        <div role="alert" className="glass-card rounded-3xl p-6 border-4 border-red-500 space-y-2 text-center">
          <div className="text-xs uppercase font-bold text-red-500">Active Emergency Display</div>
          <div className="font-display text-3xl sm:text-4xl font-extrabold text-red-600 dark:text-red-400">
            {activeAlert.message}
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300">{activeAlert.notice}</p>
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {EMERGENCY_MESSAGES.map((msg) => (
          <button
            key={msg}
            onClick={() => triggerSOS(msg)}
            className="glass-card rounded-2xl p-5 text-left border-2 border-red-500/30 hover:border-red-500 transition flex items-center justify-between gap-3"
          >
            <span className="font-display font-bold text-lg">{msg}</span>
            <span className="p-3 rounded-xl bg-red-600 text-white shrink-0">
              <Volume2 className="w-5 h-5" />
            </span>
          </button>
        ))}
      </div>

      {/* Emergency Contacts */}
      <div className="glass-card rounded-3xl p-6 space-y-5">
        <h2 className="font-display font-bold text-xl flex items-center gap-2">
          <Phone className="w-5 h-5 text-red-500" /> Emergency Contacts
        </h2>

        <form onSubmit={handleAddContact} className="grid sm:grid-cols-4 gap-3">
          <input
            type="text" required placeholder="Contact Name"
            value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="px-3 py-2.5 rounded-xl bg-white/80 dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
          />
          <input
            type="text" required placeholder="Relationship (e.g. Mother)"
            value={form.relationship_label} onChange={(e) => setForm({ ...form, relationship_label: e.target.value })}
            className="px-3 py-2.5 rounded-xl bg-white/80 dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
          />
          <input
            type="tel" required placeholder="Phone Number"
            value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="px-3 py-2.5 rounded-xl bg-white/80 dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
          />
          <button type="submit" className="btn-primary">
            <Plus className="w-4 h-4" /> Add Contact
          </button>
        </form>

        <div className="grid sm:grid-cols-2 gap-4">
          {contacts.map((c) => (
            <div key={c.id} className="p-4 rounded-2xl bg-slate-100/80 dark:bg-slate-800/70 flex items-center justify-between">
              <div>
                <div className="font-bold text-lg">{c.name} <span className="text-xs text-slate-500">({c.relationship_label})</span></div>
                <a href={`tel:${c.phone}`} className="text-blue-600 dark:text-cyan-400 font-semibold text-sm hover:underline">
                  {c.phone}
                </a>
              </div>
              <button
                onClick={async () => { await api.delete(`/emergency/contacts/${c.id}`); loadContacts() }}
                className="p-2 text-slate-400 hover:text-red-500"
                aria-label="Delete contact"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
