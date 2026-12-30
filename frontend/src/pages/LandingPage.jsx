import React from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowRight,
  Brain,
  Camera,
  Globe,
  Grid,
  Heart,
  Mic,
  ShieldCheck,
  Sparkles,
  Volume2,
} from 'lucide-react'
import HeroScene from '../components/ThreeD/HeroScene'

const FEATURES = [
  {
    icon: Camera,
    title: 'Indian Sign Language (ISL) Recognition',
    desc: 'Real-time MediaPipe 21-point hand landmark tracking for 16 supported static ISL signs & letters with Sign-to-Text, Sign-to-Speech, and Practice Mode.',
    gradient: 'from-blue-500 to-cyan-500',
  },
  {
    icon: Volume2,
    title: 'Advanced Voice Assistant',
    desc: 'Web Speech API Text-to-Speech with voice, gender, speed, pitch, and volume controls plus Speech-to-Text and hands-free Voice Commands.',
    gradient: 'from-purple-500 to-pink-500',
  },
  {
    icon: Grid,
    title: 'Picture Communication Board',
    desc: '10 everyday categories, multi-card sentence building ("Water + Please + Give"), custom card creation, and image uploads.',
    gradient: 'from-cyan-500 to-emerald-500',
  },
  {
    icon: Brain,
    title: 'AI Sentence Assistant',
    desc: 'Converts keywords into natural sentences, corrects grammar, simplifies text, and offers smart suggestions with transparent rule-based fallback.',
    gradient: 'from-indigo-500 to-purple-500',
  },
  {
    icon: Heart,
    title: 'Emotion & Emergency SOS',
    desc: 'Express 9 emotions with one tap or trigger high-visibility emergency messages with instant speech output and contact management.',
    gradient: 'from-rose-500 to-orange-500',
  },
  {
    icon: Globe,
    title: '6-Language Support',
    desc: 'Switch between English, Kannada, Hindi, Tamil, Telugu, and Malayalam while keeping ISL as its own independent visual language.',
    gradient: 'from-amber-500 to-pink-500',
  },
]

export default function LandingPage() {
  return (
    <div className="relative overflow-hidden">
      {/* Background gradient orbs */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="absolute top-1/3 -right-32 w-96 h-96 rounded-full bg-purple-500/20 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 w-96 h-96 rounded-full bg-pink-500/15 blur-3xl" />
      </div>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16">
        <div className="grid lg:grid-cols-2 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-card text-sm font-semibold text-purple-600 dark:text-cyan-300">
              <Sparkles className="w-4 h-4" />
              AI-Powered Multimodal Communication Platform
            </div>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
              Giving Every Voice a <span className="gradient-text">Clearer Way</span> to Connect.
            </h1>
            <p className="text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              SpeakEase AI empowers non-verbal individuals and people with speech difficulties using Indian Sign Language (ISL)
              recognition, picture communication boards, Web Speech voice synthesis, and accessible AI assistance.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link to="/register" className="btn-primary text-base px-7 py-3.5">
                Start Communicating Free <ArrowRight className="w-5 h-5" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl font-semibold glass-card hover:scale-[1.02] transition"
              >
                Sign In to Dashboard
              </Link>
            </div>
            <div className="flex flex-wrap items-center gap-6 pt-2 text-sm text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-emerald-500" /> WCAG Accessible</span>
              <span className="flex items-center gap-1.5"><Camera className="w-4 h-4 text-blue-500" /> MediaPipe Hands CV</span>
              <span className="flex items-center gap-1.5"><Mic className="w-4 h-4 text-pink-500" /> 6 Regional Languages</span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7 }}
          >
            <HeroScene />
          </motion.div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="font-display text-3xl sm:text-4xl font-bold mb-3">
            Built for Real-World <span className="gradient-text">Accessibility</span>
          </h2>
          <p className="text-slate-600 dark:text-slate-300">
            Every module is designed with large touch targets, high-contrast support, and honest, reliable AI &amp; computer vision.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((feat, idx) => {
            const Icon = feat.icon
            return (
              <motion.div
                key={feat.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.08 }}
                className="glass-card rounded-2xl p-6 hover:-translate-y-1 transition-transform"
              >
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feat.gradient} text-white flex items-center justify-center mb-4 shadow-lg`}>
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="font-display font-bold text-lg mb-2">{feat.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{feat.desc}</p>
              </motion.div>
            )
          })}
        </div>
      </section>

      {/* Verified ISL Attribution Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="glass-card rounded-3xl p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <h3 className="font-display text-xl font-bold flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              Authentic Indian Sign Language (ISL) Attribution
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              SpeakEase AI keeps Indian Sign Language distinct from ASL and spoken-language word order. Learning references are attributed to{' '}
              <a href="https://islrtc.nic.in/isl-dictionary/" target="_blank" rel="noreferrer" className="text-blue-600 dark:text-cyan-400 underline font-medium">
                ISLRTC Official ISL Dictionary
              </a>{' '}
              and the{' '}
              <a href="https://zenodo.org/records/4010759" target="_blank" rel="noreferrer" className="text-blue-600 dark:text-cyan-400 underline font-medium">
                AI4Bharat INCLUDE Dataset
              </a>.
            </p>
          </div>
          <Link to="/register" className="btn-primary shrink-0">
            Launch SpeakEase AI
          </Link>
        </div>
      </section>
    </div>
  )
}
