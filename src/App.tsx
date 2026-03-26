import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";

// Auth Pages
import Login from "./pages/Login";

// Telecaller Pages
import Index from "./pages/Index";
import NewContacts from "./pages/NewContacts";
import FollowUps from "./pages/FollowUps";
import MyStats from "./pages/MyStats";

// Admin Pages
import AdminDashboard from "./pages/AdminDashboard";
import AdminLeads from "./pages/AdminLeads";
import AdminUpload from "./pages/AdminUpload";
import AdminMeetings from "./pages/AdminMeetings";


import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<Login />} />
            
            {/* Telecaller Routes (accessible by telecallers) */}
            <Route path="/" element={
              <ProtectedRoute>
                <Index />
              </ProtectedRoute>
            } />
            <Route path="/new-contacts" element={
              <ProtectedRoute>
                <NewContacts />
              </ProtectedRoute>
            } />
            <Route path="/follow-ups" element={
              <ProtectedRoute>
                <FollowUps />
              </ProtectedRoute>
            } />
            <Route path="/my-stats" element={
              <ProtectedRoute>
                <MyStats />
              </ProtectedRoute>
            } />
            
            {/* Admin Routes */}
            <Route path="/admin" element={
              <ProtectedRoute requiredRole="admin">
                <AdminDashboard />
              </ProtectedRoute>
            } />
            <Route path="/admin/leads" element={
              <ProtectedRoute requiredRole="admin">
                <AdminLeads />
              </ProtectedRoute>
            } />
            <Route path="/admin/upload" element={
              <ProtectedRoute requiredRole="admin">
                <AdminUpload />
              </ProtectedRoute>
            } />
            <Route path="/admin/meetings" element={
              <ProtectedRoute requiredRole="admin">
                <AdminMeetings />
              </ProtectedRoute>
            } />
            
            {/* Catch-all */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
