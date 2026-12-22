import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, KeyRound, LockKeyhole, LogIn, ShieldCheck, Wrench } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

function getDestination(location, user) {
  const from = location.state?.from;
  if (from?.pathname) return `${from.pathname}${from.search || ''}${from.hash || ''}`;
  return user.role === 'admin' ? '/admin/dashboard' : '/';
}

export default function IniciarSesion() {
  const { user, login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to={user.role === 'admin' ? '/admin/dashboard' : '/'} replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const loggedUser = await login(form.email, form.password);
      navigate(getDestination(location, loggedUser), { replace: true });
    } catch (err) {
      setError(err.message || 'No se pudo iniciar sesión. Inténtalo nuevamente.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="auth-page page-container">
      <div className="auth-card">
        <div className="auth-icon"><LockKeyhole size={24} /></div>
        <span className="eyebrow">BIENVENIDO DE NUEVO</span>
        <h1>Inicia sesión en <em>MecánicaPro.</em></h1>
        <p className="auth-description">Ingresa a tu cuenta para solicitar y consultar tus cotizaciones.</p>
        <form className="form-stack auth-form" onSubmit={handleSubmit}>
          <label className="form-field">
            <span>Correo electrónico</span>
            <input type="email" autoComplete="username" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="nombre@correo.com" required autoFocus />
          </label>
          <label className="form-field">
            <span>Contraseña</span>
            <input type="password" autoComplete="current-password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="Escribe tu contraseña" required />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary button-large auth-submit" type="submit" disabled={loading}>
            <LogIn size={17} /> {loading ? 'Validando...' : 'Iniciar sesión'} <ArrowRight size={17} />
          </button>
        </form>
        <div className="auth-security-note"><ShieldCheck size={17} /><span>El acceso al panel y a tus solicitudes se controla según el tipo de cuenta.</span></div>
        <p className="auth-switch">¿Todavía no tienes una cuenta? <Link to="/registrarse">Regístrate</Link></p>
        <Link to="/" className="auth-back"><Wrench size={14} /> Volver al sitio público</Link>
      </div>
      <aside className="auth-side-note"><span><KeyRound size={18} /></span><div><strong>Acceso administrativo</strong><p>El panel del taller solo admite las credenciales administrativas configuradas para MecánicaPro. El formulario público no crea cuentas de administrador.</p></div></aside>
    </section>
  );
}
