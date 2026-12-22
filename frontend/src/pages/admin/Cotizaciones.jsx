
import { useMemo, useState } from 'react';
import {
  Search,
  ClipboardList,
  Eye,
  X,
  CarFront,
  UserRound,
  Phone,
  Mail,
  FileText,
  Filter,
  Check,
  XCircle,
  CreditCard,
  CalendarDays,
  Receipt
} from 'lucide-react';

import { useApp } from '../../context/AppContext.jsx';
import PageTitle from '../../components/shared/PageTitle.jsx';
import StatusBadge from '../../components/shared/StatusBadge.jsx';

const money = (value) =>
  new Intl.NumberFormat('es-PE', {
    style: 'currency',
    currency: 'PEN'
  }).format(Number(value || 0));

const statuses = [
  'Pendiente',
  'En revisión',
  'Aprobada',
  'Rechazada',
  'Completada'
];

const dateLabel = (value) =>
  value
    ? new Date(`${value}T12:00:00`).toLocaleDateString('es-PE', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      })
    : '—';

// Determina el estado de pago de la cotización.
const isPaid = (quote) =>
  String(quote.paymentStatus || '').toLowerCase() === 'pagado';

const paymentDateLabel = (value) => {
  if (!value) return 'No disponible';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return 'No disponible';

  return date.toLocaleString('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

function PaymentBadge({ paid }) {
  return (
    <span
      className={`payment-status-pill ${
        paid ? 'payment-paid' : 'payment-pending'
      }`}
    >
      <i />
      {paid ? 'Pagado' : 'Pendiente de pago'}
    </span>
  );
}

export default function Cotizaciones() {
  const {
    cotizaciones,
    updateQuoteStatus,
    deleteQuote
  } = useApp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('Todas');
  const [paymentFilter, setPaymentFilter] = useState('Todas');
  const [selected, setSelected] = useState(null);
  const [actionError, setActionError] = useState('');

  // Búsqueda y filtros de cotizaciones y pagos.
  const filtered = useMemo(() => {
    return [...cotizaciones]
      .filter((q) => {
        const haystack = `
          ${q.id}
          ${q.cliente}
          ${q.placa}
          ${q.vehiculo}
          ${q.correo}
        `.toLowerCase();

        const matchesSearch = haystack.includes(search.toLowerCase());

        const matchesStatus =
          statusFilter === 'Todas' || q.estado === statusFilter;

        const paid = isPaid(q);

        const matchesPayment =
          paymentFilter === 'Todas' ||
          (paymentFilter === 'Pagado' && paid) ||
          (paymentFilter === 'Pendiente de pago' && !paid);

        return matchesSearch && matchesStatus && matchesPayment;
      })
      .sort((a, b) =>
        (b.fecha || '').localeCompare(a.fecha || '')
      );
  }, [cotizaciones, search, statusFilter, paymentFilter]);

  // Indicadores generales.
  const pending = cotizaciones.filter((q) =>
    ['Pendiente', 'En revisión'].includes(q.estado)
  ).length;

  const accepted = cotizaciones.filter((q) =>
    ['Aprobada', 'Completada'].includes(q.estado)
  ).length;

  const total = cotizaciones.reduce(
    (sum, q) => sum + Number(q.total || 0),
    0
  );

  const paidCount = cotizaciones.filter(isPaid).length;

  const unpaidCount = cotizaciones.length - paidCount;

  const paidAmount = cotizaciones.reduce(
    (sum, q) => sum + (isPaid(q) ? Number(q.total || 0) : 0),
    0
  );

  // Cambiar estado de cotización.
  async function changeStatus(id, estado) {
    setActionError('');

    try {
      const updated = await updateQuoteStatus(id, estado);

      if (selected?.id === id && updated) {
        setSelected((previous) => ({
          ...previous,
          ...updated
        }));
      }
    } catch (error) {
      setActionError(
        error.message || 'No se pudo actualizar la cotización.'
      );
    }
  }

  // Eliminar cotización.
  async function removeSelectedQuote() {
    if (
      !selected ||
      !window.confirm(
        `¿Eliminar la cotización ${selected.id}? Esta acción no se puede deshacer.`
      )
    ) {
      return;
    }

    setActionError('');

    try {
      await deleteQuote(selected.id);
      setSelected(null);
    } catch (error) {
      setActionError(
        error.message || 'No se pudo eliminar la cotización.'
      );
    }
  }

  return (
    <div className="admin-page">

      <PageTitle
        eyebrow="ATENCIÓN AL CLIENTE"
        title="Cotizaciones"
        description="Consulta cada solicitud, supervisa los pagos y mantén informado al cliente."
      />

      {actionError && (
        <div className="form-error" role="alert">
          {actionError}
        </div>
      )}

      {/* RESUMEN GENERAL */}
      <div className="quote-summary-grid">

        <div className="quote-summary-card">
          <span className="q-summary-icon q-amber">
            <ClipboardList size={19} />
          </span>
          <div>
            <span>Total registradas</span>
            <strong>{cotizaciones.length}</strong>
          </div>
        </div>

        <div className="quote-summary-card">
          <span className="q-summary-icon q-blue">
            <Filter size={19} />
          </span>
          <div>
            <span>Por atender</span>
            <strong>{pending}</strong>
          </div>
        </div>

        <div className="quote-summary-card">
          <span className="q-summary-icon q-green">
            <Check size={19} />
          </span>
          <div>
            <span>Aprobadas / completadas</span>
            <strong>{accepted}</strong>
          </div>
        </div>

        <div className="quote-summary-card">
          <span className="q-summary-icon q-purple">
            <ClipboardList size={19} />
          </span>
          <div>
            <span>Importe solicitado</span>
            <strong>{money(total)}</strong>
          </div>
        </div>

        {/* NUEVOS INDICADORES DE PAGO */}
        <div className="quote-summary-card">
          <span className="q-summary-icon q-green">
            <CreditCard size={19} />
          </span>
          <div>
            <span>Pagos confirmados</span>
            <strong>{paidCount}</strong>
          </div>
        </div>

        <div className="quote-summary-card">
          <span className="q-summary-icon q-amber">
            <Receipt size={19} />
          </span>
          <div>
            <span>Pendientes de pago</span>
            <strong>{unpaidCount}</strong>
          </div>
        </div>

        <div className="quote-summary-card">
          <span className="q-summary-icon q-purple">
            <CreditCard size={19} />
          </span>
          <div>
            <span>Importe pagado</span>
            <strong>{money(paidAmount)}</strong>
          </div>
        </div>

      </div>

      {/* TABLA DE COTIZACIONES */}
      <section className="panel-card quote-list-panel">

        {/* BÚSQUEDA Y FILTROS */}
        <div className="filter-toolbar">

          <div className="search-field">
            <Search size={18} />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por código, cliente o placa..."
              aria-label="Buscar cotización"
            />
          </div>

          <select
            className="plain-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filtrar por estado de cotización"
          >
            <option value="Todas">Todos los estados</option>

            {statuses.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          {/* FILTRO DE PAGOS */}
          <select
            className="plain-select"
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            aria-label="Filtrar por estado de pago"
          >
            <option value="Todas">Todos los pagos</option>
            <option value="Pagado">Pagados</option>
            <option value="Pendiente de pago">Pendientes de pago</option>
          </select>

        </div>

        {/* TABLA */}
        <div className="table-wrap">

          <table className="data-table quote-table">

            <thead>
              <tr>
                <th>CÓDIGO / FECHA</th>
                <th>CLIENTE</th>
                <th>VEHÍCULO</th>
                <th>SERVICIOS</th>
                <th>TOTAL</th>
                <th>ESTADO COTIZACIÓN</th>
                <th>ESTADO DE PAGO</th>
                <th>DETALLE</th>
              </tr>
            </thead>

            <tbody>

              {filtered.map((q) => {
                const paid = isPaid(q);

                return (
                  <tr key={q.id}>

                    <td>
                      <strong className="id-text">
                        {q.id}
                      </strong>

                      <small className="table-subtext">
                        {dateLabel(q.fecha)}
                      </small>
                    </td>

                    <td>
                      <div className="table-primary-text">
                        {q.cliente}
                      </div>

                      <small className="table-subtext">
                        {q.telefono || q.correo || 'Sin contacto'}
                      </small>
                    </td>

                    <td>
                      <div className="vehicle-cell">
                        <CarFront size={16} />

                        <span>
                          {q.vehiculo || 'No indicado'}

                          <small>
                            {q.placa || 'Sin placa'}
                          </small>
                        </span>
                      </div>
                    </td>

                    <td>
                      {(q.items || []).length} ítem(s)
                    </td>

                    <td className="amount-cell">
                      {money(q.total)}
                    </td>

                    {/* ESTADO DE COTIZACIÓN */}
                    <td>
                      <select
                        className={`status-select status-select-${(
                          q.estado || 'Pendiente'
                        )
                          .toLowerCase()
                          .replaceAll(' ', '-')
                          .normalize('NFD')
                          .replace(/[\u0300-\u036f]/g, '')}`}
                        value={q.estado}
                        onChange={(e) =>
                          changeStatus(q.id, e.target.value)
                        }
                        aria-label={`Cambiar estado de ${q.id}`}
                      >
                        {statuses.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>

                    {/* ESTADO DE PAGO */}
                    <td>
                      <PaymentBadge paid={paid} />
                    </td>

                    {/* DETALLE */}
                    <td>
                      <button
                        className="icon-button table-icon"
                        title="Ver detalle"
                        aria-label={`Ver detalle de ${q.id}`}
                        type="button"
                        onClick={() => setSelected(q)}
                      >
                        <Eye size={17} />
                      </button>
                    </td>

                  </tr>
                );
              })}

            </tbody>

          </table>

        </div>

        {/* SIN RESULTADOS */}
        {filtered.length === 0 && (
          <div className="empty-state">

            <Search size={25} />

            <strong>
              No hay cotizaciones para mostrar
            </strong>

            <p>
              Prueba limpiando la búsqueda o seleccionando otros filtros.
            </p>

            <button
              type="button"
              className="button button-outline"
              onClick={() => {
                setSearch('');
                setStatusFilter('Todas');
                setPaymentFilter('Todas');
              }}
            >
              Limpiar filtros
            </button>

          </div>
        )}

        <div className="table-footnote">
          Mostrando {filtered.length} de {cotizaciones.length} cotizaciones.
          Los cambios de estado de cotización se guardan automáticamente.
        </div>

      </section>

      {/* MODAL DE DETALLE */}
      {selected && (
        <div
          className="modal-overlay"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setSelected(null);
            }
          }}
        >

          <section
            className="modal-card quote-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="quote-detail-title"
          >

            {/* ENCABEZADO */}
            <div className="modal-heading">

              <div>
                <span className="eyebrow">
                  DETALLE DE SOLICITUD
                </span>

                <h2 id="quote-detail-title">
                  {selected.id}
                </h2>

                <p>
                  Registrada el {dateLabel(selected.fecha)}
                </p>
              </div>

              <button
                type="button"
                className="icon-button"
                aria-label="Cerrar"
                onClick={() => setSelected(null)}
              >
                <X size={20} />
              </button>

            </div>

            {/* INFORMACIÓN DEL CLIENTE */}
            <div className="detail-person-grid">

              <div className="detail-info-card">
                <UserRound size={17} />

                <div>
                  <small>Cliente</small>
                  <strong>{selected.cliente}</strong>
                </div>
              </div>

              <div className="detail-info-card">
                <CarFront size={17} />

                <div>
                  <small>Vehículo</small>
                  <strong>{selected.vehiculo || 'No indicado'}</strong>
                  <span>{selected.placa || 'Sin placa'}</span>
                </div>
              </div>

              <div className="detail-info-card">
                <Phone size={17} />

                <div>
                  <small>Teléfono</small>
                  <strong>{selected.telefono || 'No indicado'}</strong>
                </div>
              </div>

              <div className="detail-info-card">
                <Mail size={17} />

                <div>
                  <small>Correo</small>
                  <strong>{selected.correo || 'No indicado'}</strong>
                </div>
              </div>

            </div>

            {/* INFORMACIÓN DEL PAGO */}
            <div
              className={`admin-payment-detail ${
                isPaid(selected)
                  ? 'payment-detail-paid'
                  : 'payment-detail-pending'
              }`}
            >

              <div className="admin-payment-heading">

                <div>
                  <span>ESTADO DEL PAGO</span>

                  <strong>
                    {isPaid(selected)
                      ? 'Pago confirmado'
                      : 'Pendiente de pago'}
                  </strong>
                </div>

                <PaymentBadge paid={isPaid(selected)} />

              </div>

              {isPaid(selected) ? (

                <div className="admin-payment-data">

                  <div>
                    <small>
                      <Receipt size={13} /> Referencia de pago
                    </small>

                    <strong>
                      {selected.paymentReference || 'No disponible'}
                    </strong>
                  </div>

                  <div>
                    <small>
                      <CalendarDays size={13} /> Fecha de pago
                    </small>

                    <strong>
                      {paymentDateLabel(selected.paymentDate)}
                    </strong>
                  </div>

                </div>

              ) : (

                <p>
                  El cliente todavía no registra un pago confirmado
                  para esta cotización.
                </p>

              )}

            </div>

            {/* SERVICIOS */}
            <h3 className="detail-section-title">
              Servicios solicitados
            </h3>

            <div className="detail-items">

              {(selected.items || []).map((item, index) => (

                <div
                  className="detail-item"
                  key={`${item.servicioId || item.nombre}-${index}`}
                >

                  <div>
                    <strong>{item.nombre}</strong>

                    <small>
                      {item.cantidad} × {money(item.precio)}
                    </small>
                  </div>

                  <strong>
                    {money(
                      Number(item.precio) * Number(item.cantidad)
                    )}
                  </strong>

                </div>

              ))}

            </div>

            {/* TOTALES */}
            <div className="detail-totals">

              <div>
                <span>Subtotal</span>
                <strong>{money(selected.subtotal)}</strong>
              </div>

              {Number(selected.descuento) > 0 && (
                <div>
                  <span>Descuento</span>
                  <strong>
                    − {money(selected.descuento)}
                  </strong>
                </div>
              )}

              <div>
                <span>IGV</span>
                <strong>{money(selected.igv)}</strong>
              </div>

              <div className="detail-total-final">
                <span>Total estimado</span>
                <strong>{money(selected.total)}</strong>
              </div>

            </div>

            {/* NOTAS */}
            {selected.notas && (
              <div className="detail-notes">

                <FileText size={17} />

                <div>
                  <strong>Comentarios del cliente</strong>
                  <p>{selected.notas}</p>
                </div>

              </div>
            )}

            {/* ESTADO DE COTIZACIÓN */}
            <label className="form-field detail-status-field">

              <span>Estado de la cotización</span>

              <select
                value={selected.estado}
                onChange={(e) =>
                  changeStatus(selected.id, e.target.value)
                }
              >
                {statuses.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

            </label>

            {/* ACCIONES */}
            <div className="modal-actions">

              <button
                type="button"
                className="button button-outline"
                onClick={() => setSelected(null)}
              >
                Cerrar
              </button>

              <button
                type="button"
                className="button button-danger-soft"
                onClick={removeSelectedQuote}
              >
                <XCircle size={16} />
                Eliminar cotización
              </button>

              <button
                type="button"
                className="button button-primary"
                onClick={() =>
                  changeStatus(selected.id, 'Aprobada')
                }
              >
                <Check size={16} />
                Aprobar cotización
              </button>

              <button
                type="button"
                className="button button-danger-soft"
                onClick={() =>
                  changeStatus(selected.id, 'Rechazada')
                }
              >
                <XCircle size={16} />
                Rechazar
              </button>

            </div>

          </section>

        </div>
      )}

    </div>
  );
}
