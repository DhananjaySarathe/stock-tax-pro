import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Landing from "./pages/Landing";
import LearningCourse from "./pages/LearningCourse";
import UploadPage from "./pages/Upload";
import DashboardLayout from "./pages/DashboardLayout";
import Overview from "./pages/dashboard/Overview";
import Portfolio from "./pages/dashboard/Portfolio";
import StcgLtcg from "./pages/dashboard/StcgLtcg";
import Categories from "./pages/dashboard/Categories";
import Harvesting from "./pages/dashboard/Harvesting";
import CarryForward from "./pages/dashboard/CarryForward";
import Simulation from "./pages/dashboard/Simulation";
import ItrSummary from "./pages/dashboard/ItrSummary";
import YearComparison from "./pages/dashboard/YearComparison";
import Guide from "./pages/dashboard/Guide";
import LearningGuide from "./pages/dashboard/LearningGuide";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsOfService from "./pages/TermsOfService";
import RiskDisclosure from "./pages/RiskDisclosure";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/landing" replace />} />
          <Route path="/landing" element={<Landing />} />
          <Route path="/learning" element={<LearningCourse />} />
          <Route path="/upload" element={<UploadPage />} />
          <Route path="/dashboard" element={<DashboardLayout />}>
            <Route index element={<Navigate to="overview" replace />} />
            <Route path="overview" element={<Overview />} />
            <Route path="portfolio" element={<Portfolio />} />
            <Route path="stcg-ltcg" element={<StcgLtcg />} />
            <Route path="categories" element={<Categories />} />
            <Route path="harvesting" element={<Harvesting />} />
            <Route path="carry-forward" element={<CarryForward />} />
            <Route path="simulation" element={<Simulation />} />
            <Route path="itr-summary" element={<ItrSummary />} />
            <Route path="year-comparison" element={<YearComparison />} />
            <Route path="guide" element={<Guide />} />
            <Route path="learning" element={<LearningGuide />} />
          </Route>
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/terms" element={<TermsOfService />} />
          <Route path="/risk-disclosure" element={<RiskDisclosure />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
