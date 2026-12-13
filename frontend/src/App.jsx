import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { Header } from './components/Header.jsx';
import { Footer } from './components/Footer.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { DirectoryPage } from './pages/DirectoryPage.jsx';
import { OpportunityDetailPage } from './pages/OpportunityDetailPage.jsx';
import { EligibilityCheckerPage } from './pages/EligibilityCheckerPage.jsx';
import { AuthPage } from './pages/AuthPage.jsx';
import { ParentDashboardPage } from './pages/ParentDashboardPage.jsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.jsx';
import {
  AboutPage,
  ContactPage,
  HowItWorksPage,
  PrivacyPolicyPage,
  TermsPage,
} from './pages/InfoPages.jsx';

export function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <BrowserRouter
          future={{
            v7_startTransition: true,
            v7_relativeSplatPath: true,
          }}
        >
          <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            <Header />
            <main id="main-content" style={{ flex: 1 }}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route
                  path="/government-scholarships"
                  element={<DirectoryPage opportunityType="government_scholarship" />}
                />
                <Route
                  path="/private-scholarships"
                  element={<DirectoryPage opportunityType="private_scholarship" />}
                />
                <Route
                  path="/government-schemes"
                  element={<DirectoryPage opportunityType="government_scheme" />}
                />
                <Route path="/opportunity/:type/:id" element={<OpportunityDetailPage />} />
                <Route path="/eligibility-checker" element={<EligibilityCheckerPage />} />
                <Route path="/how-it-works" element={<HowItWorksPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/privacy" element={<PrivacyPolicyPage />} />
                <Route path="/terms" element={<TermsPage />} />
                <Route path="/login" element={<AuthPage />} />
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute>
                      <ParentDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute requireAdminRole>
                      <AdminDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
            <Footer />
          </div>
        </BrowserRouter>
      </AuthProvider>
    </LanguageProvider>
  );
}

export default App;
