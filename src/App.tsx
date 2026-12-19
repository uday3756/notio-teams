import { Navigate, Route, Routes } from "react-router-dom";
import { HomePage } from "./pages/HomePage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { PublicSitePage } from "./pages/PublicSitePage";
import { SandboxPage } from "./pages/SandboxPage";

export function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/sandbox" element={<HomePage sandboxMode />} />
      <Route path="/sandbox/:ownerSlug" element={<SandboxPage />} />
      <Route path="/sandbox/:ownerSlug/:pageSlug" element={<SandboxPage />} />
      <Route path="/sandbox/:ownerSlug/offerings/:offeringId" element={<SandboxPage />} />
      <Route path="/s/:ownerSlug" element={<PublicSitePage />} />
      <Route path="/s/:ownerSlug/:pageSlug" element={<PublicSitePage />} />
      <Route path="/s/:ownerSlug/offerings/:offeringId" element={<PublicSitePage />} />
      <Route path="/site/:ownerSlug" element={<Navigate to="../s/:ownerSlug" relative="path" replace />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
