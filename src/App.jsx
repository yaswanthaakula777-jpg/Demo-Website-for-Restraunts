import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QRCodeManagement } from './admin/QRCodeManagement';
import { SettingsPage } from './admin/SettingsPage';
import { TableManagement } from './admin/TableManagement';
import { RestaurantProvider } from './context/RestaurantContext';
import { CartPage } from './customer/CartPage';
import { CheckoutPage } from './customer/CheckoutPage';
import { CustomerMenuPage } from './customer/CustomerMenuPage';
import { OrderTrackingPage } from './customer/OrderTrackingPage';
import { UpiPaymentPage } from './customer/UpiPaymentPage';
import { CustomerLayout } from './layouts/CustomerLayout';
import { DashboardLayout } from './layouts/DashboardLayout';
import { PublicLayout } from './layouts/PublicLayout';
import { BillingInvoicePage } from './manager/BillingInvoicePage';
import { CashierVerificationPage } from './manager/CashierVerificationPage';
import { ManagerDashboard } from './manager/ManagerDashboard';
import { OrderManagement } from './manager/OrderManagement';
import { LandingPage } from './pages/LandingPage';
import { NotFoundPage } from './pages/NotFoundPage';

export function App() {
  return (
    <RestaurantProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Landing */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<LandingPage />} />
          </Route>

          {/* Customer QR Scan & Dine-In Routes (gated behind scanned table QR) */}
          <Route element={<CustomerLayout />}>
            <Route path="/scan" element={<Navigate to="/menu" replace />} />
            <Route path="/book" element={<Navigate to="/menu" replace />} />
            <Route path="/menu" element={<CustomerMenuPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/payment" element={<UpiPaymentPage />} />
            <Route path="/payment/:orderId" element={<UpiPaymentPage />} />
            <Route path="/track" element={<OrderTrackingPage />} />
            <Route path="/track/:orderId" element={<OrderTrackingPage />} />
          </Route>

          {/* Manager-Only Protected Dashboard Suite */}
          <Route element={<DashboardLayout />}>
            <Route path="/manager" element={<ManagerDashboard />} />
            <Route path="/manager/tables" element={<TableManagement />} />
            <Route path="/manager/qr-codes" element={<QRCodeManagement />} />
            <Route path="/manager/table-codes" element={<Navigate to="/manager/qr-codes" replace />} />
            <Route path="/manager/orders" element={<OrderManagement />} />
            <Route path="/manager/payments" element={<CashierVerificationPage />} />
            <Route path="/manager/billing" element={<BillingInvoicePage />} />
            <Route path="/manager/settings" element={<SettingsPage />} />
          </Route>

          {/* Redirect legacy admin/staff URLs to unified Manager Dashboard */}
          <Route path="/admin" element={<Navigate to="/manager" replace />} />
          <Route path="/admin/*" element={<Navigate to="/manager" replace />} />
          <Route path="/staff" element={<Navigate to="/manager" replace />} />
          <Route path="/home" element={<Navigate to="/" replace />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </RestaurantProvider>
  );
}

export default App;
