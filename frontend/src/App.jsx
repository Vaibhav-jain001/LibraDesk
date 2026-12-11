
import { useState } from "react";
import axios from "axios";

import Dashboard from "./pages/Dashboard";
import Books from "./pages/Books";
import Students from "./pages/Students";
import Transactions from "./pages/Transactions";
import OverdueBooks from "./pages/OverdueBooks";
import Reports from "./pages/Reports";
import FineManagement from "./pages/FineManagement";
import AdminPanel from "./pages/AdminPanel";
import PublicHome from "./components/PublicHome";
import MemberDashboard from "./pages/MemberDashboard";
import Reservations from "./pages/Reservations";

import "./App.css";

const API_URL = "http://localhost:5000/api/auth";

function App() {
  const [currentPage, setCurrentPage] = useState("dashboard");
  const [showLogin, setShowLogin] = useState(false);

  const [token, setToken] = useState(
    localStorage.getItem("token") || ""
  );

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user")) || null;
    } catch {
      return null;
    }
  });

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  // User Login
  const handleLogin = async (e) => {
    e.preventDefault();

    setMessage("");
    setLoading(true);

    try {
      const response = await axios.post(`${API_URL}/login`, {
        email,
        password
      });

      const { token, user } = response.data;

      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(user));

      setToken(token);
      setCurrentUser(user);
      setCurrentPage("dashboard");
      setShowLogin(false);

    } catch (error) {
      setMessage(
        error.response?.data?.message ||
        "Unable to login. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // User Logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    delete axios.defaults.headers.common.Authorization;

    setToken("");
    setCurrentUser(null);
    setCurrentPage("dashboard");
    setShowLogin(false);

    setEmail("");
    setPassword("");
    setMessage("");
  };

  // Public website for visitors
  if (!token || !currentUser) {

    // Show public homepage
    if (!showLogin) {
      return (
        <PublicHome
          onLogin={() => {
            setMessage("");
            setShowLogin(true);
          }}
          onRegister={() => {
            alert(
              "Online membership registration will be available soon."
            );
          }}
          onBrowseBooks={() => {
            alert(
              "The public book catalogue will be available soon."
            );
          }}
        />
      );
    }

    // Show staff/admin login page
    return (
      <div className="auth-page">
        <div className="auth-card">

          <div className="auth-brand">
            <div className="auth-logo">L</div>
            <h1>LibraDesk</h1>
            <p>Public Library Management System</p>
          </div>

          <div className="auth-heading">
            <h2>Welcome Back!</h2>
            <p>Login to access your library dashboard.</p>
          </div>

          <form onSubmit={handleLogin}>
            <div className="auth-field">
              <label>Email Address</label>
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="auth-field">
              <label>Password</label>
              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {message && (
              <div className="auth-message">
                {message}
              </div>
            )}

            <button
              type="submit"
              className="auth-submit"
              disabled={loading}
            >
              {loading ? "Please wait..." : "Login"}
            </button>
          </form>

          <button
            type="button"
            className="auth-back-btn"
            onClick={() => {
              setShowLogin(false);
              setMessage("");
              setPassword("");
            }}
          >
            ← Back to Home
          </button>

          <p className="auth-footer">
            Secure access for library administrators and staff.
            <br />
            Contact your administrator for login credentials.
          </p>

        </div>
      </div>
    );
  }

  // Attach JWT token to Axios requests
  axios.defaults.headers.common.Authorization = `Bearer ${token}`;

  // Show separate dashboard for library members
  if (currentUser.role === "member") {
    return (
      <MemberDashboard
        currentUser={currentUser}
        onLogout={handleLogout}
      />
    );
  }

  // Authenticated application for staff and admin
  return (
    <>
      {currentPage === "dashboard" && (
        <Dashboard
          onNavigate={setCurrentPage}
          currentUser={currentUser}
          onLogout={handleLogout}
        />
      )}

      {currentPage === "books" && (
        <Books
          onNavigate={setCurrentPage}
          currentUser={currentUser}
          onLogout={handleLogout}
        />
      )}

      {currentPage === "students" && (
        <Students
          onNavigate={setCurrentPage}
          currentUser={currentUser}
          onLogout={handleLogout}
        />
      )}

      {currentPage === "transactions" && (
        <Transactions
          onNavigate={setCurrentPage}
          currentUser={currentUser}
          onLogout={handleLogout}
        />
      )}

      {currentPage === "reservations" && (
        <Reservations
          onNavigate={setCurrentPage}
          currentUser={currentUser}
          onLogout={handleLogout}
        />
      )}

      {currentPage === "overdue" && (
        <OverdueBooks
          onNavigate={setCurrentPage}
          currentUser={currentUser}
          onLogout={handleLogout}
        />
      )}

      {currentPage === "fines" && (
        <FineManagement
          onNavigate={setCurrentPage}
          currentUser={currentUser}
          onLogout={handleLogout}
        />
      )}

      {currentPage === "reports" && (
        <Reports
          onNavigate={setCurrentPage}
          currentUser={currentUser}
          onLogout={handleLogout}
        />
      )}

      {currentPage === "admin" && currentUser?.role === "admin" && (
        <AdminPanel
          onNavigate={setCurrentPage}
          currentUser={currentUser}
          onLogout={handleLogout}
        />
      )}
    </>
  );
}

export default App;
