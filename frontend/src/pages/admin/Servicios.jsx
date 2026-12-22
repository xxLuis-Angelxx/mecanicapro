import { useMemo, useState } from 'react';
import { Plus, Search, Pencil, Power, Wrench, X, Clock3, CheckCircle2, Filter, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext.jsx';
import PageTitle from '../../components/shared/PageTitle.jsx';
import { isValidServicePrice } from '../../utils/validation.js';

const emptyForm = { nombre: '', categoria: 'Mantenimiento', descripcion: '', precio: '', duracion: '60 min', activo: true };
const money = (value) => new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(Number(value || 0));
const categories = ['Mantenimiento', 'Diagnóstico', 'Frenos', 'Electricidad', 'Llantas y dirección', 'Motor', 'Otro'];

export default function Servicios() {
  const { servicios, addService, updateService, toggleService, deleteService } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('todos');
  const [categoryFilter, setCategoryFilter] = useState('todas');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const filtered = useMemo(() => servicios.filter((s) => {
    const matchesText = `${s.nombre} ${s.descripcion} ${s.categoria}`.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'todos' || (statusFilter === 'activos' ? s.activo : !s.activo);
    const matchesCategory = categoryFilter === 'todas' || s.categoria === categoryFilter;
    return matchesText && matchesStatus && matchesCategory;
  }), [servicios, search, statusFilter, categoryFilter]);

  function openCreate() { setEditingId(null); setForm(emptyForm); setError(''); setModalOpen(true); }
  function openEdit(service) { setEditingId(service.id); setForm({ ...service, precio: String(service.precio) }); setError(''); setModalOpen(true); }
  function closeModal() { setModalOpen(false); setError(''); }
  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (form.nombre.trim().length < 3 || form.nombre.trim().length > 120) { setError('El nombre del servicio debe tener entre 3 y 120 caracteres.'); return; }
    if (form.categoria.trim().length < 2 || form.categoria.trim().length > 80) { setError('La categoría debe tener entre 2 y 80 caracteres.'); return; }
    if (form.descripcion.trim().length > 600 || form.duracion.trim().length > 60) { setError('La descripción admite 600 caracteres y la duración 60.'); return; }
    if (!isValidServicePrice(form.precio)) { setError('Ingresa un precio entre S/ 0 y S/ 10 000 000, con máximo 2 decimales.'); return; }
    const payload = { ...form, nombre: form.nombre.trim(), descripcion: form.descripcion.trim(), precio: Number(form.precio), activo: Boolean(form.activo) };
    try {
      if (editingId) await updateService(editingId, payload); else await addService(payload);
      setModalOpen(false);
      setNotice(editingId ? 'Servicio actualizado correctamente.' : 'Servicio creado correctamente.');
      window.setTimeout(() => setNotice(''), 3000);
    } catch (err) {
      setError(err.message || 'No se pudo guardar el servicio.');
    }
  }

  async function handleToggle(service) {
    try {
      await toggleService(service.id);
    } catch (err) {
      setNotice(err.message || 'No se pudo cambiar el estado del servicio.');
    }
  }

  async function handleDelete(service) {
    if (!window.confirm(`¿Eliminar definitivamente el servicio \"${service.nombre}\"? Los ítems de cotizaciones anteriores conservarán su descripción y precio.`)) return;
    try {
      await deleteService(service.id);
      setNotice('Servicio eliminado correctamente.');
    } catch (err) {
      setNotice(err.message || 'No se pudo eliminar el servicio.');
    }
  }

  return <div className="admin-page"><PageTitle eyebrow="CATÁLOGO DEL TALLER" title="Servicios" description="Crea y administra los trabajos disponibles para tus clientes." action={<button className="button button-primary" onClick={openCreate} type="button"><Plus size={17} /> Nuevo servicio</button>} />
    <div className="services-summary"><div><span className="summary-dot dot-green" /><span>Activos</span><strong>{servicios.filter((s) => s.activo).length}</strong></div><div><span className="summary-dot dot-gray" /><span>Inactivos</span><strong>{servicios.filter((s) => !s.activo).length}</strong></div><div><span className="summary-dot dot-teal" /><span>Total de servicios</span><strong>{servicios.length}</strong></div></div>
    {notice && <div className="inline-notice"><CheckCircle2 size={17} />{notice}</div>}
    <section className="panel-card services-panel"><div className="filter-toolbar"><div className="search-field"><Search size={18} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar servicio..." aria-label="Buscar servicio" /></div><div className="filter-controls"><label className="select-with-icon"><Filter size={16} /><select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} aria-label="Filtrar por categoría"><option value="todas">Todas las categorías</option>{categories.map((c) => <option key={c} value={c}>{c}</option>)}</select></label><select className="plain-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filtrar por estado"><option value="todos">Todos los estados</option><option value="activos">Activos</option><option value="inactivos">Inactivos</option></select></div></div>
      <div className="services-list-head"><span>{filtered.length} servicio(s)</span><span>Precio referencial · Soles peruanos (S/)</span></div>
      <div className="service-admin-list">{filtered.map((service) => <article className={`service-admin-row${!service.activo ? ' service-disabled' : ''}`} key={service.id}><span className="service-admin-icon"><Wrench size={21} /></span><div className="service-admin-info"><div className="service-admin-name"><h3>{service.nombre}</h3><span className={`service-state-pill ${service.activo ? 'is-active' : 'is-inactive'}`}><i />{service.activo ? 'Activo' : 'Inactivo'}</span></div><p>{service.descripcion || 'Sin descripción.'}</p><div className="service-admin-meta"><span>{service.categoria}</span><span><Clock3 size={13} />{service.duracion || 'Por definir'}</span><small>ID: {service.id}</small></div></div><div className="service-admin-price"><strong>{money(service.precio)}</strong><small>por servicio</small></div><div className="service-admin-actions"><button className="icon-button table-icon" type="button" title="Editar servicio" aria-label={`Editar ${service.nombre}`} onClick={() => openEdit(service)}><Pencil size={16} /></button><button className={`icon-button table-icon ${service.activo ? 'deactivate-icon' : 'activate-icon'}`} type="button" title={service.activo ? 'Desactivar servicio' : 'Activar servicio'} aria-label={service.activo ? `Desactivar ${service.nombre}` : `Activar ${service.nombre}`} onClick={() => handleToggle(service)}><Power size={16} /></button><button className="icon-button table-icon client-delete" type="button" title="Eliminar servicio" aria-label={`Eliminar ${service.nombre}`} onClick={() => handleDelete(service)}><Trash2 size={16} /></button></div></article>)}
      {filtered.length === 0 && <div className="empty-state"><Search size={25} /><strong>No encontramos servicios</strong><p>Prueba con otro término o cambia los filtros.</p><button type="button" className="button button-outline" onClick={() => { setSearch(''); setStatusFilter('todos'); setCategoryFilter('todas'); }}>Limpiar filtros</button></div>}</div>
    </section>
    {modalOpen && <div className="modal-overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) closeModal(); }}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="service-modal-title"><div className="modal-heading"><div><span className="eyebrow">CATÁLOGO</span><h2 id="service-modal-title">{editingId ? 'Editar servicio' : 'Crear servicio'}</h2><p>Completa los datos que verá el cliente.</p></div><button type="button" className="icon-button" onClick={closeModal} aria-label="Cerrar"><X size={20} /></button></div><form onSubmit={handleSubmit} className="form-stack"><label className="form-field"><span>Nombre del servicio *</span><input value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} placeholder="Ej. Mantenimiento preventivo" minLength={3} maxLength={120} required autoFocus /></label><div className="form-grid-two"><label className="form-field"><span>Categoría *</span><select value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })}>{categories.map((c) => <option key={c}>{c}</option>)}</select></label><label className="form-field"><span>Precio (S/) *</span><input type="number" min="0" max="10000000" step="0.01" value={form.precio} onChange={(e) => setForm({ ...form, precio: e.target.value })} placeholder="0.00" /></label></div><label className="form-field"><span>Duración estimada</span><input value={form.duracion} onChange={(e) => setForm({ ...form, duracion: e.target.value })} placeholder="Ej. 60 min" maxLength={60} /></label><label className="form-field"><span>Descripción</span><textarea rows="3" value={form.descripcion} maxLength={600} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} placeholder="Describe brevemente el trabajo incluido." /></label><label className="checkbox-field"><input type="checkbox" checked={Boolean(form.activo)} onChange={(e) => setForm({ ...form, activo: e.target.checked })} /><span>Disponible en el catálogo del cliente</span></label>{error && <p className="form-error">{error}</p>}<div className="modal-actions"><button type="button" className="button button-outline" onClick={closeModal}>Cancelar</button><button type="submit" className="button button-primary">{editingId ? 'Guardar cambios' : 'Crear servicio'}</button></div></form></section></div>}
  </div>;
}
