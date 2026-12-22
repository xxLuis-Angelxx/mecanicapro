import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ArrowUpRight, LogOut, Menu, ShieldCheck, UserRound, Wrench } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';

export default function UserNavbar() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const navItems = [
    { to: '/', label: 'Inicio', end: true },
    { to: '/servicios', label: 'Servicios' },
    ...(user?.role === 'client' ? [{ to: '/mis-cotizaciones', label: 'Mis cotizaciones' }] : []),
  ];

  function closeMenu() { setOpen(false); }
  function handleLogout() {
    logout();
    closeMenu();
    navigate('/', { replace: true });
  }

  return (
    <header className="user-navbar">
      <div className="user-nav-inner page-container">
        <Link className="user-brand" to="/" onClick={closeMenu}>
          <span className="user-brand-mark"><Wrench size={21} /></span>
          <span>Mecánica<span>Pro</span><small>SERVICIO AUTOMOTRIZ</small></span>
        </Link>
        <button className="mobile-menu-button" onClick={() => setOpen((value) => !value)} aria-label={open ? 'Cerrar menú' : 'Abrir menú'} aria-expanded={open} type="button"><Menu size={23} /></button>
        <nav className={`user-nav-links${open ? ' open' : ''}`} aria-label="Navegación principal">
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} onClick={closeMenu} className={({ isActive }) => `user-nav-link${isActive ? ' active' : ''}`}>
              {item.label}
            </NavLink>
          ))}
          <Link className="button button-primary nav-cta" to={user?.role === 'admin' ? '/admin/dashboard' : '/solicitar-cotizacion'} onClick={closeMenu}>
            {user?.role === 'admin' ? 'Panel admin' : 'Solicitar cotización'} <ArrowUpRight size={16} />
          </Link>
          {user ? (
            <div className="user-nav-auth-actions logged-in-actions">
              <span className="user-nav-user" title={user.email}><UserRound size={16} /><span>{user.nombre || user.email}</span></span>
              {user.role === 'admin' && <Link to="/admin/dashboard" className="button button-outline nav-auth-button" onClick={closeMenu}><ShieldCheck size={15} /> Administración</Link>}
              <button type="button" className="button button-outline nav-auth-button" onClick={handleLogout}><LogOut size={15} /> Cerrar sesión</button>
            </div>
          ) : (
            <div className="user-nav-auth-actions">
              <Link className="button button-outline nav-auth-button" to="/iniciar-sesion" onClick={closeMenu}>Iniciar sesión</Link>
              <Link className="button button-primary nav-auth-button" to="/registrarse" onClick={closeMenu}>Registrarse</Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
