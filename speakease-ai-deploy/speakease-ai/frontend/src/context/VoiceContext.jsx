import React, { createContext, useContext, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import { useLanguage } from './LanguageContext'

const VoiceContext = createContext(null)

export function VoiceProvider({ children }) {
  const navigate = useNavigate()
  const { setLanguage } = useLanguage()

  const [voices, setVoices] = useState([])
  const [settings, setSettings] = useState({
    language: 'en-IN',
    preferred_voice_name: '',
    preferred_gender: 'any',
    rate: 1.0,
    pitch: 1.0,
    volume: 1.0,
  })
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [voiceError, setVoiceError] = useState('')
  const [lastCommand, setLastCommand] = useState('')
  const recognitionRef = useRef(null)

  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window
  const SpeechRecognitionAPI =
    typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)
  const sttSupported = Boolean(SpeechRecognitionAPI)

  useEffect(() => {
    if (!ttsSupported) return
    const loadVoices = () => {
      const available = window.speechSynthesis.getVoices()
      setVoices(available)
    }
    loadVoices()
    window.speechSynthesis.onvoiceschanged = loadVoices
  }, [ttsSupported])

  const speak = (text, overrideSettings = {}) => {
    if (!ttsSupported) {
      setVoiceError('Text-to-Speech is not supported in this browser.')
      return false
    }
    if (!text || !text.trim()) return false
    setVoiceError('')
    window.speechSynthesis.cancel()

    const merged = { ...settings, ...overrideSettings }
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = merged.language || 'en-IN'
    utterance.rate = merged.rate ?? 1.0
    utterance.pitch = merged.pitch ?? 1.0
    utterance.volume = merged.volume ?? 1.0

    let chosenVoice = voices.find((v) => v.name === merged.preferred_voice_name)
    if (!chosenVoice && merged.preferred_gender !== 'any') {
      const genderHint = merged.preferred_gender === 'female' ? /female|woman|zira|samantha|heera|kalpana/i : /male|man|david|ravi|hemant/i
      chosenVoice = voices.find((v) => v.lang.startsWith(merged.language.split('-')[0]) && genderHint.test(v.name))
    }
    if (!chosenVoice) {
      chosenVoice = voices.find((v) => v.lang === merged.language) || voices.find((v) => v.lang.startsWith(merged.language.split('-')[0]))
    }
    if (chosenVoice) utterance.voice = chosenVoice

    utterance.onstart = () => {
      setIsSpeaking(true)
      setIsPaused(false)
    }
    utterance.onend = () => {
      setIsSpeaking(false)
      setIsPaused(false)
    }
    utterance.onerror = () => {
      setIsSpeaking(false)
      setIsPaused(false)
    }

    window.speechSynthesis.speak(utterance)
    return true
  }

  const pauseSpeaking = () => {
    if (ttsSupported && window.speechSynthesis.speaking) {
      window.speechSynthesis.pause()
      setIsPaused(true)
    }
  }

  const resumeSpeaking = () => {
    if (ttsSupported && window.speechSynthesis.paused) {
      window.speechSynthesis.resume()
      setIsPaused(false)
    }
  }

  const stopSpeaking = () => {
    if (ttsSupported) {
      window.speechSynthesis.cancel()
      setIsSpeaking(false)
      setIsPaused(false)
    }
  }

  const handleVoiceCommand = (spokenText) => {
    const cmd = spokenText.toLowerCase().trim()
    if (cmd.includes('open dashboard')) {
      setLastCommand('Navigated to Dashboard')
      navigate('/dashboard')
    } else if (cmd.includes('start sign detection') || cmd.includes('open sign')) {
      setLastCommand('Opened ISL Recognition')
      navigate('/isl')
    } else if (cmd.includes('open emergency') || cmd.includes('emergency assistance')) {
      setLastCommand('Opened Emergency SOS')
      navigate('/emergency')
    } else if (cmd.includes('open communication history') || cmd.includes('open history')) {
      setLastCommand('Opened Communication History')
      navigate('/history')
    } else if (cmd.includes('speak my message')) {
      setLastCommand('Speaking current message')
      if (transcript) speak(transcript)
    } else if (cmd.includes('change language')) {
      if (cmd.includes('kannada')) { setLanguage('kn'); setLastCommand('Language changed to Kannada') }
      else if (cmd.includes('hindi')) { setLanguage('hi'); setLastCommand('Language changed to Hindi') }
      else if (cmd.includes('tamil')) { setLanguage('ta'); setLastCommand('Language changed to Tamil') }
      else if (cmd.includes('telugu')) { setLanguage('te'); setLastCommand('Language changed to Telugu') }
      else if (cmd.includes('malayalam')) { setLanguage('ml'); setLastCommand('Language changed to Malayalam') }
      else { setLanguage('en'); setLastCommand('Language changed to English') }
    }
  }

  const startListening = (langCode = settings.language, commandMode = false) => {
    if (!sttSupported) {
      setVoiceError('Speech Recognition is not supported in this browser. Try Chrome or Edge.')
      return
    }
    setVoiceError('')
    try {
      const recognition = new SpeechRecognitionAPI()
      recognition.lang = langCode
      recognition.interimResults = true
      recognition.continuous = false

      recognition.onstart = () => setIsListening(true)
      recognition.onresult = (event) => {
        const text = Array.from(event.results)
          .map((r) => r[0].transcript)
          .join('')
        setTranscript(text)
        if (event.results[0].isFinal && commandMode) {
          handleVoiceCommand(text)
        }
      }
      recognition.onerror = (event) => {
        if (event.error === 'not-allowed') {
          setVoiceError('Microphone permission denied. Please allow microphone access in your browser.')
        } else {
          setVoiceError(`Speech recognition error: ${event.error}`)
        }
        setIsListening(false)
      }
      recognition.onend = () => setIsListening(false)

      recognitionRef.current = recognition
      recognition.start()
    } catch (err) {
      setVoiceError('Could not start microphone recognition.')
      setIsListening(false)
    }
  }

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
      setIsListening(false)
    }
  }

  const saveVoiceSettings = async (nextSettings) => {
    setSettings(nextSettings)
    try {
      await api.put('/voice/settings', nextSettings)
    } catch {
      // ignore if not logged in
    }
  }

  return (
    <VoiceContext.Provider
      value={{
        ttsSupported,
        sttSupported,
        voices,
        settings,
        setSettings,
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
      }}
    >
      {children}
    </VoiceContext.Provider>
  )
}

export const useVoice = () => useContext(VoiceContext)
