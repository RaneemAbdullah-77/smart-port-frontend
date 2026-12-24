import { Outlet } from "react-router-dom";
import Navbar from "../../../components/layout/Navbar/Navbar";
import "./DashboardLayout.css";

export default function DashboardLayout() {
  return (
    <div className="dashboard-layout">
      <Navbar />

      <main className="dashboard-layout__content">
        <Outlet />
      </main>
    </div>
  );
}