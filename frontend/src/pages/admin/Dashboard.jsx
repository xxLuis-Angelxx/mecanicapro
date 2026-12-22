import { Link } from 'react-router-dom';
import { ArrowUpRight, ClipboardList, Wrench, CircleDollarSign, Clock3, Plus, ChevronRight, CarFront, CheckCircle2 } from 'lucide-react';
import { useApp } from '../../context/AppContext.jsx';
import StatCard from '../../components/shared/StatCard.jsx';
import StatusBadge from '../../components/shared/StatusBadge.jsx';
import PageTitle from '../../components/shared/PageTitle.jsx';

const money = (value) => new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(Number(value || 0));
const dateLabel = (value) => value ? new Date(`${value}T12:00:00`).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export default function Dashboard() {
  const { servicios, cotizaciones } = useApp();
  const pendientes = cotizaciones.filter((q) => ['Pendiente', 'En revisión'].includes(q.estado)).length;
  const aprobadas = cotizaciones.filter((q) => ['Aprobada', 'Completada'].includes(q.estado));
  const ingresosEstimados = aprobadas.reduce((sum, quote) => sum + Number(quote.total || 0), 0);
  const recientes = [...cotizaciones].sort((a, b) => (b.fecha || '').localeCompare(a.fecha || '')).slice(0, 5);
  return <div className="admin-page">
    <div className="dashboard-welcome"><div><span className="welcome-label"><span className="live-dot" /> PANEL DEL TALLER</span><h2>Un taller organizado, <em>clientes tranquilos.</em></h2><p>Este es el resumen de la actividad registrada en MecánicaPro.</p></div><div className="welcome-art"><div className="art-ring art-ring-one" /><div className="art-ring art-ring-two" /><Wrench size={54} strokeWidth={1.2} /></div></div>
    <PageTitle eyebrow="VISTA GENERAL" title="Resumen del taller" description="Indicadores y movimientos recientes." action={<Link className="button button-primary" to="/admin/cotizaciones"><Plus size={17} /> Revisar cotizaciones</Link>} />
    <div className="stats-grid"><StatCard label="Cotizaciones registradas" value={cotizaciones.length} note="Solicitudes guardadas" icon={ClipboardList} tone="teal" /><StatCard label="Pendientes de atención" value={pendientes} note="Requieren seguimiento" icon={Clock3} tone="amber" /><StatCard label="Servicios activos" value={servicios.filter((s) => s.activo).length} note={`de ${servicios.length} en catálogo`} icon={Wrench} tone="blue" /><StatCard label="Importe aprobado" value={money(ingresosEstimados)} note="Aprobadas y completadas" icon={CircleDollarSign} tone="violet" /></div>
    <div className="dashboard-bottom-grid"><section className="panel-card recent-panel"><div className="panel-heading"><div><h3>Últimas cotizaciones</h3><p>Actividad reciente de tus clientes</p></div><Link to="/admin/cotizaciones" className="text-link">Ver todas <ArrowUpRight size={15} /></Link></div>
      {recientes.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th>COTIZACIÓN</th><th>CLIENTE / VEHÍCULO</th><th>FECHA</th><th>IMPORTE</th><th>ESTADO</th></tr></thead><tbody>{recientes.map((q) => <tr key={q.id}><td><strong className="id-text">{q.id}</strong></td><td><div className="client-cell"><span className="mini-avatar">{(q.cliente || 'C').split(' ').map((p) => p[0]).slice(0, 2).join('')}</span><span><strong>{q.cliente}</strong><small>{q.vehiculo || q.placa || 'Vehículo no indicado'}</small></span></div></td><td>{dateLabel(q.fecha)}</td><td className="amount-cell">{money(q.total)}</td><td><StatusBadge status={q.estado} /></td></tr>)}</tbody></table></div> : <div className="empty-state"><ClipboardList size={26} /><strong>Aún no hay cotizaciones</strong><p>Cuando un cliente solicite una, aparecerá aquí.</p></div>}
    </section><aside className="panel-card quick-panel"><div className="panel-heading"><div><h3>Accesos rápidos</h3><p>Continúa con una tarea</p></div></div><Link className="quick-action" to="/admin/servicios"><span className="quick-action-icon quick-teal"><Wrench size={19} /></span><span><strong>Administrar servicios</strong><small>Actualiza el catálogo del taller</small></span><ChevronRight size={17} /></Link><Link className="quick-action" to="/admin/cotizaciones"><span className="quick-action-icon quick-blue"><ClipboardList size={19} /></span><span><strong>Revisar solicitudes</strong><small>{pendientes} pendiente(s) de atención</small></span><ChevronRight size={17} /></Link><Link className="quick-action" to="/"><span className="quick-action-icon quick-violet"><CarFront size={19} /></span><span><strong>Ver portal del cliente</strong><small>Vista pública de MecánicaPro</small></span><ChevronRight size={17} /></Link><div className="quick-note"><CheckCircle2 size={17} /><span><strong>Base de datos conectada</strong><small>Los cambios se guardan en MySQL.</small></span></div></aside></div>
  </div>;
}
