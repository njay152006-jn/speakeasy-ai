import React, { useState } from 'react'
import { Volume2 } from 'lucide-react'
import api from '../services/api'
import { useVoice } from '../context/VoiceContext'

const EMOTIONS = [
  { id: 'happy', label: 'Happy', emoji: '😊', color: 'from-amber-400 to-orange-500', msg: 'I am feeling very happy and grateful right now!' },
  { id: 'sad', label: 'Sad', emoji: '😢', color: 'from-blue-500 to-indigo-600', msg: 'I am feeling a bit sad today. Could you please spend some time with me?' },
  { id: 'angry', label: 'Angry', emoji: '😠', color: 'from-red-500 to-rose-600', msg: 'I am feeling frustrated and upset. Please give me a moment to calm down.' },
  { id: 'excited', label: 'Excited', emoji: '🤩', color: 'from-pink-500 to-purple-600', msg: 'I am really excited about this!' },
  { id: 'tired', label: 'Tired', emoji: '😴', color: 'from-slate-500 to-slate-700', msg: 'I am feeling very tired and need some rest.' },
  { id: 'scared', label: 'Scared', emoji: '😨', color: 'from-violet-600 to-purple-800', msg: 'I feel scared and uncomfortable. Please stay close and help me.' },
  { id: 'confused', label: 'Confused', emoji: '😕', color: 'from-cyan-500 to-teal-600', msg: 'I am confused and did not understand that. Could you explain it simply?' },
  { id: 'worried', label: 'Worried', emoji: '😟', color: 'from-amber-600 to-red-600', msg: 'I am feeling worried. Can we talk about this calmly?' },
  { id: 'sick', label: 'Sick', emoji: '🤒', color: 'from-emerald-600 to-teal-700', msg: 'I am not feeling well and may need medical attention or rest.' },
]

export default function EmotionsPage() {
  const { speak } = useVoice()
  const [selected, setSelected] = useState(null)

  const handleSelect = async (em) => {
    setSelected(em)
    speak(em.msg)
    try {
      await api.post('/history', {
        source_module: 'emotion',
        message_text: em.msg,
        language: 'en',
      })
    } catch {}
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold gradient-text">Emotion Communication</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          Tap any emotion card to express how you feel and speak the message aloud immediately.
        </p>
      </div>

      {selected && (
        <div className="glass-card rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4 border-2 border-purple-500/40">
          <div className="flex items-center gap-3">
            <span className="text-4xl">{selected.emoji}</span>
            <div>
              <div className="text-xs uppercase font-bold text-purple-600 dark:text-cyan-400">{selected.label}</div>
              <p className="font-display font-bold text-lg">{selected.msg}</p>
            </div>
          </div>
          <button onClick={() => speak(selected.msg)} className="btn-primary shrink-0">
            <Volume2 className="w-5 h-5" /> Speak Again
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-5">
        {EMOTIONS.map((em) => (
          <button
            key={em.id}
            onClick={() => handleSelect(em)}
            className={`rounded-3xl p-6 text-white bg-gradient-to-br ${em.color} shadow-xl hover:scale-[1.03] active:scale-95 transition-transform text-left space-y-2`}
          >
            <span className="text-5xl block">{em.emoji}</span>
            <h2 className="font-display font-bold text-2xl">{em.label}</h2>
            <p className="text-xs text-white/90 line-clamp-2">{em.msg}</p>
          </button>
        ))}
      </div>
    </div>
  )
}
