import React, { createContext, useContext, useState } from 'react'

export const LANGUAGES = [
  { code: 'en', name: 'English', native: 'English', speechCode: 'en-IN' },
  { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ', speechCode: 'kn-IN' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी', speechCode: 'hi-IN' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்', speechCode: 'ta-IN' },
  { code: 'te', name: 'Telugu', native: 'తెలుగు', speechCode: 'te-IN' },
  { code: 'ml', name: 'Malayalam', native: 'മലയാളം', speechCode: 'ml-IN' },
]

const UI_STRINGS = {
  en: {
    appName: 'SpeakEase AI',
    dashboard: 'Dashboard',
    isl: 'ISL Recognition',
    textToSign: 'Text to Sign',
    voice: 'Voice Assistant',
    pictures: 'Picture Board',
    ai: 'AI Assistant',
    emotions: 'Emotions',
    emergency: 'Emergency SOS',
    history: 'History & Favorites',
    speak: 'Speak',
    welcome: 'Welcome to SpeakEase AI',
  },
  kn: {
    appName: 'ಸ್ಪೀಕ್‌ಈಸ್ AI',
    dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    isl: 'ISL ಗುರುತಿಸುವಿಕೆ',
    textToSign: 'ಪಠ್ಯದಿಂದ ಸನ್ನೆ',
    voice: 'ಧ್ವನಿ ಸಹಾಯಕ',
    pictures: 'ಚಿತ್ರ ಫಲಕ',
    ai: 'AI ಸಹಾಯಕ',
    emotions: 'ಭಾವನೆಗಳು',
    emergency: 'ತುರ್ತು SOS',
    history: 'ಇತಿಹಾಸ ಮತ್ತು ಮೆಚ್ಚಿನವು',
    speak: 'ಮಾತನಾಡಿ',
    welcome: 'ಸ್ಪೀಕ್‌ಈಸ್ AI ಗೆ ಸ್ವಾಗತ',
  },
  hi: {
    appName: 'स्पीकईज़ AI',
    dashboard: 'डैशबोर्ड',
    isl: 'ISL पहचान',
    textToSign: 'टेक्स्ट से साइन',
    voice: 'वॉइस असिस्टेंट',
    pictures: 'पिक्चर बोर्ड',
    ai: 'AI सहायक',
    emotions: 'भावनाएँ',
    emergency: 'आपातकालीन SOS',
    history: 'इतिहास और पसंदीदा',
    speak: 'बोलें',
    welcome: 'स्पीकईज़ AI में आपका स्वागत है',
  },
  ta: {
    appName: 'ஸ்பீக்ஈஸ் AI',
    dashboard: 'டாஷ்போர்டு',
    isl: 'ISL அங்கீகாரம்',
    textToSign: 'உரையிலிருந்து சைகை',
    voice: 'குரல் உதவியாளர்',
    pictures: 'படப் பலகை',
    ai: 'AI உதவியாளர்',
    emotions: 'உணர்வுகள்',
    emergency: 'அவசர SOS',
    history: 'வரலாறு & பிடித்தவை',
    speak: 'பேசு',
    welcome: 'ஸ்பீக்ஈஸ் AI-க்கு வரவேற்கிறோம்',
  },
  te: {
    appName: 'స్పీక్‌ఈజ్ AI',
    dashboard: 'డ్యాష్‌బోర్డ్',
    isl: 'ISL గుర్తింపు',
    textToSign: 'టెక్స్ట్ నుండి సైన్',
    voice: 'వాయిస్ అసిస్టెంట్',
    pictures: 'పిక్చర్ బోర్డ్',
    ai: 'AI సహాయకుడు',
    emotions: 'భావాలు',
    emergency: 'అత్యవసర SOS',
    history: 'చరిత్ర & ఇష్టాలు',
    speak: 'మాట్లాడు',
    welcome: 'స్పీక్‌ఈజ్ AI కి స్వాగతం',
  },
  ml: {
    appName: 'സ്പീക്ക്‌ഈസ് AI',
    dashboard: 'ഡാഷ്‌ബോർഡ്',
    isl: 'ISL തിരിച്ചറിയൽ',
    textToSign: 'ടെക്സ്റ്റിൽ നിന്ന് സൈൻ',
    voice: 'വോയ്‌സ് അസിസ്റ്റന്റ്',
    pictures: 'പിക്ചർ ബോർഡ്',
    ai: 'AI അസിസ്റ്റന്റ്',
    emotions: 'വികാരങ്ങൾ',
    emergency: 'അടിയന്തര SOS',
    history: 'ചരിത്രവും പ്രിയപ്പെട്ടവയും',
    speak: 'സംസാരിക്കുക',
    welcome: 'സ്പീക്ക്‌ഈസ് AI-ലേക്ക് സ്വാഗതം',
  },
}

const LanguageContext = createContext(null)

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => localStorage.getItem('speakease_lang') || 'en')

  const setLanguage = (code) => {
    setLanguageState(code)
    localStorage.setItem('speakease_lang', code)
  }

  const t = (key) => UI_STRINGS[language]?.[key] || UI_STRINGS.en[key] || key
  const currentLangObj = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0]

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, LANGUAGES, currentLangObj }}>
      {children}
    </LanguageContext.Provider>
  )
}

export const useLanguage = () => useContext(LanguageContext)
