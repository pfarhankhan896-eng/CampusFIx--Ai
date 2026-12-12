import { useState } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import AdminRoute from './components/auth/AdminRoute'
import ProtectedRoute from './components/auth/ProtectedRoute'
import TrackComplaintModal from './components/complaints/TrackComplaintModal'
import Navbar from './components/layout/Navbar'
import { AuthProvider } from './context/AuthContext'
import AdminDashboardPage from './pages/AdminDashboardPage'
import AuthPage from './pages/AuthPage'
import HomePage from './pages/HomePage'
import NotFoundPage from './pages/NotFoundPage'
import ReportIssuePage from './pages/ReportIssuePage'
import StudentDashboardPage from './pages/StudentDashboardPage'

function App() {
  const [isTrackModalOpen, setIsTrackModalOpen] = useState(false)

  const handleActionClick = (actionType) => {
    if (actionType === 'track') {
      setIsTrackModalOpen(true)
    }
  }

  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] transition-colors duration-200">
          <Navbar />

          <Routes>
            <Route
              path="/"
              element={<HomePage onActionClick={handleActionClick} />}
            />
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/register" element={<AuthPage mode="register" />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute studentOnly>
                  <StudentDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/report"
              element={
                <ProtectedRoute>
                  <ReportIssuePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <AdminDashboardPage />
                </AdminRoute>
              }
            />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>

          <TrackComplaintModal
            isOpen={isTrackModalOpen}
            onClose={() => setIsTrackModalOpen(false)}
          />
        </div>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
