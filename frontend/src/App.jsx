import { useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './auth/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import ProtectedRoute from './auth/ProtectedRoute';
import LoginPage from './auth/LoginPage';
import Sidebar from './components/Navbar';
import TopBar from './components/TopBar';

import AdminDashboard from './pages/admin/AdminDashboard';
import UploadInventory from './pages/admin/UploadInventory';
import AssignRoles from './pages/admin/AssignRoles';
import ManageInventory from './pages/admin/ManageInventory';
import AdminReviewReport from './pages/admin/AdminReviewReport';
import AdminTransferRequests from './pages/admin/AdminTransferRequests';
import AdminCertificates from './pages/admin/AdminCertificates';
import CoordinatorDashboard from './pages/coordinator/CoordinatorDashboard';
import CreateCycle from './pages/coordinator/CreateCycle';
import ReviewBatch from './pages/coordinator/ReviewBatch';
import VerifierDashboard from './pages/verifier/VerifierDashboard';
import VerifyItem from './pages/verifier/VerifyItem';
import CustodianDashboard from './pages/custodian/CustodianDashboard';
import ReviewVerification from './pages/custodian/ReviewVerification';
import HodDashboard from './pages/hod/HodDashboard';
import ApproveReport from './pages/hod/ApproveReport';

const ROLE_HOME = {
  ADMIN: '/admin', COORDINATOR: '/coordinator',
  VERIFIER: '/verifier', CUSTODIAN: '/custodian', HOD: '/hod',
};

function AppShell() {
  const { user } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <div className="app-shell">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <main className="main-content">
        {/* Sticky top bar: theme toggle (desktop) + hamburger (mobile) */}
        <TopBar onMenuToggle={() => setSidebarOpen(o => !o)} />

        <Routes>
          {/* Admin */}
          <Route path="/admin"                    element={<ProtectedRoute roles={['ADMIN']}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/upload-inventory"   element={<ProtectedRoute roles={['ADMIN']}><UploadInventory /></ProtectedRoute>} />
          <Route path="/admin/assign-roles"       element={<ProtectedRoute roles={['ADMIN']}><AssignRoles /></ProtectedRoute>} />
          <Route path="/admin/manage-inventory"   element={<ProtectedRoute roles={['ADMIN']}><ManageInventory /></ProtectedRoute>} />
          <Route path="/admin/review/:cycleId"    element={<ProtectedRoute roles={['ADMIN']}><AdminReviewReport /></ProtectedRoute>} />
          <Route path="/admin/transfer-requests"  element={<ProtectedRoute roles={['ADMIN']}><AdminTransferRequests /></ProtectedRoute>} />
          <Route path="/admin/certificates"       element={<ProtectedRoute roles={['ADMIN']}><AdminCertificates /></ProtectedRoute>} />

          {/* Coordinator */}
          <Route path="/coordinator"                       element={<ProtectedRoute roles={['COORDINATOR']}><CoordinatorDashboard /></ProtectedRoute>} />
          <Route path="/coordinator/create-cycle"          element={<ProtectedRoute roles={['COORDINATOR']}><CreateCycle /></ProtectedRoute>} />
          <Route path="/coordinator/review-batch/:cycleId" element={<ProtectedRoute roles={['COORDINATOR']}><ReviewBatch /></ProtectedRoute>} />

          {/* Verifier */}
          <Route path="/verifier"               element={<ProtectedRoute roles={['VERIFIER']}><VerifierDashboard /></ProtectedRoute>} />
          <Route path="/verifier/verify/:taskId" element={<ProtectedRoute roles={['VERIFIER']}><VerifyItem /></ProtectedRoute>} />

          {/* Custodian */}
          <Route path="/custodian"                element={<ProtectedRoute roles={['CUSTODIAN']}><CustodianDashboard /></ProtectedRoute>} />
          <Route path="/custodian/review/:taskId" element={<ProtectedRoute roles={['CUSTODIAN']}><ReviewVerification /></ProtectedRoute>} />

          {/* HOD */}
          <Route path="/hod"                  element={<ProtectedRoute roles={['HOD']}><HodDashboard /></ProtectedRoute>} />
          <Route path="/hod/approve/:cycleId" element={<ProtectedRoute roles={['HOD']}><ApproveReport /></ProtectedRoute>} />

          {/* Defaults */}
          <Route path="/" element={<Navigate to={ROLE_HOME[user.role] || '/login'} replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppShell />
    </ThemeProvider>
  );
}
