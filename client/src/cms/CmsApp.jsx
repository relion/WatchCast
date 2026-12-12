import { Route, Routes } from "react-router-dom";
import CmsPage from "./CmsPage";
import "./cms.css";

export default function CmsApp() {
  return (
    <Routes>
      <Route path="/:slug" element={<CmsPage />} />
      <Route path="/:slug/" element={<CmsPage />} />
    </Routes>
  );
}