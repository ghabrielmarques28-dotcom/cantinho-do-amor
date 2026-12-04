import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LandingPage } from './pages/LandingPage';
import {
  ForgotPasswordPage,
  InviteJoinPage,
  LoginPage,
  PrivacyLgpdPage,
  RegisterPage,
  ResetPasswordPage,
} from './pages/AuthPages';
import { DashboardPage } from './pages/DashboardPage';
import { CoupleSpacePage } from './pages/CoupleSpacePage';
import { LettersPage } from './pages/LettersPage';
import { GalleryPage } from './pages/GalleryPage';
import { DatesPage } from './pages/DatesPage';
import { TimelinePage } from './pages/TimelinePage';
import { SurprisesPage } from './pages/SurprisesPage';
import { SettingsPage } from './pages/SettingsPage';
import { AdminLoginPage, AdminPage } from './pages/AdminPage';

function CoupleProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-rose-800 font-serif-romantic text-2xl">
        Carregando Nosso Cantinho...
      </div>
    );
  }
  if (!user) return <Navigate to="/entrar" replace />;
  if (!user.coupleId && user.role === 'ADMIN') return <Navigate to="/admin" replace />;
  if (!user.coupleId) return <Navigate to="/cadastro" replace />;
  return <>{children}</>;
}

function AdminProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        Verificando acesso administrativo...
      </div>
    );
  }
  if (!user || user.role !== 'ADMIN') {
    return <Navigate to="/admin/login" replace />;
  }
  return <>{children}</>;
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/entrar" element={<LoginPage />} />
          <Route path="/cadastro" element={<RegisterPage />} />
          <Route path="/convite" element={<InviteJoinPage />} />
          <Route path="/convite/:code" element={<InviteJoinPage />} />
          <Route path="/esqueci-senha" element={<ForgotPasswordPage />} />
          <Route path="/redefinir-senha" element={<ResetPasswordPage />} />
          <Route path="/privacidade" element={<PrivacyLgpdPage />} />
          <Route path="/casal/:slug" element={<CoupleSpacePage />} />

          <Route
            path="/app"
            element={
              <CoupleProtectedRoute>
                <DashboardPage />
              </CoupleProtectedRoute>
            }
          />
          <Route
            path="/cartas"
            element={
              <CoupleProtectedRoute>
                <LettersPage />
              </CoupleProtectedRoute>
            }
          />
          <Route
            path="/galeria"
            element={
              <CoupleProtectedRoute>
                <GalleryPage />
              </CoupleProtectedRoute>
            }
          />
          <Route
            path="/datas"
            element={
              <CoupleProtectedRoute>
                <DatesPage />
              </CoupleProtectedRoute>
            }
          />
          <Route
            path="/historia"
            element={
              <CoupleProtectedRoute>
                <TimelinePage />
              </CoupleProtectedRoute>
            }
          />
          <Route
            path="/surpresas"
            element={
              <CoupleProtectedRoute>
                <SurprisesPage />
              </CoupleProtectedRoute>
            }
          />
          <Route
            path="/configuracoes"
            element={
              <CoupleProtectedRoute>
                <SettingsPage />
              </CoupleProtectedRoute>
            }
          />

          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route
            path="/admin"
            element={
              <AdminProtectedRoute>
                <AdminPage />
              </AdminProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
