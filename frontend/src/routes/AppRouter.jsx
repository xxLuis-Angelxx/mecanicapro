import { Navigate, Route, Routes, Link } from 'react-router-dom';
import { ArrowLeft, Wrench } from 'lucide-react';
import AdminLayout from '../layouts/AdminLayout.jsx';
import UserLayout from '../layouts/UserLayout.jsx';
import ProtectedRoute from '../components/shared/ProtectedRoute.jsx';
import Dashboard from '../pages/admin/Dashboard.jsx';
import Servicios from '../pages/admin/Servicios.jsx';
import Cotizaciones from '../pages/admin/Cotizaciones.jsx';
import Clientes from '../pages/admin/Clientes.jsx';
import Inicio from '../pages/user/Inicio.jsx';
import CatalogoServicios from '../pages/user/CatalogoServicios.jsx';
import SolicitarCotizacion from '../pages/user/SolicitarCotizacion.jsx';
import MisCotizaciones from '../pages/user/MisCotizaciones.jsx';
import IniciarSesion from '../pages/user/IniciarSesion.jsx';
import Registrarse from '../pages/user/Registrarse.jsx';

function NotFound() {
  return <div className="not-found"><span><Wrench size={25} /></span><h1>Esta página no está en el mapa</h1><p>La dirección puede haber cambiado o no existir.</p><Link to="/" className="button button-primary"><ArrowLeft size={16} /> Volver al inicio</Link></div>;
}

export default function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<UserLayout />}>
        <Route index element={<Inicio />} />
        <Route path="servicios" element={<CatalogoServicios />} />
        <Route path="iniciar-sesion" element={<IniciarSesion />} />
        <Route path="registrarse" element={<Registrarse />} />
        {/* Alias cortos para que también funcionen enlaces /login y /registro. */}
        <Route path="login" element={<Navigate to="/iniciar-sesion" replace />} />
        <Route path="registro" element={<Navigate to="/registrarse" replace />} />

        <Route element={<ProtectedRoute roles={['client']} />}>
          <Route path="solicitar-cotizacion" element={<SolicitarCotizacion />} />
          <Route path="mis-cotizaciones" element={<MisCotizaciones />} />
        </Route>
      </Route>

      {/* Toda la zona administrativa requiere una sesión con rol admin. */}
      <Route element={<ProtectedRoute roles={['admin']} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="servicios" element={<Servicios />} />
          <Route path="cotizaciones" element={<Cotizaciones />} />
          <Route path="clientes" element={<Clientes />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
