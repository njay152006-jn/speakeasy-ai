import React, { useEffect, useState } from 'react'
import { Mic, MicOff, Pause, Play, Save, Square, Volume2 } from 'lucide-react'
import { useVoice } from '../context/VoiceContext'
import { LANGUAGES } from '../context/LanguageContext'
import api from '../services/api'

export default function VoiceAssistantPage() {
  const {
    ttsSupported,
    sttSupported,
    voices,
    settings,
    saveVoiceSettings,
    speak,
    pauseSpeaking,
    resumeSpeaking,
    stopSpeaking,
    isSpeaking,
    isPaused,
    isListening,
    startListening,
    stopListening,
    transcript,
    setTranscript,
    voiceError,
    lastCommand,
  } = useVoice()

  const [ttsText, setTtsText] = useState('Hello! I am using SpeakEase AI to communicate with you.')
  const [commandMode, setCommandMode] = useState(false)
  const [savedNotice, setSavedNotice] = useState('')

  useEffect(() => {
    api.get('/voice/settings').then((r) => saveVoiceSettings(r.data)).catch(() => {})
  }, [])

  const handleSpeak = async () => {
    const ok = speak(ttsText)
    if (ok) {
      try {
        await api.post('/history', {
          source_module: 'voice_tts',
          message_text: ttsText,
          language: settings.language.split('-')[0],
        })
      } catch {}
    }
  }

  const handleSaveSettings = async () => {
    await saveVoiceSettings(settings)
    setSavedNotice('Voice settings saved!')
    setTimeout(() => setSavedNotice(''), 2500)
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold gradient-text">Advanced Voice Assistant</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          Browser Web Speech API Text-to-Speech, Speech-to-Text, and hands-free Voice Commands.
        </p>
      </div>

      {voiceError && (
        <div role="alert" className="p-3.5 rounded-xl bg-red-500/15 border border-red-500/40 text-red-600 dark:text-red-300 text-sm">
          {voiceError}
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Text-to-Speech */}
        <div className="glass-card rounded-3xl p-6 space-y-4">
          <h2 className="font-display font-bold text-xl flex items-center gap-2">
            <Volume2 className="w-5 h-5 text-blue-500" /> Text-to-Speech (TTS)
          </h2>
          {!ttsSupported && (
            <p className="text-sm text-amber-500">SpeechSynthesis is not supported in this browser.</p>
          )}
          <textarea
            rows={4}
            value={ttsText}
            onChange={(e) => setTtsText(e.target.value)}
            placeholder="Type any message to speak aloud..."
            className="w-full px-4 py-3 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700"
          />
          <div className="flex flex-wrap gap-2">
            <button onClick={handleSpeak} className="btn-primary">
              <Play className="w-4 h-4" /> Speak
            </button>
            {isSpeaking && !isPaused && (
              <button onClick={pauseSpeaking} className="px-4 py-2.5 rounded-xl bg-amber-500 text-white font-semibold flex items-center gap-1.5">
                <Pause className="w-4 h-4" /> Pause
              </button>
            )}
            {isPaused && (
              <button onClick={resumeSpeaking} className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold flex items-center gap-1.5">
                <Play className="w-4 h-4" /> Resume
              </button>
            )}
            {isSpeaking && (
              <button onClick={stopSpeaking} className="px-4 py-2.5 rounded-xl bg-red-600 text-white font-semibold flex items-center gap-1.5">
                <Square className="w-4 h-4" /> Stop
              </button>
            )}
          </div>
        </div>

        {/* Speech-to-Text & Voice Commands */}
        <div className="glass-card rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-xl flex items-center gap-2">
              <Mic className="w-5 h-5 text-pink-500" /> Speech-to-Text (STT)
            </h2>
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={commandMode}
                onChange={(e) => setCommandMode(e.target.checked)}
                className="rounded"
              />
              Voice Command Mode
            </label>
          </div>
          {!sttSupported && (
            <p className="text-sm text-amber-500">SpeechRecognition is not supported in this browser (try Chrome or Edge).</p>
          )}
          <textarea
            rows={4}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Recognized speech will appear here (editable)..."
            className="w-full px-4 py-3 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700"
          />
          <div className="flex flex-wrap gap-2">
            {!isListening ? (
              <button onClick={() => startListening(settings.language, commandMode)} className="btn-primary">
                <Mic className="w-4 h-4" /> Start Microphone
              </button>
            ) : (
              <button onClick={stopListening} className="px-5 py-3 rounded-xl bg-red-600 text-white font-semibold flex items-center gap-2 animate-pulse">
                <MicOff className="w-4 h-4" /> Stop Listening
              </button>
            )}
            <button
              onClick={() => speak(transcript)}
              disabled={!transcript.trim()}
              className="px-4 py-2.5 rounded-xl glass-card font-semibold disabled:opacity-50"
            >
              Read Recognized Text
            </button>
          </div>
          {lastCommand && (
            <div className="p-2.5 rounded-xl bg-cyan-500/15 text-sm font-medium">
              Executed Command: {lastCommand}
            </div>
          )}
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Supported Voice Commands: <em>"Open dashboard"</em>, <em>"Start sign detection"</em>, <em>"Open emergency assistance"</em>, <em>"Speak my message"</em>, <em>"Change language to Hindi"</em>, <em>"Open communication history"</em>.
          </div>
        </div>
      </div>

      {/* Voice Settings */}
      <div className="glass-card rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-xl">Voice Settings</h2>
          {savedNotice && <span className="text-sm font-semibold text-emerald-500">{savedNotice}</span>}
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Speech Language</label>
            <select
              value={settings.language}
              onChange={(e) => saveVoiceSettings({ ...settings, language: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl bg-white/80 dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
            >
              {LANGUAGES.map((l) => (
                <option key={l.speechCode} value={l.speechCode}>{l.name} ({l.native})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Available System Voice</label>
            <select
              value={settings.preferred_voice_name}
              onChange={(e) => saveVoiceSettings({ ...settings, preferred_voice_name: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl bg-white/80 dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
            >
              <option value="">Auto (Best Match)</option>
              {voices.map((v) => (
                <option key={v.name} value={v.name}>{v.name} ({v.lang})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Voice Gender Preference</label>
            <select
              value={settings.preferred_gender}
              onChange={(e) => saveVoiceSettings({ ...settings, preferred_gender: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl bg-white/80 dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
            >
              <option value="any">Any Available</option>
              <option value="female">Female (where supported)</option>
              <option value="male">Male (where supported)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Speed: {settings.rate}x</label>
            <input
              type="range" min="0.5" max="2.0" step="0.1"
              value={settings.rate}
              onChange={(e) => saveVoiceSettings({ ...settings, rate: parseFloat(e.target.value) })}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Pitch: {settings.pitch}</label>
            <input
              type="range" min="0.5" max="2.0" step="0.1"
              value={settings.pitch}
              onChange={(e) => saveVoiceSettings({ ...settings, pitch: parseFloat(e.target.value) })}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Volume: {Math.round(settings.volume * 100)}%</label>
            <input
              type="range" min="0" max="1" step="0.1"
              value={settings.volume}
              onChange={(e) => saveVoiceSettings({ ...settings, volume: parseFloat(e.target.value) })}
              className="w-full"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <button onClick={() => speak('Testing SpeakEase AI voice settings. Clear and natural speech.')} className="btn-primary">
            Test Voice
          </button>
          <button onClick={handleSaveSettings} className="px-5 py-3 rounded-xl glass-card font-semibold flex items-center gap-2">
            <Save className="w-4 h-4" /> Save Settings
          </button>
        </div>
      </div>
    </div>
  )
}
