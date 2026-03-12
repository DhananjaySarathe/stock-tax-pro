import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/auth/AuthProvider";
import { RequireAuth } from "@/auth/RequireAuth";
import Landing from "./pages/Landing";
import UploadPage from "./pages/Upload";
import DashboardLayout from "./pages/DashboardLayout";
import Overview from "./pages/dashboard/Overview";
import StcgLtcg from "./pages/dashboard/StcgLtcg";
import Categories from "./pages/dashboard/Categories";
import Harvesting from "./pages/dashboard/Harvesting";
import CarryForward from "./pages/dashboard/CarryForward";
import Simulation from "./pages/dashboard/Simulation";
import ItrSummary from "./pages/dashboard/ItrSummary";
import YearComparison from "./pages/dashboard/YearComparison";
import NotFound from "./pages/NotFound";
import AuthPage from "./pages/Auth";
import AuthCallback from "./pages/AuthCallback";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Navigate to="/landing" replace />} />
            <Route path="/landing" element={<Landing />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route
              path="/upload"
              element={
                <RequireAuth>
                  <UploadPage />
                </RequireAuth>
              }
            />
            <Route
              path="/dashboard"
              element={
                <RequireAuth>
                  <DashboardLayout />
                </RequireAuth>
              }
            >
              <Route index element={<Navigate to="overview" replace />} />
              <Route path="overview" element={<Overview />} />
              <Route path="stcg-ltcg" element={<StcgLtcg />} />
              <Route path="categories" element={<Categories />} />
              <Route path="harvesting" element={<Harvesting />} />
              <Route path="carry-forward" element={<CarryForward />} />
              <Route path="simulation" element={<Simulation />} />
              <Route path="itr-summary" element={<ItrSummary />} />
              <Route path="year-comparison" element={<YearComparison />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
