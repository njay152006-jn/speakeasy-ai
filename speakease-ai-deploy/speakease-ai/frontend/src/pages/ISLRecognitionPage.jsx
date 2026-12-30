import React, { useCallback, useEffect, useRef, useState } from 'react'
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision'
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  Flag,
  Info,
  Pause,
  Play,
  RotateCcw,
  Square,
  Trash2,
  Undo2,
  Volume2,
  X,
  XCircle,
} from 'lucide-react'
import api from '../services/api'
import { useVoice } from '../context/VoiceContext'
import SignAvatar3D from '../components/ThreeD/SignAvatar3D'

const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20], [0, 17],
]

const STABILITY_REQUIRED_COUNT = 2
const RELEASE_REQUIRED_COUNT = 2
const SIGN_COOLDOWN_MS = 1200
const API_POLL_INTERVAL_MS = 650

const INVALID_SIGNS = new Set(['—', 'Not Recognized', 'No hand detected', ''])

export default function ISLRecognitionPage() {
  const { speak, pauseSpeaking, resumeSpeaking, stopSpeaking, isSpeaking, isPaused } = useVoice()
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const landmarkerRef = useRef(null)
  const rafRef = useRef(null)
  const lastApiCallRef = useRef(0)
  const isRequestInFlightRef = useRef(false)
  const cameraActiveRef = useRef(false)
  const feedbackTimerRef = useRef(null)

  // Refs for latest UI state inside requestAnimationFrame loop
  const tabRef = useRef('live')
  const practiceTargetRef = useRef('Good')
  const sequenceFinishedRef = useRef(false)

  // Sequence-capture reliability refs
  const candidateSignRef = useRef(null)
  const candidateCountRef = useRef(0)
  const lastAddedSignRef = useRef(null)
  const releaseCountRef = useRef(0)
  const lastAddedAtRef = useRef(0)
  const nextItemIdRef = useRef(1)

  const [tab, setTab] = useState('live') // live, alphabet, practice
  const [cameraActive, setCameraActive] = useState(false)
  const [modelLoading, setModelLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [recognizedSign, setRecognizedSign] = useState('—')
  const [confidence, setConfidence] = useState(null)
  const [signSequence, setSignSequence] = useState([])
  const [sentence, setSentence] = useState('')
  const [sequenceFinished, setSequenceFinished] = useState(false)
  const [stabilityStatus, setStabilityStatus] = useState({ sign: '', count: 0, awaitingRelease: false })
  const [collectionFeedback, setCollectionFeedback] = useState(null)
  const [vocabulary, setVocabulary] = useState([])
  const [resources, setResources] = useState([])
  const [practiceTarget, setPracticeTarget] = useState('Good')
  const [practiceFeedback, setPracticeFeedback] = useState('')

  const showFeedback = useCallback((type, text) => {
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current)
    setCollectionFeedback({ type, text })
    feedbackTimerRef.current = setTimeout(() => {
      setCollectionFeedback(null)
    }, 2400)
  }, [])

  const resetCaptureState = useCallback(() => {
    candidateSignRef.current = null
    candidateCountRef.current = 0
    lastAddedSignRef.current = null
    releaseCountRef.current = 0
    lastAddedAtRef.current = 0
    setStabilityStatus({ sign: '', count: 0, awaitingRelease: false })
  }, [])

  const syncSentenceFromSequence = useCallback((nextSeq) => {
    setSentence(nextSeq.map((item) => item.sign).join(' '))
  }, [])

  const appendSignToSequence = useCallback(
    (signLabel, isAuto = false) => {
      const entry = { id: nextItemIdRef.current++, sign: signLabel }
      setSignSequence((prev) => {
        const next = [...prev, entry]
        syncSentenceFromSequence(next)
        return next
      })
      showFeedback('added', isAuto ? `Added "${signLabel}" automatically` : `Added "${signLabel}" to sequence`)
    },
    [showFeedback, syncSentenceFromSequence]
  )

  useEffect(() => {
    tabRef.current = tab
    if (tab !== 'live') {
      resetCaptureState()
    }
  }, [tab, resetCaptureState])

  useEffect(() => {
    practiceTargetRef.current = practiceTarget
  }, [practiceTarget])

  useEffect(() => {
    sequenceFinishedRef.current = sequenceFinished
  }, [sequenceFinished])

  useEffect(() => {
    api.get('/isl/vocabulary').then((r) => setVocabulary(r.data.supported_signs || [])).catch(() => {})
    api.get('/isl/resources').then((r) => setResources(r.data || [])).catch(() => {})
    return () => {
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current)
      stopCamera()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const initHandLandmarker = async () => {
    if (landmarkerRef.current) return landmarkerRef.current
    setModelLoading(true)
    try {
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
      )
      landmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numHands: 2,
      })
      return landmarkerRef.current
    } finally {
      setModelLoading(false)
    }
  }

  const handleNoHandDetected = () => {
    setRecognizedSign('No hand detected')
    setConfidence(null)

    if (tabRef.current === 'live') {
      candidateSignRef.current = null
      candidateCountRef.current = 0
      releaseCountRef.current += 1
      if (releaseCountRef.current >= RELEASE_REQUIRED_COUNT) {
        lastAddedSignRef.current = null
        setStabilityStatus({ sign: '', count: 0, awaitingRelease: false })
      } else if (lastAddedSignRef.current) {
        setStabilityStatus({ sign: lastAddedSignRef.current, count: 0, awaitingRelease: true })
      }
    }
  }

  const processLiveSequenceRecognition = (data, now) => {
    if (tabRef.current !== 'live' || sequenceFinishedRef.current) return

    const isValidSupported = Boolean(data?.supported) && !INVALID_SIGNS.has(data?.sign)
    if (!isValidSupported) {
      // Treat unsupported/uncertain predictions as neutral/release frames
      candidateSignRef.current = null
      candidateCountRef.current = 0
      releaseCountRef.current += 1
      if (releaseCountRef.current >= RELEASE_REQUIRED_COUNT) {
        lastAddedSignRef.current = null
        setStabilityStatus({ sign: '', count: 0, awaitingRelease: false })
      }
      return
    }

    const detectedSign = data.sign
    releaseCountRef.current = 0

    // Duplicate prevention: do not re-add the same sign while the user is still holding it
    if (lastAddedSignRef.current === detectedSign) {
      candidateSignRef.current = null
      candidateCountRef.current = 0
      setStabilityStatus({ sign: detectedSign, count: 0, awaitingRelease: true })
      return
    }

    // Track stability across consecutive recognition ticks
    if (candidateSignRef.current === detectedSign) {
      candidateCountRef.current += 1
    } else {
      candidateSignRef.current = detectedSign
      candidateCountRef.current = 1
    }

    const currentCount = candidateCountRef.current
    setStabilityStatus({ sign: detectedSign, count: currentCount, awaitingRelease: false })

    // Cooldown prevents accidental rapid triggers when transitioning between gestures
    const cooldownElapsed = now - lastAddedAtRef.current >= SIGN_COOLDOWN_MS
    if (currentCount >= STABILITY_REQUIRED_COUNT && cooldownElapsed) {
      appendSignToSequence(detectedSign, true)
      lastAddedSignRef.current = detectedSign
      lastAddedAtRef.current = now
      candidateSignRef.current = null
      candidateCountRef.current = 0
      setStabilityStatus({ sign: detectedSign, count: 0, awaitingRelease: true })
    }
  }

  const drawLandmarks = (hands) => {
    const canvas = canvasRef.current
    const video = videoRef.current
    if (!canvas || !video) return
    canvas.width = video.videoWidth || 640
    canvas.height = video.videoHeight || 480
    const ctx = canvas.getContext('2d')
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    hands.forEach((landmarks) => {
      ctx.strokeStyle = '#22d3ee'
      ctx.lineWidth = 3
      HAND_CONNECTIONS.forEach(([a, b]) => {
        ctx.beginPath()
        ctx.moveTo(landmarks[a].x * canvas.width, landmarks[a].y * canvas.height)
        ctx.lineTo(landmarks[b].x * canvas.width, landmarks[b].y * canvas.height)
        ctx.stroke()
      })
      ctx.fillStyle = '#ec4899'
      landmarks.forEach((lm) => {
        ctx.beginPath()
        ctx.arc(lm.x * canvas.width, lm.y * canvas.height, 4.5, 0, Math.PI * 2)
        ctx.fill()
      })
    })
  }

  const detectLoop = async () => {
    if (!cameraActiveRef.current) return

    const video = videoRef.current
    const landmarker = landmarkerRef.current
    if (!video || !landmarker || video.readyState < 2) {
      rafRef.current = requestAnimationFrame(detectLoop)
      return
    }

    const results = landmarker.detectForVideo(video, performance.now())
    const hands = results?.landmarks || []
    drawLandmarks(hands)

    const now = Date.now()
    if (hands.length > 0 && !isRequestInFlightRef.current && now - lastApiCallRef.current > API_POLL_INTERVAL_MS) {
      lastApiCallRef.current = now
      isRequestInFlightRef.current = true
      const currentMode = tabRef.current === 'practice' ? 'practice' : 'live'
      const currentTarget = tabRef.current === 'practice' ? practiceTargetRef.current : null

      try {
        const { data } = await api.post('/isl/recognize', {
          hands,
          mode: currentMode,
          target_sign: currentTarget,
        })
        if (cameraActiveRef.current) {
          setRecognizedSign(data.sign)
          setConfidence(data.confidence)
          if (currentMode === 'practice') {
            setPracticeFeedback(data.practice_result)
          } else {
            processLiveSequenceRecognition(data, Date.now())
          }
        }
      } catch {
        // Keep loop running on transient network error
      } finally {
        isRequestInFlightRef.current = false
      }
    } else if (hands.length === 0) {
      handleNoHandDetected()
    }

    if (cameraActiveRef.current) {
      rafRef.current = requestAnimationFrame(detectLoop)
    }
  }

  const startCamera = async () => {
    setErrorMsg('')
    resetCaptureState()
    lastApiCallRef.current = 0
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMsg('Webcam API is unavailable. Please use localhost or HTTPS in a modern browser.')
      return
    }
    try {
      await initHandLandmarker()
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } })
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      cameraActiveRef.current = true
      setCameraActive(true)
      detectLoop()
    } catch (err) {
      cameraActiveRef.current = false
      setCameraActive(false)
      setErrorMsg(
        err.name === 'NotAllowedError'
          ? 'Camera permission denied. Please allow webcam access in your browser settings.'
          : 'Could not initialize webcam or MediaPipe Hands model.'
      )
    }
  }

  const stopCamera = () => {
    cameraActiveRef.current = false
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (videoRef.current?.srcObject) {
      videoRef.current.srcObject.getTracks().forEach((t) => t.stop())
      videoRef.current.srcObject = null
    }
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d')
      ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height)
    }
    isRequestInFlightRef.current = false
    resetCaptureState()
    setCameraActive(false)
    setRecognizedSign('—')
    setConfidence(null)
  }

  const addRecognizedToSentence = () => {
    if (INVALID_SIGNS.has(recognizedSign)) return
    appendSignToSequence(recognizedSign, false)
  }

  const handleRemoveSign = (id, label) => {
    setSignSequence((prev) => {
      const next = prev.filter((item) => item.id !== id)
      syncSentenceFromSequence(next)
      return next
    })
    showFeedback('removed', `Removed "${label}"`)
  }

  const handleUndoLast = () => {
    if (signSequence.length === 0) return
    const removed = signSequence[signSequence.length - 1]
    setSignSequence((prev) => {
      const next = prev.slice(0, -1)
      syncSentenceFromSequence(next)
      return next
    })
    lastAddedSignRef.current = null
    showFeedback('removed', `Undid "${removed.sign}"`)
  }

  const handleClearSequence = () => {
    setSignSequence([])
    setSentence('')
    setSequenceFinished(false)
    resetCaptureState()
    showFeedback('cleared', 'Sign sequence cleared')
  }

  const handleToggleFinishSequence = () => {
    if (!sequenceFinished) {
      setSequenceFinished(true)
      resetCaptureState()
      showFeedback('finished', 'Sequence finished — auto-collection paused')
    } else {
      setSequenceFinished(false)
      resetCaptureState()
      showFeedback('added', 'Auto-collection resumed')
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold gradient-text">Indian Sign Language (ISL) Studio</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Real-time MediaPipe 21-point hand landmark tracking for 16 supported static ISL signs &amp; letters.
          </p>
        </div>

        <div className="flex gap-2 bg-slate-200/70 dark:bg-slate-800 p-1 rounded-xl">
          {[
            { id: 'live', label: 'Live Detection' },
            { id: 'alphabet', label: 'ISL Alphabet & Learning' },
            { id: 'practice', label: 'Practice Mode' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                tab === t.id ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow' : ''
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Scope Transparency Banner */}
      <div className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/30 flex items-start gap-3 text-sm">
        <Info className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
        <div>
          <strong>Model Scope:</strong> MediaPipe Hands tracks 21 3D landmarks per hand, and our geometric rule-based
          classifier recognizes <strong>{vocabulary.length} explicitly supported static ISL signs/letters</strong>.
          Full continuous ISL sentence translation requires a temporal sequence model trained on datasets like{' '}
          <a href="https://zenodo.org/records/4010759" target="_blank" rel="noreferrer" className="underline text-blue-600 dark:text-cyan-400">
            AI4Bharat INCLUDE
          </a>.
        </div>
      </div>

      {tab === 'alphabet' ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {resources.map((res) => (
            <div key={res.id} className="glass-card rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-display text-xl font-bold">{res.word_or_letter}</span>
                <span className="text-xs px-2.5 py-1 rounded-full bg-purple-500/15 text-purple-600 dark:text-cyan-300 font-semibold">
                  {res.handedness}
                </span>
              </div>
              <SignAvatar3D handShapeCode={res.hand_shape_code} label={res.word_or_letter} />
              <p className="text-sm text-slate-600 dark:text-slate-300">{res.instructions}</p>
              <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200 dark:border-slate-800">
                <a href={res.source_url} target="_blank" rel="noreferrer" className="text-blue-600 dark:text-cyan-400 underline">
                  {res.source_name}
                </a>
                {res.is_supported_live && (
                  <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-semibold">
                    Live Supported
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Webcam & Skeleton Overlay */}
          <div className="lg:col-span-2 glass-card rounded-3xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display font-bold text-lg flex items-center gap-2">
                <Camera className="w-5 h-5 text-cyan-500" />
                {tab === 'practice' ? `Practice Target: "${practiceTarget}"` : 'Live Webcam ISL Detector'}
              </h2>
              <div className="flex gap-2">
                {!cameraActive ? (
                  <button onClick={startCamera} disabled={modelLoading} className="btn-primary !py-2">
                    {modelLoading ? 'Loading MediaPipe...' : 'Start Camera'}
                  </button>
                ) : (
                  <button onClick={stopCamera} className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold transition">
                    Stop Camera
                  </button>
                )}
              </div>
            </div>

            {errorMsg && (
              <div role="alert" className="p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-red-600 dark:text-red-300 text-sm">
                {errorMsg}
              </div>
            )}

            <div className="relative rounded-2xl overflow-hidden bg-slate-900 aspect-video flex items-center justify-center">
              <video ref={videoRef} playsInline muted className="w-full h-full object-cover scale-x-[-1]" />
              <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none scale-x-[-1]" />
              {!cameraActive && (
                <div className="absolute text-center text-slate-300 p-6">
                  <Camera className="w-12 h-12 mx-auto mb-2 opacity-60" />
                  <p className="text-sm">Click "Start Camera" to begin real-time MediaPipe hand landmark tracking.</p>
                </div>
              )}
            </div>

            {/* Recognized Output & Auto-Collection Status */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/80">
                <div className="text-xs uppercase font-semibold text-slate-500">Recognized Sign</div>
                <div className="text-2xl font-display font-bold gradient-text mt-1">{recognizedSign}</div>
                {confidence !== null && (
                  <div className="text-xs text-slate-500 mt-1">
                    Geometric Match Score: {(confidence * 100).toFixed(0)}% (rule-based, not ML probability)
                  </div>
                )}
              </div>

              {tab === 'practice' ? (
                <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/80 space-y-2">
                  <label className="text-xs uppercase font-semibold text-slate-500 block">Select Target Sign</label>
                  <select
                    value={practiceTarget}
                    onChange={(e) => { setPracticeTarget(e.target.value); setPracticeFeedback('') }}
                    className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
                  >
                    {vocabulary.map((v) => (
                      <option key={v.sign} value={v.sign}>{v.sign}</option>
                    ))}
                  </select>
                  {practiceFeedback && (
                    <div className={`flex items-center gap-1.5 text-sm font-bold ${
                      practiceFeedback === 'correct' ? 'text-emerald-500' : 'text-amber-500'
                    }`}>
                      {practiceFeedback === 'correct' ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                      {practiceFeedback === 'correct'
                        ? 'Correct! Great sign.'
                        : practiceFeedback === 'try_again'
                        ? 'Try again — match the hand shape.'
                        : 'Not recognized — keep hand clearly visible.'}
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/80 flex flex-col justify-between gap-2">
                  <div className="space-y-1">
                    <div className="text-xs uppercase font-semibold text-slate-500">Auto-Collection Status</div>
                    {sequenceFinished ? (
                      <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                        Paused — click &quot;Resume&quot; below to keep collecting.
                      </p>
                    ) : !cameraActive ? (
                      <p className="text-xs text-slate-500">Start camera to automatically collect stable signs.</p>
                    ) : stabilityStatus.awaitingRelease ? (
                      <p className="text-xs font-semibold text-cyan-600 dark:text-cyan-400">
                        Holding &quot;{stabilityStatus.sign}&quot; — release hand to sign again.
                      </p>
                    ) : stabilityStatus.count > 0 ? (
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-purple-600 dark:text-purple-400">
                          Confirming &quot;{stabilityStatus.sign}&quot; ({stabilityStatus.count}/{STABILITY_REQUIRED_COUNT})...
                        </p>
                        <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-blue-500 via-purple-500 to-cyan-400 transition-all duration-300"
                            style={{ width: `${Math.min(100, (stabilityStatus.count / STABILITY_REQUIRED_COUNT) * 100)}%` }}
                          />
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                        Ready — show a supported ISL sign clearly.
                      </p>
                    )}
                  </div>
                  <button
                    onClick={addRecognizedToSentence}
                    disabled={INVALID_SIGNS.has(recognizedSign)}
                    className="btn-primary !py-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    + Add Sign Manually
                  </button>
                </div>
              )}
            </div>

            {/* Interactive Sign Sequence Panel (Live Detection Mode) */}
            {tab === 'live' && (
              <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-500/10 via-purple-500/10 to-cyan-500/10 border border-purple-500/20 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h3 className="font-display font-bold text-base">Sign Sequence</h3>
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 text-white">
                      {signSequence.length} {signSequence.length === 1 ? 'sign' : 'signs'}
                    </span>
                    {sequenceFinished && (
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300">
                        Finished
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={handleUndoLast}
                      disabled={signSequence.length === 0}
                      className="px-3 py-1.5 rounded-lg bg-white/80 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 transition"
                    >
                      <Undo2 className="w-3.5 h-3.5" /> Undo
                    </button>
                    <button
                      onClick={handleToggleFinishSequence}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition ${
                        sequenceFinished
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                          : 'bg-purple-600 hover:bg-purple-500 text-white'
                      }`}
                    >
                      {sequenceFinished ? (
                        <>
                          <RotateCcw className="w-3.5 h-3.5" /> Resume
                        </>
                      ) : (
                        <>
                          <Flag className="w-3.5 h-3.5" /> Finish Sequence
                        </>
                      )}
                    </button>
                    <button
                      onClick={handleClearSequence}
                      disabled={signSequence.length === 0 && !sentence}
                      className="px-3 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-600 dark:text-red-400 text-xs font-semibold flex items-center gap-1 disabled:opacity-40 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Clear
                    </button>
                  </div>
                </div>

                {collectionFeedback && (
                  <div
                    role="status"
                    className={`text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5 ${
                      collectionFeedback.type === 'added'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : collectionFeedback.type === 'finished'
                        ? 'bg-purple-500/15 text-purple-700 dark:text-purple-300'
                        : 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    {collectionFeedback.text}
                  </div>
                )}

                {signSequence.length === 0 ? (
                  <div className="py-5 text-center rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-sm text-slate-500">
                    Collected signs will appear here in order (e.g., I / Me → Water → Help).
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    {signSequence.map((item, idx) => (
                      <React.Fragment key={item.id}>
                        <div className="group flex items-center gap-1.5 pl-2.5 pr-1.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-blue-500/30 shadow-sm">
                          <span className="text-[10px] font-bold w-4 h-4 rounded-full bg-gradient-to-r from-blue-600 to-cyan-500 text-white flex items-center justify-center">
                            {idx + 1}
                          </span>
                          <span className="text-sm font-semibold">{item.sign}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveSign(item.id, item.sign)}
                            aria-label={`Remove ${item.sign}`}
                            className="p-0.5 rounded-md text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        {idx < signSequence.length - 1 && (
                          <ArrowRight className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Generated Text & Sign-to-Speech Controls */}
            <div className="p-4 rounded-2xl bg-slate-100/80 dark:bg-slate-800/60 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-sm font-semibold">Generated Text (Raw Sequence — Editable)</label>
                <span className="text-xs text-slate-500">Not a grammatical ISL translation</span>
              </div>
              <textarea
                rows={2}
                value={sentence}
                onChange={(e) => setSentence(e.target.value)}
                placeholder="Recognized signs appear here in sequence (e.g. I / Me Water Help). You can edit this text..."
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => speak(sentence)}
                  disabled={!sentence.trim()}
                  className="btn-primary !py-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Volume2 className="w-4 h-4" /> Speak Sequence
                </button>
                {isSpeaking && !isPaused && (
                  <button onClick={pauseSpeaking} className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-white text-sm font-semibold flex items-center gap-1 transition">
                    <Pause className="w-4 h-4" /> Pause
                  </button>
                )}
                {isPaused && (
                  <button onClick={resumeSpeaking} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold flex items-center gap-1 transition">
                    <Play className="w-4 h-4" /> Resume
                  </button>
                )}
                {isSpeaking && (
                  <button onClick={stopSpeaking} className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-semibold flex items-center gap-1 transition">
                    <Square className="w-4 h-4" /> Stop
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Supported ISL Vocabulary List */}
          <div className="glass-card rounded-3xl p-5 space-y-3 max-h-[780px] overflow-y-auto">
            <h3 className="font-display font-bold text-lg">Supported Live ISL Signs ({vocabulary.length})</h3>
            <div className="space-y-2.5">
              {vocabulary.map((item) => (
                <div key={item.sign} className="p-3 rounded-xl bg-slate-100/80 dark:bg-slate-800/60">
                  <div className="flex items-center justify-between">
                    <span className="font-bold">{item.sign}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-600 dark:text-cyan-300">
                      {item.hands} hand{item.hands > 1 ? 's' : ''}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{item.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
