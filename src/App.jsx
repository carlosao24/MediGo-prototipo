import React from 'react'
import { AppProvider, useApp } from './context/AppContext'
import LoginScreen from './auth/LoginScreen'
import PatientApp from './patient/PatientApp'
import DoctorApp from './doctor/DoctorApp'
import AdminApp from './admin/AdminApp'

function Router() {
  const { currentUser } = useApp()
  if (!currentUser) return <LoginScreen />
  if (currentUser.role === 'patient') return <PatientApp />
  if (currentUser.role === 'doctor') return <DoctorApp />
  return <AdminApp />
}

export default function App() {
  return (
    <AppProvider>
      <Router />
    </AppProvider>
  )
}
