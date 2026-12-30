import React, { createContext, useContext, useEffect, useState } from 'react'

const ThemeContext = createContext(null)

export function ThemeProvider({ children }) {
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('speakease_dark') === 'true')
  const [highContrast, setHighContrast] = useState(() => localStorage.getItem('speakease_hc') === 'true')
  const [fontSize, setFontSize] = useState(() => localStorage.getItem('speakease_fs') || 'md')

  useEffect(() => {
    const root = document.documentElement
    if (darkMode) root.classList.add('dark')
    else root.classList.remove('dark')
    localStorage.setItem('speakease_dark', String(darkMode))
  }, [darkMode])

  useEffect(() => {
    const root = document.documentElement
    if (highContrast) root.classList.add('high-contrast')
    else root.classList.remove('high-contrast')
    localStorage.setItem('speakease_hc', String(highContrast))
  }, [highContrast])

  useEffect(() => {
    const root = document.documentElement
    root.classList.remove('font-scale-sm', 'font-scale-md', 'font-scale-lg', 'font-scale-xl')
    root.classList.add(`font-scale-${fontSize}`)
    localStorage.setItem('speakease_fs', fontSize)
  }, [fontSize])

  return (
    <ThemeContext.Provider
      value={{
        darkMode,
        toggleDarkMode: () => setDarkMode((d) => !d),
        highContrast,
        toggleHighContrast: () => setHighContrast((h) => !h),
        fontSize,
        setFontSize,
      }}
    >
      {children}
    </ThemeContext.Provider>
  )
}

export const useTheme = () => useContext(ThemeContext)
