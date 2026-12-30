import React, { useEffect, useState } from 'react'
import { Plus, Star, Trash2, Upload, Volume2 } from 'lucide-react'
import api, { assetUrl } from '../services/api'
import { useVoice } from '../context/VoiceContext'
import { useLanguage } from '../context/LanguageContext'

export default function PictureBoardPage() {
  const { speak } = useVoice()
  const { language } = useLanguage()
  const [categories, setCategories] = useState([])
  const [cards, setCards] = useState([])
  const [customCards, setCustomCards] = useState([])
  const [selectedSlug, setSelectedSlug] = useState('')
  const [selectedTokens, setSelectedTokens] = useState([])
  const [generatedSentence, setGeneratedSentence] = useState('')
  const [showCustomForm, setShowCustomForm] = useState(false)
  const [customForm, setCustomForm] = useState({ label: '', spoken_text: '', emoji: '⭐', image_url: '' })

  const loadData = async () => {
    const [catsRes, cardsRes, custRes] = await Promise.all([
      api.get('/categories'),
      api.get('/cards'),
      api.get('/custom-cards'),
    ])
    setCategories(catsRes.data)
    setCards(cardsRes.data)
    setCustomCards(custRes.data)
  }

  useEffect(() => {
    loadData().catch(() => {})
  }, [])

  const handleSelectCard = async (card) => {
    const nextTokens = [...selectedTokens, card.word_token || card.label]
    setSelectedTokens(nextTokens)
    try {
      const { data } = await api.post('/cards/build-sentence', nextTokens)
      setGeneratedSentence(data.sentence)
    } catch {
      setGeneratedSentence(nextTokens.join(' '))
    }
  }

  const handleSpeakSentence = async () => {
    if (!generatedSentence.trim()) return
    speak(generatedSentence)
    try {
      await api.post('/history', {
        source_module: 'picture_board',
        message_text: generatedSentence,
        language,
      })
    } catch {}
  }

  const handleSaveFavorite = async () => {
    if (!generatedSentence.trim()) return
    await api.post('/favorites', {
      title: selectedTokens.slice(0, 3).join(' + ') || 'Saved Phrase',
      message_text: generatedSentence,
      category: 'Picture Board',
      language,
    })
    alert('Saved to Favorite Messages!')
  }

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const fd = new FormData()
    fd.append('file', file)
    const { data } = await api.post('/upload-image', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    setCustomForm((f) => ({ ...f, image_url: data.image_url }))
  }

  const handleCreateCustom = async (e) => {
    e.preventDefault()
    await api.post('/custom-cards', customForm)
    setCustomForm({ label: '', spoken_text: '', emoji: '⭐', image_url: '' })
    setShowCustomForm(false)
    loadData()
  }

  const filteredCards = selectedSlug ? cards.filter((c) => c.category_slug === selectedSlug) : cards

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold gradient-text">Picture Communication Board</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Tap multiple cards (e.g. Water + Please + Give) to build and speak complete sentences.
          </p>
        </div>
        <button onClick={() => setShowCustomForm(!showCustomForm)} className="btn-primary">
          <Plus className="w-4 h-4" /> Create Custom Card
        </button>
      </div>

      {/* Sentence Builder Bar */}
      <div className="glass-card rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap gap-2 min-h-[32px]">
          {selectedTokens.length === 0 ? (
            <span className="text-sm text-slate-500">Tap cards below to combine words...</span>
          ) : (
            selectedTokens.map((tok, i) => (
              <span key={i} className="px-3 py-1 rounded-full bg-purple-600 text-white text-sm font-semibold">
                {tok}
              </span>
            ))
          )}
        </div>
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <input
            type="text"
            value={generatedSentence}
            onChange={(e) => setGeneratedSentence(e.target.value)}
            placeholder="Generated sentence will appear here..."
            className="flex-1 px-4 py-3 rounded-xl bg-white/80 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-medium text-lg"
          />
          <div className="flex gap-2">
            <button onClick={handleSpeakSentence} className="btn-primary">
              <Volume2 className="w-5 h-5" /> Speak
            </button>
            <button onClick={handleSaveFavorite} className="px-4 py-3 rounded-xl glass-card font-semibold flex items-center gap-1.5">
              <Star className="w-4 h-4 text-amber-500" /> Favorite
            </button>
            <button
              onClick={() => { setSelectedTokens([]); setGeneratedSentence('') }}
              className="px-4 py-3 rounded-xl bg-slate-200 dark:bg-slate-800 font-semibold"
            >
              Clear
            </button>
          </div>
        </div>
      </div>

      {/* Custom Card Creator */}
      {showCustomForm && (
        <form onSubmit={handleCreateCustom} className="glass-card rounded-2xl p-5 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <input
            type="text" required placeholder="Card Label (e.g. Library)"
            value={customForm.label}
            onChange={(e) => setCustomForm({ ...customForm, label: e.target.value })}
            className="px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
          />
          <input
            type="text" required placeholder="Spoken Text (e.g. I am going to the library.)"
            value={customForm.spoken_text}
            onChange={(e) => setCustomForm({ ...customForm, spoken_text: e.target.value })}
            className="px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
          />
          <label className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 cursor-pointer text-sm">
            <Upload className="w-4 h-4" />
            <span>{customForm.image_url ? 'Image Uploaded' : 'Upload Picture'}</span>
            <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
          </label>
          <button type="submit" className="btn-primary">Save Custom Card</button>
        </form>
      )}

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setSelectedSlug('')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
            selectedSlug === '' ? 'bg-blue-600 text-white' : 'glass-card'
          }`}
        >
          All Categories
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setSelectedSlug(cat.slug)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
              selectedSlug === cat.slug ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow' : 'glass-card'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {filteredCards.map((card) => {
          const translatedLabel = card.translations?.[language]
          return (
            <button
              key={card.id}
              onClick={() => handleSelectCard(card)}
              className="glass-card rounded-2xl p-4 text-center hover:-translate-y-1 hover:ring-2 hover:ring-purple-500 transition flex flex-col items-center gap-2"
            >
              <span className="text-4xl">{card.emoji_or_icon}</span>
              <span className="font-bold text-base">{card.label}</span>
              {translatedLabel && <span className="text-xs text-cyan-600 dark:text-cyan-400">{translatedLabel}</span>}
            </button>
          )
        })}

        {customCards.map((c) => (
          <div
            key={`custom-${c.id}`}
            className="glass-card rounded-2xl p-4 text-center relative flex flex-col items-center gap-2 border-2 border-purple-500/40"
          >
            <button
              onClick={async () => { await api.delete(`/custom-cards/${c.id}`); loadData() }}
              aria-label="Delete custom card"
              className="absolute top-2 right-2 text-slate-400 hover:text-red-500"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button onClick={() => { setGeneratedSentence(c.spoken_text); speak(c.spoken_text) }} className="flex flex-col items-center gap-1.5 w-full">
              {c.image_url ? (
                <img src={assetUrl(c.image_url)} alt={c.label} className="w-12 h-12 rounded-xl object-cover" />
              ) : (
                <span className="text-4xl">{c.emoji}</span>
              )}
              <span className="font-bold text-base">{c.label}</span>
              <span className="text-xs text-slate-500">Custom Card</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
