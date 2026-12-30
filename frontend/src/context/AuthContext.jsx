import React, { createContext, useContext, useEffect, useState } from 'react'
import api from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const fetchMe = async () => {
    const token = localStorage.getItem('speakease_token')
    if (!token) {
      setLoading(false)
      return
    }
    try {
      const { data } = await api.get('/auth/me')
      setUser(data)
    } catch {
      localStorage.removeItem('speakease_token')
      setUser(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchMe()
  }, [])

  const login = async (email, password, expectedRole = null) => {
    const payload = { email, password }
    if (expectedRole === 'user' || expectedRole === 'admin') {
      payload.expected_role = expectedRole
    }
    const { data } = await api.post('/auth/login', payload)
    localStorage.setItem('speakease_token', data.access_token)
    setUser(data.user)
    return data.user
  }

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload)
    localStorage.setItem('speakease_token', data.access_token)
    setUser(data.user)
    return data.user
  }

  const updateProfile = async (payload) => {
    const { data } = await api.put('/auth/profile', payload)
    setUser(data)
    return data
  }

  const logout = () => {
    localStorage.removeItem('speakease_token')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateProfile, refreshUser: fetchMe }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
