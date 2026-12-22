import { NavLink, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { LayoutDashboard, Wrench, ClipboardList, ArrowLeft, Gauge, Settings, Users } from 'lucide-react';

const links = [
  { to: '/admin/dashboard', label: 'Resumen', icon: LayoutDashboard },
  { to: '/admin/servicios', label: 'Servicios', icon: Wrench },
  { to: '/admin/cotizaciones', label: 'Cotizaciones', icon: ClipboardList },
  { to: '/admin/clientes', label: 'Clientes', icon: Users },
];

export default function AdminSidebar() {
  const { user } = useAuth();
  return (
    <aside className="admin-sidebar">
      <Link to="/admin/dashboard" className="admin-brand">
        <span className="brand-mark"><Gauge size={22} /></span>
        <span><strong>Mecánica<span>Pro</span></strong><small>Panel de administración</small></span>
      </Link>
      <div className="sidebar-label">MENÚ PRINCIPAL</div>
      <nav className="sidebar-nav" aria-label="Navegación de administración">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}>
            <Icon size={19} strokeWidth={1.9} /><span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-bottom">

        <div className="sidebar-tip"><Settings size={17} /><div><strong>Administrador</strong><small>{user?.email || 'Administrador'}</small></div></div>
        <Link to="/" className="sidebar-link sidebar-back"><ArrowLeft size={18} /><span>Ver panel de cliente</span></Link>
      </div>
    </aside>
  );
}
