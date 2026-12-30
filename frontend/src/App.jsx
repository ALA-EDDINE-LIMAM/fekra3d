import { lazy, Suspense, useEffect, useLayoutEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';

const CataloguePage = lazy(() => import('./pages/CataloguePage'));
const ProductPage = lazy(() => import('./pages/ProductPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const PanierPage = lazy(() => import('./pages/PanierPage'));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'));
const SuiviPage = lazy(() => import('./pages/SuiviPage'));
const SurMesurePage = lazy(() => import('./pages/SurMesurePage'));
const LoginPage = lazy(() => import('./pages/admin/LoginPage'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const AdminCustomersPage = lazy(() => import('./pages/admin/AdminCustomersPage'));
const AdminOrdersPage = lazy(() => import('./pages/admin/AdminOrdersPage'));
const AdminProductsPage = lazy(() => import('./pages/admin/AdminProductsPage'));
const AdminSettingsPage = lazy(() => import('./pages/admin/AdminSettingsPage'));
const AdminCustomRequestsPage = lazy(() => import('./pages/admin/AdminCustomRequestsPage'));
import ScrollToTopButton from './components/ScrollToTopButton.jsx';
import { ADMIN_PATH } from './config/adminConfig';


export default function App() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin') || location.pathname.startsWith(ADMIN_PATH);

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [location.key]);

  useEffect(() => {
    const previousScrollRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';

    return () => {
      window.history.scrollRestoration = previousScrollRestoration;
    };
  }, []);

  return (
    <div className="flex min-h-screen flex-col">
      {!isAdminRoute && <Navbar />}
      <main className={`flex-1 ${!isAdminRoute ? 'pt-16' : ''}`}>
        <Suspense fallback={<div className="min-h-[50vh]" aria-label="Chargement de la page" />}>
          <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/catalogue" element={<CataloguePage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/produit/:id" element={<ProductPage />} />
          <Route path="/panier" element={<PanierPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/suivi" element={<SuiviPage />} />
          <Route path="/sur-mesure" element={<SurMesurePage />} />
          
          {/* Admin Routes (Standard & Secret Path Support) */}
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/admin/login" element={<LoginPage />} />
          <Route path="/admin/customers" element={<AdminCustomersPage />} />
          <Route path="/admin/orders" element={<AdminOrdersPage />} />
          <Route path="/admin/products" element={<AdminProductsPage />} />
          <Route path="/admin/settings" element={<AdminSettingsPage />} />
          <Route path="/admin/custom-requests" element={<AdminCustomRequestsPage />} />

          {/* Obfuscated Secret Admin Routes */}
          {ADMIN_PATH !== '/admin' && (
            <>
              <Route path={ADMIN_PATH} element={<AdminDashboardPage />} />
              <Route path={`${ADMIN_PATH}/login`} element={<LoginPage />} />
              <Route path={`${ADMIN_PATH}/customers`} element={<AdminCustomersPage />} />
              <Route path={`${ADMIN_PATH}/orders`} element={<AdminOrdersPage />} />
              <Route path={`${ADMIN_PATH}/products`} element={<AdminProductsPage />} />
              <Route path={`${ADMIN_PATH}/settings`} element={<AdminSettingsPage />} />
              <Route path={`${ADMIN_PATH}/custom-requests`} element={<AdminCustomRequestsPage />} />
            </>
          )}

          <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
      {!isAdminRoute && <Footer />}
      {!isAdminRoute && <ScrollToTopButton />}
    </div>
  );
}


