import { Suspense, lazy } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import { ToastProvider } from './contexts/ToastContext'
import { AppLayout } from './layouts/AppLayout'
import { ProtectedRoute } from './components/ProtectedRoute'
import { Login } from './pages/Login'
import { Loader } from './components/Loader'

const Dashboard = lazy(() => import('./pages/Dashboard').then((module) => ({ default: module.Dashboard })))
const Clients = lazy(() => import('./pages/Clients').then((module) => ({ default: module.Clients })))
const ClientForm = lazy(() => import('./pages/ClientForm').then((module) => ({ default: module.ClientForm })))
const ClientDetail = lazy(() => import('./pages/ClientDetail').then((module) => ({ default: module.ClientDetail })))
const Pipeline = lazy(() => import('./pages/Pipeline').then((module) => ({ default: module.Pipeline })))
const Payments = lazy(() => import('./pages/Payments').then((module) => ({ default: module.Payments })))
const Profile = lazy(() => import('./pages/Profile').then((module) => ({ default: module.Profile })))
const NotFound = lazy(() => import('./pages/NotFound').then((module) => ({ default: module.NotFound })))

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Suspense fallback={<Loader label="Loading page..." />}> 
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="/dashboard" replace />} />
                <Route path="dashboard" element={<Dashboard />} />
                <Route path="clients" element={<Clients />} />
                <Route path="clients/new" element={<ClientForm />} />
                <Route path="clients/:id" element={<ClientDetail />} />
                <Route path="clients/:id/edit" element={<ClientForm />} />
                <Route path="pipeline" element={<Pipeline />} />
                <Route path="payments" element={<Payments />} />
                <Route path="profile" element={<Profile />} />
                <Route path="*" element={<NotFound />} />
              </Route>
              <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
          </Suspense>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
