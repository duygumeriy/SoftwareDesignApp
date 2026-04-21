import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from '@/components/ui/toaster';
import { Layout } from '@/components/layout/Layout';
import { LoginPage } from '@/components/auth/LoginPage';
import { RegisterPage } from '@/components/auth/RegisterPage';
import { DashboardPage } from '@/components/dashboard/DashboardPage';
import { StatisticsPage } from '@/components/statistics/StatisticsPage';
import { SurveyPage } from '@/components/survey/SurveyPage';
import { AdminPage } from '@/components/admin/AdminPage';
import { ForecastEvaluationPage } from '@/components/evaluation/ForecastEvaluationPage';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { useStore } from '@/store/useStore';
import './App.css';

function App() {
  const { isAuthenticated, initializeData } = useStore();

  useEffect(() => {
    initializeData();
  }, [initializeData]);

  return (
    <Router>
      <div className="min-h-screen bg-background">
        <Routes>
          <Route path="/login" element={
            isAuthenticated ? <Navigate to="/dashboard" replace /> : <LoginPage />
          } />
          <Route path="/register" element={
            isAuthenticated ? <Navigate to="/dashboard" replace /> : <RegisterPage />
          } />
          
          <Route element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/statistics" element={<StatisticsPage />} />
            <Route path="/forecast-evaluation" element={<ForecastEvaluationPage />} />
            <Route path="/survey" element={<SurveyPage />} />
            <Route path="/admin" element={
              <ProtectedRoute requireAdmin>
                <AdminPage />
              </ProtectedRoute>
            } />
          </Route>

          <Route path="/" element={
            <Navigate to={isAuthenticated ? "/dashboard" : "/login"} replace />
          } />
          <Route path="*" element={
            <Navigate to={isAuthenticated ? "/dashboard" : "/login"} replace />
          } />
        </Routes>
        <Toaster />
      </div>
    </Router>
  );
}

export default App;