import './App.css'
import Home from './components/Home'
import Login from './components/Login'
import Layout from './components/Layout'
import Register from './components/Register'
import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from './auth/ProtectedRoute'

function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Layout />} />

        <Route
          path="/home"
          element={
            <ProtectedRoute>
              <Home />
            </ProtectedRoute>
          } />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}

export default App
