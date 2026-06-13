import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { ThemeProvider } from './ThemeContext';
import WardenDashboard from './pages/WardenDashboard';
import Home from './pages/Home';
import Login from './pages/Login';
import StudentDashboard from './pages/StudentDashboard';
import AdminDashboard from './pages/AdminDashboard';
import GuestDashboard from './pages/GuestDashboard';
import ContractorDashboard from './pages/ContractorDashboard';
import ProtectedRoute from './components/ProtectedRoute';
import Kiosk from './pages/Kiosk';

function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Toaster position="top-center" toastOptions={{ className: 'font-mono text-sm bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800' }} />
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/kiosk" element={<Kiosk />} />

          {/* Protected Routes */}
          <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={['WARDEN', 'ADMIN']} />}>
            <Route path="/warden/dashboard" element={<WardenDashboard />} />
          </Route>
          
          <Route element={<ProtectedRoute allowedRoles={['STUDENT']} />}>
            <Route path="/student/dashboard" element={<StudentDashboard />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={['GUEST']} />}>
            <Route path="/guest/dashboard" element={<GuestDashboard />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={['MESS_CONTRACTOR', 'ADMIN']} />}>
            <Route path="/contractor/dashboard" element={<ContractorDashboard />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
