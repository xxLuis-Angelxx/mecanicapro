import { Outlet } from 'react-router-dom';
import AdminSidebar from '../components/admin/AdminSidebar.jsx';
import AdminHeader from '../components/admin/AdminHeader.jsx';
import '../styles/admin.css';

export default function AdminLayout() {
  return <div className="admin-shell"><AdminSidebar /><div className="admin-main"><AdminHeader /><main className="admin-content"><Outlet /></main><footer className="admin-footer"><span>© {new Date().getFullYear()} MecánicaPro</span><span>Panel de administración · API REST + MySQL</span></footer></div></div>;
}
