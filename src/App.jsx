import { useState } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import TrackComplaintModal from './components/complaints/TrackComplaintModal'
import Navbar from './components/layout/Navbar'
import HomePage from './pages/HomePage'
import NotFoundPage from './pages/NotFoundPage'
import ReportIssuePage from './pages/ReportIssuePage'

function App() {
  const [isTrackModalOpen, setIsTrackModalOpen] = useState(false)

  const handleActionClick = (actionType) => {
    if (actionType === 'track') {
      setIsTrackModalOpen(true)
    }
  }

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-[#08090c] text-zinc-100">
        <Navbar />

        <Routes>
          <Route
            path="/"
            element={<HomePage onActionClick={handleActionClick} />}
          />
          <Route path="/report" element={<ReportIssuePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>

        <TrackComplaintModal
          isOpen={isTrackModalOpen}
          onClose={() => setIsTrackModalOpen(false)}
        />
      </div>
    </BrowserRouter>
  )
}

export default App
