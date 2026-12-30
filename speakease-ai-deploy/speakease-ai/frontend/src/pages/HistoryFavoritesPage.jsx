import React, { useEffect, useState } from 'react'
import { Camera, Clock, Star, Trash2, Volume2 } from 'lucide-react'
import api from '../services/api'
import { useVoice } from '../context/VoiceContext'

export default function HistoryFavoritesPage() {
  const { speak } = useVoice()
  const [history, setHistory] = useState([])
  const [signHistory, setSignHistory] = useState([])
  const [favorites, setFavorites] = useState([])

  const loadAll = async () => {
    const [h, s, f] = await Promise.all([
      api.get('/history?limit=40'),
      api.get('/isl/history?limit=30'),
      api.get('/favorites'),
    ])
    setHistory(h.data)
    setSignHistory(s.data)
    setFavorites(f.data)
  }

  useEffect(() => {
    loadAll().catch(() => {})
  }, [])

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <h1 className="font-display text-3xl font-bold gradient-text">History &amp; Favorite Messages</h1>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Favorite Messages */}
        <div className="glass-card rounded-3xl p-6 space-y-4">
          <h2 className="font-display font-bold text-xl flex items-center gap-2">
            <Star className="w-5 h-5 text-amber-500" /> Favorite Messages ({favorites.length})
          </h2>
          {favorites.length === 0 ? (
            <p className="text-sm text-slate-500">No favorite messages saved yet.</p>
          ) : (
            <div className="space-y-2.5">
              {favorites.map((fav) => (
                <div key={fav.id} className="p-3.5 rounded-2xl bg-slate-100/80 dark:bg-slate-800/60 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-purple-600 dark:text-cyan-400">{fav.title}</div>
                    <div className="font-medium">{fav.message_text}</div>
                  </div>
                  <div className="flex gap-1.5">
                    <button onClick={() => speak(fav.message_text)} className="p-2 rounded-lg bg-blue-600 text-white">
                      <Volume2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={async () => { await api.delete(`/favorites/${fav.id}`); loadAll() }}
                      className="p-2 rounded-lg text-slate-400 hover:text-red-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sign Recognition History */}
        <div className="glass-card rounded-3xl p-6 space-y-4">
          <h2 className="font-display font-bold text-xl flex items-center gap-2">
            <Camera className="w-5 h-5 text-cyan-500" /> Sign Recognition Log ({signHistory.length})
          </h2>
          {signHistory.length === 0 ? (
            <p className="text-sm text-slate-500">No ISL detections logged yet.</p>
          ) : (
            <div className="space-y-2.5 max-h-96 overflow-y-auto">
              {signHistory.map((s) => (
                <div key={s.id} className="p-3.5 rounded-2xl bg-slate-100/80 dark:bg-slate-800/60 flex items-center justify-between">
                  <div>
                    <span className="font-bold">{s.recognized_sign}</span>
                    <span className="text-xs ml-2 text-slate-500">({s.mode})</span>
                    {s.practice_result && (
                      <span className="text-xs ml-2 px-2 py-0.5 rounded bg-purple-500/15 text-purple-600 dark:text-cyan-300">
                        {s.practice_result}
                      </span>
                    )}
                  </div>
                  {s.confidence !== null && (
                    <span className="text-xs font-semibold text-emerald-500">{Math.round(s.confidence * 100)}%</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Communication History */}
      <div className="glass-card rounded-3xl p-6 space-y-4">
        <h2 className="font-display font-bold text-xl flex items-center gap-2">
          <Clock className="w-5 h-5 text-blue-500" /> Full Communication History ({history.length})
        </h2>
        <div className="space-y-2.5 max-h-96 overflow-y-auto">
          {history.map((h) => (
            <div key={h.id} className="p-3.5 rounded-2xl bg-slate-100/80 dark:bg-slate-800/60 flex items-center justify-between gap-3">
              <div>
                <span className="text-xs uppercase font-bold text-blue-600 dark:text-cyan-400">{h.source_module}</span>
                <p className="font-medium">{h.message_text}</p>
              </div>
              <button onClick={() => speak(h.message_text)} className="p-2 rounded-lg bg-blue-600 text-white">
                <Volume2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
