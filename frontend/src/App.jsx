import React from "react";
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider, useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Navbar from "./components/Navbar";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import VerifyEmail from "./pages/auth/VerifyEmail";
import Dashboard from "./pages/dashboard/Dashboard";
import Profile from "./pages/profile/Profile";
import TeamDiscovery from "./pages/teams/TeamDiscovery";
import CreateTeam from "./pages/teams/CreateTeam";
import TeamDetails from "./pages/teams/TeamDetails";
import LeaderDashboard from "./pages/leader/LeaderDashboard";
import RequestDetail from "./pages/leader/RequestDetail";
import PreApprovalChat from "./pages/chat/PreApprovalChat";
import TaskBoard from "./pages/tasks/TaskBoard";
import HackathonList from "./pages/hackathons/HackathonList";
import HackathonDetails from "./pages/hackathons/HackathonDetails";
import NotificationsPage from "./pages/notifications/NotificationsPage";
import PublicProfile from "./pages/profile/PublicProfile";
import TeamChat from "./pages/chat/TeamChat";
import MeetRoom from "./pages/meet/MeetRoom";
import AIMatch from "./pages/ai/AIMatch";
import IdeaValidator from "./pages/ai/IdeaValidator";
import SkillGap from "./pages/ai/SkillGap";
import DiscoverMatches from "./pages/discoverMatches/DiscoverMatches";
import LandingPage from "./pages/landing/LandingPage";

import Sidebar from "./components/Sidebar";

// Route root redirect depending on Auth State
const RootRedirect = () => {
  const { isLoggedIn, loading } = useAuth();
  if (loading) return null; // Let the index-level spinner render or show blank while recovery is run
  return isLoggedIn ? <Navigate to="/dashboard" replace /> : <Navigate to="/login" replace />;
};

const ProtectedLayout = () => {
  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-main flex text-text-primary font-sans">
        {/* Sidebar on desktop */}
        <div className="hidden md:block">
          <Sidebar />
        </div>
        
        {/* Main Content Area */}
        <div className="flex-1 min-h-screen flex flex-col md:pl-64">
          <Navbar />
          <main className="flex-1 w-full">
            <Outlet />
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
};

const App = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        {/* React Hot Toast setup matching dark minimal palette */}
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: "#ffffff",
              color: "#111827",
              border: "1px solid #e5e7eb",
              borderRadius: "12px",
              fontSize: "14px",
              boxShadow: "0 4px 12px rgba(0,0,0,0.05)",
            },
            success: {
              iconTheme: {
                primary: "#16a34a",
                secondary: "#ffffff",
              },
            },
            error: {
              iconTheme: {
                primary: "#dc2626",
                secondary: "#ffffff",
              },
            },
          }}
        />
        
        <Routes>
          {/* Public / Redirect Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/profile/:username" element={<PublicProfile />} />

          {/* Protected Routes */}
          <Route element={<ProtectedLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/teams" element={<TeamDiscovery />} />
            <Route path="/teams/create" element={<CreateTeam />} />
            <Route path="/teams/:teamId" element={<TeamDetails />} />
            <Route path="/leader" element={<LeaderDashboard />} />
            <Route path="/leader/request/:id" element={<RequestDetail />} />
            <Route path="/chat/request/:id" element={<PreApprovalChat />} />
            <Route path="/chat/team/:teamId" element={<TeamChat />} />
            <Route path="/tasks/:teamId" element={<TaskBoard />} />
            <Route path="/hackathons" element={<HackathonList />} />
            <Route path="/hackathons/:id" element={<HackathonDetails />} />
            <Route path="/meet/:roomId" element={<MeetRoom />} />
            <Route path="/ai/match/:teamId" element={<AIMatch />} />
            <Route path="/ai/validate/:teamId" element={<IdeaValidator />} />
            <Route path="/ai/skill-gap/:teamId" element={<SkillGap />} />
            <Route path="/discover-matches" element={<DiscoverMatches />} />
            <Route path="/notifications" element={<NotificationsPage />} />
          </Route>

          {/* Catch All Redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
