import React, { useState } from 'react'
import { Brain, Info, Sparkles, Volume2 } from 'lucide-react'
import api from '../services/api'
import { useVoice } from '../context/VoiceContext'
import { useLanguage } from '../context/LanguageContext'

export default function AIAssistantPage() {
  const { speak } = useVoice()
  const { language } = useLanguage()
  const [task, setTask] = useState('keywords_to_sentence')
  const [input, setInput] = useState('Hungry + Food')
  const [response, setResponse] = useState(null)
  const [loading, setLoading] = useState(false)

  const handleRun = async (e) => {
    e.preventDefault()
    if (!input.trim()) return
    setLoading(true)
    try {
      const { data } = await api.post('/ai/assist', {
        task,
        keywords: task === 'keywords_to_sentence' ? input : '',
        text: task !== 'keywords_to_sentence' ? input : '',
        context: input,
        language,
      })
      setResponse(data)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold gradient-text">AI Communication Assistant</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          Convert keywords into complete sentences, fix grammar, simplify text, or get smart context-aware replies.
        </p>
      </div>

      <div className="glass-card rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'keywords_to_sentence', label: 'Keywords → Sentence' },
            { id: 'grammar', label: 'Grammar Correction' },
            { id: 'simplify', label: 'Simplify Text' },
            { id: 'suggestions', label: 'Smart Reply Suggestions' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTask(t.id)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
                task === t.id ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow' : 'bg-slate-100 dark:bg-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleRun} className="space-y-3">
          <textarea
            rows={3}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              task === 'keywords_to_sentence'
                ? 'Enter keywords (e.g. Hungry + Food, or Water + Please + Give)'
                : 'Enter a sentence or context...'
            }
            className="w-full px-4 py-3 rounded-xl bg-white/80 dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
          />
          <button type="submit" disabled={loading} className="btn-primary">
            <Brain className="w-5 h-5" />
            {loading ? 'Generating...' : 'Generate Sentence'}
          </button>
        </form>
      </div>

      {response && (
        <div className="glass-card rounded-3xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-cyan-300">
              <Info className="w-3.5 h-3.5" />
              Engine: {response.provider} ({response.mode})
            </span>
            <button onClick={() => speak(response.result)} className="btn-primary !py-2 text-sm">
              <Volume2 className="w-4 h-4" /> Speak Result
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/80 text-xl font-display font-bold">
            {response.result}
          </div>

          {response.suggestions?.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-purple-500" /> Quick Follow-Up Suggestions
              </h3>
              <div className="flex flex-wrap gap-2">
                {response.suggestions.map((s, idx) => (
                  <button
                    key={idx}
                    onClick={() => speak(s)}
                    className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm hover:border-purple-500 transition flex items-center gap-1.5"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-blue-500" /> {s}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
