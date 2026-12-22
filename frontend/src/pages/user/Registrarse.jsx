import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, UserPlus, UserRound, Wrench } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { isValidEmail, isValidName, isValidPeruvianPhone } from '../../utils/validation.js';

export default function Registrarse() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ nombre: '', email: '', telefono: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to={user.role === 'admin' ? '/admin/dashboard' : '/'} replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    if (!isValidName(form.nombre)) {
      setError('El nombre debe tener entre 3 y 100 caracteres y contener solo letras, espacios o guiones.');
      return;
    }
    if (!isValidEmail(form.email)) {
      setError('Escribe un correo electrónico válido.');
      return;
    }
    if (!isValidPeruvianPhone(form.telefono)) {
      setError('El teléfono debe tener exactamente 9 dígitos y comenzar por 9.');
      return;
    }
    if (form.password.length < 8 || new TextEncoder().encode(form.password).length > 72) {
      setError('La contraseña debe tener entre 8 y 72 bytes.');
      return;
    }

    setLoading(true);
    try {
      await register({ nombre: form.nombre.trim(), email: form.email.trim().toLowerCase(), telefono: form.telefono, password: form.password });
      navigate('/mis-cotizaciones', { replace: true });
    } catch (err) {
      setError(err.message || 'No se pudo crear la cuenta. Inténtalo nuevamente.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="auth-page page-container auth-register-page">
      <div className="auth-card">
        <div className="auth-icon"><UserPlus size={24} /></div>
        <span className="eyebrow">CREA TU CUENTA</span>
        <h1>Tu taller, siempre <em>a la mano.</em></h1>
        <p className="auth-description">Regístrate para enviar solicitudes y revisar únicamente tus cotizaciones.</p>
        <form className="form-stack auth-form" onSubmit={handleSubmit}>
          <label className="form-field">
            <span>Nombre completo</span>
            <input value={form.nombre} onChange={(event) => setForm({ ...form, nombre: event.target.value })} placeholder="Ej. Andrea Pérez" autoComplete="name" minLength={3} maxLength={100} required autoFocus />
          </label>
          <label className="form-field">
            <span>Teléfono móvil (9 dígitos, inicia con 9)</span>
            <input type="tel" inputMode="numeric" value={form.telefono} onChange={(event) => setForm({ ...form, telefono: event.target.value.replace(/\D/g, '').slice(0, 9) })} placeholder="999999999" autoComplete="tel" minLength={9} maxLength={9} pattern="9[0-9]{8}" required />
          </label>
          <label className="form-field">
            <span>Correo electrónico</span>
            <input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="nombre@correo.com" autoComplete="email" maxLength={150} required />
          </label>
          <label className="form-field">
            <span>Contraseña (8 a 72 bytes)</span>
            <input type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="Crea una contraseña" autoComplete="new-password" minLength={8} maxLength={128} required />
          </label>
          <label className="form-field">
            <span>Confirmar contraseña</span>
            <input type="password" value={form.confirmPassword} onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })} placeholder="Repite la contraseña" autoComplete="new-password" minLength={8} maxLength={128} required />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary button-large auth-submit" type="submit" disabled={loading}>
            <UserPlus size={17} /> {loading ? 'Creando cuenta...' : 'Crear cuenta'} <ArrowRight size={17} />
          </button>
        </form>
        <div className="auth-security-note"><CheckCircle2 size={17} /><span>El registro crea una cuenta de cliente. No habilita el panel administrativo.</span></div>
        <p className="auth-switch">¿Ya tienes una cuenta? <Link to="/iniciar-sesion">Inicia sesión</Link></p>
        <Link to="/" className="auth-back"><Wrench size={14} /> Volver al sitio público</Link>
      </div>
      <aside className="auth-side-note"><span><UserRound size={18} /></span><div><strong>Tu historial es personal</strong><p>Las solicitudes nuevas se asocian a tu cuenta para que otro usuario registrado no vea tus cotizaciones en su historial.</p></div></aside>
    </section>
  );
}
