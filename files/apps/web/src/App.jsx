import React from 'react';
import { Route, Routes, BrowserRouter as Router } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext.jsx';
import { CityProvider } from '@/contexts/CityContext.jsx';
import { SettingsProvider } from '@/contexts/SettingsContext.jsx';
import { Toaster } from '@/components/ui/toaster';
import ScrollToTop from '@/components/ScrollToTop.jsx';
import ProtectedRoute from '@/components/ProtectedRoute.jsx';
import LoginPage from '@/pages/LoginPage.jsx';
import HomePage from '@/pages/HomePage.jsx';
import SmartWateringPage from '@/pages/SmartWateringPage.jsx';
import FinancingPage from '@/pages/FinancingPage.jsx';
import CommunityPage from '@/pages/CommunityPage.jsx';
import WaterMonitoringPage from '@/pages/WaterMonitoringPage.jsx';
import ProfilePage from '@/pages/ProfilePage.jsx';
import AdvisorPage from '@/pages/AdvisorPage.jsx';
import ProductionTrackingPage from '@/pages/ProductionTrackingPage.jsx';
import CitySelectionPage from '@/pages/CitySelectionPage.jsx';
import MarketplacePage from '@/pages/MarketplacePage.jsx';
import AddProductPage from '@/pages/AddProductPage.jsx';
import ProductPage from '@/pages/ProductPage.jsx';
import SellerProfilePage from '@/pages/SellerProfilePage.jsx';


function App() {
  return (
    <AuthProvider>
      <SettingsProvider>
        <CityProvider>
          <Router>
        <ScrollToTop />
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <HomePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/city-selection"
            element={
              <ProtectedRoute>
                <CitySelectionPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/advisor"
            element={
              <ProtectedRoute>
                <AdvisorPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/smart-watering"
            element={
              <ProtectedRoute>
                <SmartWateringPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/financing"
            element={
              <ProtectedRoute>
                <FinancingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/community"
            element={
              <ProtectedRoute>
                <CommunityPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/production"
            element={
              <ProtectedRoute>
                <ProductionTrackingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/marketplace"
            element={
              <ProtectedRoute>
                <MarketplacePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/marketplace/add"
            element={
              <ProtectedRoute>
                <AddProductPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/marketplace/product/:id"
            element={
              <ProtectedRoute>
                <ProductPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/marketplace/seller/:id"
            element={
              <ProtectedRoute>
                <SellerProfilePage />
              </ProtectedRoute>
            }
          />
          {/* Kept for backward compatibility if needed */}
          <Route
            path="/water-monitoring"
            element={
              <ProtectedRoute>
                <WaterMonitoringPage />
              </ProtectedRoute>
            }
          />
        </Routes>
        <Toaster />
          </Router>
        </CityProvider>
      </SettingsProvider>
    </AuthProvider>
  );
}

export default App;