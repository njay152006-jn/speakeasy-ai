import React, { useState } from 'react'
import { BookOpen, ExternalLink, Play, RotateCcw } from 'lucide-react'
import api from '../services/api'
import SignAvatar3D from '../components/ThreeD/SignAvatar3D'

export default function TextToSignPage() {
  const [sentence, setSentence] = useState('Hello thank you water')
  const [result, setResult] = useState(null)
  const [activeIdx, setActiveIdx] = useState(0)
  const [loading, setLoading] = useState(false)

  const handleConvert = async (e) => {
    e?.preventDefault()
    if (!sentence.trim()) return
    setLoading(true)
    try {
      const { data } = await api.post('/isl/text-to-sign', { sentence })
      setResult(data)
      setActiveIdx(0)
    } finally {
      setLoading(false)
    }
  }

  const replayAll = () => {
    if (!result?.steps?.length) return
    let idx = 0
    setActiveIdx(0)
    const timer = setInterval(() => {
      idx += 1
      if (idx >= result.steps.length) {
        clearInterval(timer)
      } else {
        setActiveIdx(idx)
      }
    }, 1800)
  }

  const activeStep = result?.steps?.[activeIdx]
  const activeShape =
    activeStep?.hand_shape_code || activeStep?.letters?.[0]?.hand_shape_code || 'open'

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold gradient-text">Text-to-ISL Learning Studio</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          Convert typed sentences into supported Indian Sign Language (ISL) demonstrations and alphabet fingerspelling fallbacks.
        </p>
      </div>

      <form onSubmit={handleConvert} className="glass-card rounded-2xl p-4 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={sentence}
          onChange={(e) => setSentence(e.target.value)}
          placeholder="Enter a sentence (e.g. Hello please give water)"
          className="flex-1 px-4 py-3 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700"
        />
        <button type="submit" disabled={loading} className="btn-primary px-6 py-3">
          <BookOpen className="w-5 h-5" />
          {loading ? 'Converting...' : 'Convert to ISL'}
        </button>
      </form>

      {result && (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="glass-card rounded-3xl p-5 space-y-4">
            <SignAvatar3D
              handShapeCode={activeShape}
              label={activeStep?.display_label || 'ISL Pose'}
            />
            <button onClick={replayAll} className="btn-primary w-full py-2.5 text-sm">
              <RotateCcw className="w-4 h-4" /> Replay Step-by-Step Sequence
            </button>
            <p className="text-xs text-slate-500 dark:text-slate-400">{result.note}</p>
          </div>

          <div className="lg:col-span-2 glass-card rounded-3xl p-5 space-y-4">
            <h2 className="font-display font-bold text-lg">Step-by-Step ISL Breakdown</h2>
            <div className="space-y-3">
              {result.steps.map((step, i) => (
                <div
                  key={i}
                  onClick={() => setActiveIdx(i)}
                  className={`p-4 rounded-2xl border cursor-pointer transition ${
                    i === activeIdx
                      ? 'border-purple-500 bg-purple-500/10'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center">
                        {i + 1}
                      </span>
                      <span className="font-bold">{step.display_label}</span>
                    </div>
                    <span className="text-xs px-2.5 py-1 rounded-full bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 font-semibold">
                      {step.match_type === 'isl_word' ? step.handedness : 'Fingerspelling Fallback'}
                    </span>
                  </div>

                  {step.match_type === 'isl_word' ? (
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">{step.instructions}</p>
                  ) : (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {step.letters.map((lt, li) => (
                        <span key={li} className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-semibold">
                          {lt.letter} ({lt.handedness})
                        </span>
                      ))}
                    </div>
                  )}

                  <a
                    href={step.source_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-blue-600 dark:text-cyan-400 underline mt-2"
                  >
                    Verified Resource: {step.source_name} <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
