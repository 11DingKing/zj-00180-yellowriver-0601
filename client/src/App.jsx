import React, { useEffect, useState } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { Spin } from "antd";
import Login from "./pages/Login.jsx";
import MainLayout from "./components/MainLayout.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import BasinView from "./pages/BasinView.jsx";
import CaseList from "./pages/cases/CaseList.jsx";
import CaseDetail from "./pages/cases/CaseDetail.jsx";
import ClueList from "./pages/clues/ClueList.jsx";
import ClueDetail from "./pages/clues/ClueDetail.jsx";
import RestorationList from "./pages/restorations/RestorationList.jsx";
import RestorationDetail from "./pages/restorations/RestorationDetail.jsx";
import MonitoringList from "./pages/Monitoring.jsx";
import ProtectionList from "./pages/Protection.jsx";
import Statistics from "./pages/Statistics.jsx";
import WarningList from "./pages/Warnings.jsx";
import TodoPage from "./pages/TodoPage.jsx";
import { authAPI } from "./utils/api.js";

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const location = useLocation();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token && location.pathname !== "/login") {
      authAPI
        .getCurrentUser()
        .then((data) => {
          setUser(data);
          localStorage.setItem("user", JSON.stringify(data));
        })
        .catch(() => {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
        })
        .finally(() => {
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, [location.pathname]);

  if (loading) {
    return (
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
        }}
      >
        <Spin size="large" tip="加载中..." />
      </div>
    );
  }

  const token = localStorage.getItem("token");
  if (!token && location.pathname !== "/login") {
    return <Navigate to="/login" replace />;
  }

  if (location.pathname === "/login") {
    return (
      <Login
        onLogin={(userData) => {
          setUser(userData);
          localStorage.setItem("user", JSON.stringify(userData));
        }}
      />
    );
  }

  return (
    <MainLayout
      user={user}
      onLogout={() => {
        setUser(null);
        localStorage.removeItem("token");
        localStorage.removeItem("user");
      }}
    >
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/basin-view" element={<BasinView />} />
        <Route path="/cases" element={<CaseList />} />
        <Route path="/cases/:id" element={<CaseDetail />} />
        <Route path="/clues" element={<ClueList />} />
        <Route path="/clues/:id" element={<ClueDetail />} />
        <Route path="/restorations" element={<RestorationList />} />
        <Route path="/restorations/:id" element={<RestorationDetail />} />
        <Route path="/monitoring" element={<MonitoringList />} />
        <Route path="/protection" element={<ProtectionList />} />
        <Route path="/statistics" element={<Statistics />} />
        <Route path="/warnings" element={<WarningList />} />
        <Route path="/todo" element={<TodoPage />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </MainLayout>
  );
}

export default App;
