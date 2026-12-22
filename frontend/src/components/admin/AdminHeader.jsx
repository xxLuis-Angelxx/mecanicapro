import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, LogOut, Wrench } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

const titleByPath = {
  '/admin/dashboard': ['Resumen general', 'Consulta el estado de tu taller de un vistazo.'],
  '/admin/servicios': ['Gestión de servicios', 'Administra el catálogo de trabajos del taller.'],
  '/admin/cotizaciones': ['Cotizaciones', 'Revisa solicitudes y actualiza su estado.'],
  '/admin/clientes': ['Gestión de clientes', 'Administra las cuentas registradas en el portal.'],
};

export default function AdminHeader() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const [title, subtitle] = titleByPath[pathname] || ['Panel de administración', 'MecánicaPro'];
  const today = new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date());

  function handleLogout() {
    logout();
    navigate('/', { replace: true });
  }

  return (
    <header className="admin-header">
      <div className="admin-header-title"><span className="mobile-brand-icon"><Wrench size={19} /></span><div><h1>{title}</h1><p>{subtitle}</p></div></div>
      <div className="admin-header-actions">
        <span className="header-date">{today}</span>
        <button type="button" className="icon-button" aria-label="Notificaciones" title="Notificaciones (demostración)" onClick={() => window.alert('No hay notificaciones nuevas en esta demostración.')}><Bell size={19} /></button>
        <div className="admin-profile-wrap">
          <button type="button" className="admin-profile admin-profile-button" aria-expanded={profileOpen} aria-haspopup="menu" onClick={() => setProfileOpen((value) => !value)}>
            <span className="avatar avatar-admin">AD</span>
            <span className="admin-profile-copy"><strong>{user?.nombre || 'Administrador'}</strong><small>{user?.email || 'admin@mecanicapro.com'}</small></span>
            <ChevronDown size={16} className="profile-chevron" />
          </button>
          {profileOpen && (
            <div className="admin-profile-menu" role="menu">
              <strong>{user?.email}</strong>
              <Link to="/" role="menuitem" onClick={() => setProfileOpen(false)}>Ir al sitio público</Link>
              <button type="button" role="menuitem" onClick={handleLogout}><LogOut size={15} /> Cerrar sesión</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
