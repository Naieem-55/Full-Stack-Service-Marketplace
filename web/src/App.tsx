import { Link, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { ReactNode } from "react";
import { useAuth } from "./auth";
import { Role } from "./api";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Marketplace from "./pages/Marketplace";
import ServiceDetail from "./pages/ServiceDetail";
import Checkout from "./pages/Checkout";
import Orders from "./pages/Orders";
import VendorDashboard from "./pages/VendorDashboard";
import AdminPanel from "./pages/AdminPanel";

// Route guard: requires login, optionally a specific role.
function Protected({ roles, children }: { roles?: Role[]; children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-8">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function Nav() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  return (
    <header className="bg-white border-b sticky top-0 z-10">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center gap-4">
        <Link to="/" className="font-bold text-indigo-600 text-lg">ServiceHub</Link>
        <Link to="/" className="text-sm hover:text-indigo-600">Marketplace</Link>
        {user?.role === "USER" && (
          <Link to="/orders" className="text-sm hover:text-indigo-600">My Orders</Link>
        )}
        {user?.role === "VENDOR" && (
          <Link to="/vendor" className="text-sm hover:text-indigo-600">Vendor Dashboard</Link>
        )}
        {user?.role === "ADMIN" && (
          <Link to="/admin" className="text-sm hover:text-indigo-600">Admin</Link>
        )}
        <div className="ml-auto flex items-center gap-3">
          {user ? (
            <>
              <span className="text-sm text-slate-500">
                {user.name} <span className="text-xs bg-slate-100 px-2 py-0.5 rounded">{user.role}</span>
              </span>
              <button
                onClick={() => { logout(); nav("/login"); }}
                className="text-sm text-slate-600 hover:text-red-600"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-sm hover:text-indigo-600">Login</Link>
              <Link to="/register" className="text-sm bg-indigo-600 text-white px-3 py-1.5 rounded">Sign up</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export default function App() {
  return (
    <div className="min-h-screen">
      <Nav />
      <main className="max-w-6xl mx-auto px-4 py-6">
        <Routes>
          <Route path="/" element={<Marketplace />} />
          <Route path="/services/:id" element={<ServiceDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/checkout/:orderId"
            element={<Protected roles={["USER"]}><Checkout /></Protected>}
          />
          <Route
            path="/orders"
            element={<Protected roles={["USER"]}><Orders /></Protected>}
          />
          <Route
            path="/vendor"
            element={<Protected roles={["VENDOR"]}><VendorDashboard /></Protected>}
          />
          <Route
            path="/admin"
            element={<Protected roles={["ADMIN"]}><AdminPanel /></Protected>}
          />
        </Routes>
      </main>
    </div>
  );
}
