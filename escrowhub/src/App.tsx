import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Landing from './pages/Landing'
import Dashboard from './pages/Dashboard'
import CreateContract from './pages/CreateContract'
import ContractDetail from './pages/ContractDetail'
import NotFound from './pages/NotFound'
import ProtectedRoute from './components/ProtectedRoute'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public — anyone can see the landing page */}
        <Route path="/" element={<Landing />} />

        {/* Protected — must be signed in */}
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/contract/new" element={<ProtectedRoute><CreateContract /></ProtectedRoute>} />
        <Route path="/contract/:id" element={<ProtectedRoute><ContractDetail /></ProtectedRoute>} />

        {/* 404 */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  )
}
