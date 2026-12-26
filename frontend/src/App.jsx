import React from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import Layout from './components/Layout';
import AdvisorPage from './pages/AdvisorPage';
import SavedScenariosPage from './pages/SavedScenariosPage';
import ScenarioDetailPage from './pages/ScenarioDetailPage';
import ComparePage from './pages/ComparePage';
import HowWeDecidePage from './pages/HowWeDecidePage';
import CursorEffects from './components/CursorEffects';

function NotFoundPage() {
  return (
    <div className="cw-card p-10 text-center max-w-lg mx-auto my-8">
      <AlertCircle className="h-10 w-10 text-[#DC2626] mx-auto mb-3" />
      <h1 className="text-2xl font-extrabold text-[#202020]">Page Not Found</h1>
      <p className="text-sm text-[#69675F] mt-2">
        The page you requested does not exist. Return to the CloudWise Advisor to analyze a workload.
      </p>
      <Link to="/" className="cw-btn-primary mt-5">
        Back to Advisor
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <CursorEffects />
      <Layout>
        <Routes>
          <Route path="/" element={<AdvisorPage />} />
          <Route path="/scenarios" element={<SavedScenariosPage />} />
          <Route path="/scenario/:id" element={<ScenarioDetailPage />} />
          <Route path="/compare" element={<ComparePage />} />
          <Route path="/how-we-decide" element={<HowWeDecidePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
