import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import { useAuth } from "./context/AuthContext";
import AppLayout from "./layouts/AppLayout";
import AuctionDetailsPage from "./pages/AuctionDetailsPage";
import AuctionListingPage from "./pages/AuctionListingPage";
import BuyerDashboardPage from "./pages/BuyerDashboardPage";
import CreateRFQPage from "./pages/CreateRFQPage";
import Home from "./pages/Home";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import SubmitBidPage from "./pages/SubmitBidPage";
import SupplierDashboardPage from "./pages/SupplierDashboardPage";

function RoleDashboard() {
  const { user } = useAuth();
  return user?.role === "buyer" ? <BuyerDashboardPage /> : <SupplierDashboardPage />;
}

export default function App() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <LoginPage />} />
      <Route
        path="/register"
        element={user ? <Navigate to="/dashboard" replace /> : <RegisterPage />}
      />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <AppLayout>
              <RoleDashboard />
            </AppLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/auctions"
        element={
          <ProtectedRoute>
            <AppLayout>
              <AuctionListingPage />
            </AppLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/auctions/:rfqId"
        element={
          <ProtectedRoute>
            <AppLayout>
              <AuctionDetailsPage />
            </AppLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/auctions/:rfqId/bid"
        element={
          <ProtectedRoute allowedRole="supplier">
            <AppLayout>
              <SubmitBidPage />
            </AppLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/rfqs/new"
        element={
          <ProtectedRoute allowedRole="buyer">
            <AppLayout>
              <CreateRFQPage />
            </AppLayout>
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to={user ? "/dashboard" : "/"} replace />} />
    </Routes>
  );
}
