import { useMemo, useState } from 'react';
import { Mail, Phone, Plus, Search, Pencil, Trash2, UserRound, Users, X, ShieldCheck, Power } from 'lucide-react';
import { useApp } from '../../context/AppContext.jsx';
import PageTitle from '../../components/shared/PageTitle.jsx';
import { isValidEmail, isValidName, isValidPeruvianPhone } from '../../utils/validation.js';

const emptyForm = { nombre: '', email: '', telefono: '', password: '', activo: true };

export default function Clientes() {
  const { clientes, addClient, updateClient, deleteClient } = useApp();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => clientes.filter((client) =>
    `${client.nombre} ${client.email || client.correo} ${client.telefono}`.toLowerCase().includes(search.toLowerCase()),
  ), [clientes, search]);

  function openCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setError('');
    setNotice('');
    setModalOpen(true);
  }

  function openEdit(client) {
    setEditingId(client.id);
    setForm({ nombre: client.nombre, email: client.email || client.correo, telefono: client.telefono || '', password: '', activo: Boolean(client.activo) });
    setError('');
    setNotice('');
    setModalOpen(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    const nombre = form.nombre.trim();
    const email = form.email.trim().toLowerCase();
    if (!isValidName(nombre)) return setError('El nombre debe tener entre 3 y 100 caracteres y contener solo letras, espacios o guiones.');
    if (!isValidEmail(email)) return setError('Escribe un correo electrónico válido.');
    if (form.telefono.trim() && !isValidPeruvianPhone(form.telefono.trim())) return setError('El teléfono debe tener exactamente 9 dígitos y comenzar por 9.');
    if (!editingId && form.password.length < 8) return setError('La contraseña inicial debe tener al menos 8 caracteres.');

    setSaving(true);
    try {
      const payload = { nombre, email, telefono: form.telefono.trim(), activo: Boolean(form.activo), role: 'client' };
      if (editingId) await updateClient(editingId, payload);
      else await addClient({ ...payload, password: form.password });
      setModalOpen(false);
      setNotice(editingId ? 'Cliente actualizado correctamente.' : 'Cuenta de cliente creada correctamente.');
    } catch (err) {
      setError(err.message || 'No se pudo guardar el cliente.');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(client) {
    try {
      await updateClient(client.id, { activo: !client.activo });
      setNotice(`Cuenta ${client.activo ? 'desactivada' : 'activada'} correctamente.`);
    } catch (err) {
      setNotice(err.message || 'No se pudo cambiar el estado del cliente.');
    }
  }

  async function handleDelete(client) {
    if (!window.confirm(`¿Eliminar definitivamente la cuenta de ${client.nombre}? Sus cotizaciones históricas se conservarán sin vínculo de usuario.`)) return;
    try {
      await deleteClient(client.id);
      setNotice('Cuenta eliminada correctamente.');
    } catch (err) {
      setNotice(err.message || 'No se pudo eliminar el cliente.');
    }
  }

  return (
    <div className="admin-page">
      <PageTitle eyebrow="GESTIÓN DE CUENTAS" title="Clientes" description="Administra las cuentas registradas en el portal de clientes." action={<button className="button button-primary" type="button" onClick={openCreate}><Plus size={17} /> Nuevo cliente</button>} />
      <div className="clients-summary"><div><Users size={19} /><span>Cuentas registradas</span><strong>{clientes.length}</strong></div><div><ShieldCheck size={19} /><span>Cuentas activas</span><strong>{clientes.filter((client) => client.activo).length}</strong></div><div><Power size={19} /><span>Cuentas desactivadas</span><strong>{clientes.filter((client) => !client.activo).length}</strong></div></div>
      {notice && <div className="inline-notice" role="status">{notice}</div>}
      <section className="panel-card clients-panel">
        <div className="filter-toolbar"><div className="search-field"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por nombre, correo o teléfono..." aria-label="Buscar cliente" /></div><span className="clients-count">{filtered.length} de {clientes.length} cliente(s)</span></div>
        {filtered.length ? <div className="table-wrap"><table className="data-table clients-table"><thead><tr><th>CLIENTE</th><th>CONTACTO</th><th>ESTADO</th><th>REGISTRO</th><th>ACCIONES</th></tr></thead><tbody>{filtered.map((client) => <tr key={client.id}><td><div className="client-cell"><span className="mini-avatar"><UserRound size={16} /></span><span><strong>{client.nombre}</strong><small>ID: {client.id}</small></span></div></td><td><div className="client-contact"><span><Mail size={14} />{client.email || client.correo}</span><span><Phone size={14} />{client.telefono || 'Sin teléfono'}</span></div></td><td><span className={`client-state-pill ${client.activo ? 'is-active' : 'is-inactive'}`}><i />{client.activo ? 'Activa' : 'Desactivada'}</span></td><td>{client.createdAt ? new Date(client.createdAt).toLocaleDateString('es-PE') : '—'}</td><td><div className="client-actions"><button type="button" className="icon-button table-icon" title="Editar cliente" aria-label={`Editar ${client.nombre}`} onClick={() => openEdit(client)}><Pencil size={16} /></button><button type="button" className="icon-button table-icon" title={client.activo ? 'Desactivar cuenta' : 'Activar cuenta'} aria-label={client.activo ? `Desactivar ${client.nombre}` : `Activar ${client.nombre}`} onClick={() => handleToggle(client)}><Power size={16} /></button><button type="button" className="icon-button table-icon client-delete" title="Eliminar cliente" aria-label={`Eliminar ${client.nombre}`} onClick={() => handleDelete(client)}><Trash2 size={16} /></button></div></td></tr>)}</tbody></table></div> : <div className="empty-state"><Users size={27} /><strong>{clientes.length ? 'No encontramos clientes' : 'Todavía no hay cuentas de cliente'}</strong><p>{clientes.length ? 'Prueba con otro término de búsqueda.' : 'Cuando alguien se registre, su cuenta aparecerá aquí.'}</p>{!clientes.length && <button type="button" className="button button-primary" onClick={openCreate}><Plus size={16} /> Crear primer cliente</button>}</div>}
      </section>

      {modalOpen && <div className="modal-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setModalOpen(false); }}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="client-modal-title"><div className="modal-heading"><div><span className="eyebrow">CUENTAS DE CLIENTE</span><h2 id="client-modal-title">{editingId ? 'Editar cliente' : 'Crear cliente'}</h2><p>{editingId ? 'Actualiza los datos de contacto y el estado de la cuenta.' : 'Crea una cuenta para que el cliente pueda iniciar sesión.'}</p></div><button type="button" className="icon-button" onClick={() => setModalOpen(false)} aria-label="Cerrar"><X size={20} /></button></div><form className="form-stack" onSubmit={handleSubmit}><label className="form-field"><span>Nombre completo *</span><input value={form.nombre} onChange={(event) => setForm({ ...form, nombre: event.target.value })} minLength={3} maxLength={100} required autoFocus /></label><label className="form-field"><span>Correo electrónico *</span><input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} maxLength={150} required /></label><label className="form-field"><span>Teléfono</span><input type="tel" inputMode="numeric" value={form.telefono} onChange={(event) => setForm({ ...form, telefono: event.target.value.replace(/\D/g, '').slice(0, 9) })} maxLength={9} pattern="9[0-9]{8}" placeholder="999999999" /></label>{!editingId && <label className="form-field"><span>Contraseña inicial * (mínimo 8 caracteres)</span><input type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} minLength={8} maxLength={72} autoComplete="new-password" required /></label>}{editingId && <label className="checkbox-field"><input type="checkbox" checked={Boolean(form.activo)} onChange={(event) => setForm({ ...form, activo: event.target.checked })} /><span>Cuenta activa</span></label>}{error && <p className="form-error" role="alert">{error}</p>}<div className="modal-actions"><button type="button" className="button button-outline" onClick={() => setModalOpen(false)}>Cancelar</button><button type="submit" className="button button-primary" disabled={saving}>{saving ? 'Guardando...' : editingId ? 'Guardar cambios' : 'Crear cuenta'}</button></div></form></section></div>}
    </div>
  );
}
