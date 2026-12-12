import { Route, Routes } from "react-router-dom";
import CommentsApp from "./components/CommentsApp";
import MonitorApp from "./components/MonitorApp";
import TNCSearchApp from "./components/TNCSearchApp";
import CmsApp from "./cms/CmsApp.jsx";

import "./components/global.js"; // no JSX

export default function App() {
  return (
    <Routes>
      <Route path="/comments" element={<CommentsApp />} />
      <Route path="/comments/" element={<CommentsApp />} />
      <Route path="/monitor" element={<MonitorApp />} />
      <Route path="/monitor/" element={<MonitorApp />} />
      <Route path="/tnc" element={<TNCSearchApp />} />
      <Route path="/tnc/" element={<TNCSearchApp />} />
      <Route path="/cms/*" element={<CmsApp />} />
    </Routes>
  );
}