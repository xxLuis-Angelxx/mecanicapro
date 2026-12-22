import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, CarFront, ClipboardList, UserRound, Plus, Minus, Trash2, ShieldCheck, Info } from 'lucide-react';
import { useApp } from '../../context/AppContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { isValidEmail, isValidPeruvianPhone, isValidPlate, isValidVehicle } from '../../utils/validation.js';

const money = (value) => new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(Number(value || 0));
const initialForm = { cliente: '', correo: '', telefono: '', vehiculo: '', placa: '', notas: '' };

export default function SolicitarCotizacion() {
  const { servicios, addQuote } = useApp();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const availableServices = servicios.filter((s) => s.activo);
  const requestedService = searchParams.get('servicio');
  const [form, setForm] = useState(() => ({ ...initialForm, cliente: user?.nombre || '', correo: user?.email || '', telefono: user?.telefono || '' }));
  const [items, setItems] = useState(() => {
    const found = availableServices.find((s) => s.id === requestedService);
    return found ? [{ servicioId: found.id, nombre: found.nombre, precio: Number(found.precio), cantidad: 1 }] : [];
  });
  const [serviceToAdd, setServiceToAdd] = useState(availableServices.find((s) => s.id !== requestedService)?.id || '');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [createdId, setCreatedId] = useState('');
  const [saving, setSaving] = useState(false);
  const subtotal = useMemo(() => items.reduce((sum, item) => sum + Number(item.precio) * Number(item.cantidad), 0), [items]);
  const igv = subtotal * 0.18;
  const total = subtotal + igv;

  function addItem() {
    const found = availableServices.find((service) => service.id === serviceToAdd);
    if (!found) return;
    setItems((prev) => {
      const existing = prev.find((item) => item.servicioId === found.id);
      if (existing) return prev.map((item) => item.servicioId === found.id ? { ...item, cantidad: Math.min(20, item.cantidad + 1) } : item);
      if (prev.length >= 15) { setError('Puedes agregar como máximo 15 servicios diferentes.'); return prev; }
      return [...prev, { servicioId: found.id, nombre: found.nombre, precio: Number(found.precio), cantidad: 1 }];
    });
  }
  function updateQuantity(serviceId, amount) {
    setItems((prev) => prev.map((item) => item.servicioId === serviceId ? { ...item, cantidad: Math.max(1, Math.min(20, item.cantidad + amount)) } : item));
  }
  function removeItem(serviceId) { setItems((prev) => prev.filter((item) => item.servicioId !== serviceId)); }
  async function handleSubmit(event) {
    event.preventDefault();
    if (!form.cliente.trim() || !form.correo.trim() || !form.telefono.trim() || !form.vehiculo.trim()) { setError('Completa los datos obligatorios marcados con *.'); return; }
    if (!isValidEmail(form.correo)) { setError('Escribe un correo electrónico válido.'); return; }
    if (!isValidPeruvianPhone(form.telefono)) { setError('El teléfono debe tener exactamente 9 dígitos y comenzar por 9.'); return; }
    if (!isValidVehicle(form.vehiculo)) { setError('Indica un vehículo válido (3 a 120 caracteres).'); return; }
    if (!isValidPlate(form.placa)) { setError('La placa debe tener entre 5 y 8 caracteres alfanuméricos; puedes usar un guion.'); return; }
    if (!items.length) { setError('Agrega al menos un servicio a la solicitud.'); return; }
    setSaving(true);
    try {
      const quote = await addQuote({ ...form, usuarioId: user.id, cliente: user.nombre, correo: user.email, telefono: form.telefono.trim(), vehiculo: form.vehiculo.trim(), placa: form.placa.trim().toUpperCase(), items, subtotal, descuento: 0, igv, total, notas: form.notas.trim() });
      setCreatedId(quote.id); setDone(true); setError('');
    } catch (err) { setError(err.message || 'No se pudo registrar la solicitud.'); }
    finally { setSaving(false); }
  }

  if (done) return <section className="request-success page-container"><div className="success-orbit"><CheckCircle2 size={42} /></div><span className="eyebrow">SOLICITUD REGISTRADA</span><h1>¡Gracias por confiar<br />en <em>MecánicaPro!</em></h1><p>Tu solicitud quedó registrada en la base de datos del taller. Guarda el código para encontrarla en el listado de cotizaciones.</p><div className="success-reference"><span>CÓDIGO DE SOLICITUD</span><strong>{createdId}</strong><small>Estado inicial: Pendiente</small></div><div className="success-actions"><Link className="button button-primary button-large" to="/mis-cotizaciones">Consultar mis cotizaciones <ArrowRight size={17} /></Link><button className="button button-outline button-large" type="button" onClick={() => { setDone(false); setForm({ ...initialForm, cliente: user?.nombre || '', correo: user?.email || '', telefono: user?.telefono || '' }); setItems([]); }}>Crear otra solicitud</button></div><p className="success-note"><Info size={15} /> La solicitud quedó registrada en el servidor de MecánicaPro.</p></section>;

  return <div className="request-page"><section className="inner-page-hero request-hero"><div className="page-container inner-hero-content"><span className="eyebrow"><ClipboardList size={14} /> SOLICITUD DE SERVICIO</span><h1>Cuéntanos qué necesita<br /><em>tu vehículo.</em></h1><p>Completa el formulario y registra los servicios que deseas cotizar.</p><Link className="back-link" to="/servicios"><ArrowLeft size={15} /> Volver al catálogo de servicios</Link></div></section><div className="page-container request-layout"><form className="request-form" onSubmit={handleSubmit} noValidate><section className="request-form-section"><div className="request-section-title"><span className="request-section-icon"><UserRound size={19} /></span><div><h2>Datos de contacto</h2><p>¿Quién solicita la cotización?</p></div><span className="required-note">* Obligatorio</span></div><div className="form-grid-two"><label className="form-field"><span>Nombre completo *</span><input value={form.cliente} readOnly autoComplete="name" aria-readonly="true" /></label><label className="form-field"><span>Correo electrónico *</span><input type="email" value={form.correo} readOnly autoComplete="email" aria-readonly="true" /></label><label className="form-field"><span>Teléfono *</span><input type="tel" value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value.replace(/\D/g, '').slice(0, 9) })} placeholder="999999999" autoComplete="tel" inputMode="numeric" maxLength={9} pattern="9[0-9]{8}" required /></label></div></section><section className="request-form-section"><div className="request-section-title"><span className="request-section-icon"><CarFront size={20} /></span><div><h2>Datos del vehículo</h2><p>Ayúdanos a identificar tu vehículo.</p></div></div><div className="form-grid-two"><label className="form-field"><span>Marca, modelo y año *</span><input value={form.vehiculo} onChange={(e) => setForm({ ...form, vehiculo: e.target.value })} placeholder="Ej. Toyota Corolla 2020" minLength={3} maxLength={120} required /></label><label className="form-field"><span>Placa</span><input value={form.placa} onChange={(e) => setForm({ ...form, placa: e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 8) })} placeholder="Ej. ABC-123" maxLength={8} /></label></div><label className="form-field"><span>Comentarios adicionales</span><textarea rows="3" value={form.notas} onChange={(e) => setForm({ ...form, notas: e.target.value.slice(0, 1000) })} maxLength={1000} placeholder="Describe los síntomas, ruidos o dudas que tengas (opcional)." /></label></section><section className="request-form-section request-services-section"><div className="request-section-title"><span className="request-section-icon"><WrenchIcon /></span><div><h2>Servicios que necesitas</h2><p>Agrega uno o varios servicios a tu cotización.</p></div></div><div className="add-service-row"><select value={serviceToAdd} onChange={(e) => setServiceToAdd(e.target.value)} aria-label="Seleccionar servicio para agregar"><option value="">Selecciona un servicio</option>{availableServices.filter((s) => !items.some((item) => item.servicioId === s.id)).map((s) => <option value={s.id} key={s.id}>{s.nombre} — {money(s.precio)}</option>)}</select><button type="button" className="button button-outline" onClick={addItem} disabled={!serviceToAdd}><Plus size={17} /> Agregar</button></div>{items.length ? <div className="request-items">{items.map((item) => <div className="request-item-row" key={item.servicioId}><div className="request-item-description"><strong>{item.nombre}</strong><small>{money(item.precio)} por servicio</small></div><div className="quantity-control"><button type="button" aria-label="Disminuir cantidad" onClick={() => item.cantidad === 1 ? removeItem(item.servicioId) : updateQuantity(item.servicioId, -1)}><Minus size={13} /></button><span>{item.cantidad}</span><button type="button" aria-label="Aumentar cantidad" onClick={() => updateQuantity(item.servicioId, 1)}><Plus size={13} /></button></div><strong className="request-item-total">{money(item.precio * item.cantidad)}</strong><button type="button" className="remove-item-button" aria-label={`Quitar ${item.nombre}`} onClick={() => removeItem(item.servicioId)}><Trash2 size={16} /></button></div>)}</div> : <div className="request-items-empty"><WrenchIcon /><strong>Aún no agregaste servicios</strong><span>Selecciona un servicio en el menú para comenzar.</span></div>}</section>{error && <div className="form-error request-error">{error}</div>}<div className="request-submit-row"><span><ShieldCheck size={17} /> Tu solicitud se enviará al servidor de MecánicaPro.</span><button className="button button-primary button-large" type="submit" disabled={saving}>{saving ? 'Enviando...' : 'Enviar solicitud'} <ArrowRight size={17} /></button></div></form><aside className="request-summary"><div className="summary-head"><span className="summary-head-icon"><ClipboardList size={20} /></span><h2>Resumen de cotización</h2><p>Importes referenciales en soles peruanos.</p></div><div className="summary-items-preview">{items.length ? items.map((item) => <div key={item.servicioId}><span>{item.nombre}<small>{item.cantidad} × {money(item.precio)}</small></span><strong>{money(item.precio * item.cantidad)}</strong></div>) : <p className="summary-no-items">Los servicios que agregues aparecerán aquí.</p>}</div><div className="summary-calculation"><div><span>Subtotal</span><strong>{money(subtotal)}</strong></div><div><span>IGV referencial (18%)</span><strong>{money(igv)}</strong></div><div className="summary-grand-total"><span>Total estimado</span><strong>{money(total)}</strong></div></div><div className="summary-disclaimer"><Info size={16} /><p>El monto es una estimación inicial. El precio final puede variar tras una evaluación técnica del vehículo.</p></div><div className="summary-mini-benefit"><ShieldCheck size={17} /><span><strong>Transparencia desde el inicio</strong><small>Revisa cada importe antes de enviar.</small></span></div></aside></div></div>;
}

function WrenchIcon() { return <ClipboardList size={19} />; }
