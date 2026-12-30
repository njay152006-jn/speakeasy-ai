import React from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import { LanguageProvider } from './context/LanguageContext'
import { VoiceProvider } from './context/VoiceContext'
import Navbar from './components/Navbar'
import { ProtectedRoute, RoleDashboardRedirect } from './components/ProtectedRoute'

import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import DashboardPage from './pages/DashboardPage'
import ISLRecognitionPage from './pages/ISLRecognitionPage'
import TextToSignPage from './pages/TextToSignPage'
import VoiceAssistantPage from './pages/VoiceAssistantPage'
import PictureBoardPage from './pages/PictureBoardPage'
import AIAssistantPage from './pages/AIAssistantPage'
import EmotionsPage from './pages/EmotionsPage'
import EmergencyPage from './pages/EmergencyPage'
import HistoryFavoritesPage from './pages/HistoryFavoritesPage'
import ProfileSettingsPage from './pages/ProfileSettingsPage'
import AdminDashboardPage from './pages/AdminDashboardPage'

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <BrowserRouter>
            <VoiceProvider>
              <div className="min-h-screen flex flex-col">
                <Navbar />
                <main className="flex-1">
                  <Routes>
                    <Route path="/" element={<LandingPage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />

                    {/* Admin-only dashboard */}
                    <Route path="/admin/dashboard" element={<ProtectedRoute adminOnly><AdminDashboardPage /></ProtectedRoute>} />
                    <Route path="/admin" element={<ProtectedRoute adminOnly><Navigate to="/admin/dashboard" replace /></ProtectedRoute>} />

                    {/* User dashboard & all user features (accessible to both USER and ADMIN) */}
                    <Route path="/user/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
                    <Route path="/dashboard" element={<RoleDashboardRedirect />} />
                    <Route path="/isl" element={<ProtectedRoute><ISLRecognitionPage /></ProtectedRoute>} />
                    <Route path="/text-to-sign" element={<ProtectedRoute><TextToSignPage /></ProtectedRoute>} />
                    <Route path="/voice" element={<ProtectedRoute><VoiceAssistantPage /></ProtectedRoute>} />
                    <Route path="/pictures" element={<ProtectedRoute><PictureBoardPage /></ProtectedRoute>} />
                    <Route path="/ai-assistant" element={<ProtectedRoute><AIAssistantPage /></ProtectedRoute>} />
                    <Route path="/emotions" element={<ProtectedRoute><EmotionsPage /></ProtectedRoute>} />
                    <Route path="/emergency" element={<ProtectedRoute><EmergencyPage /></ProtectedRoute>} />
                    <Route path="/history" element={<ProtectedRoute><HistoryFavoritesPage /></ProtectedRoute>} />
                    <Route path="/profile" element={<ProtectedRoute><ProfileSettingsPage /></ProtectedRoute>} />

                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </main>
              </div>
            </VoiceProvider>
          </BrowserRouter>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  )
}
