const statusClass = {
  'Pendiente': 'status-pending',
  'En revisión': 'status-review',
  'Aprobada': 'status-approved',
  'Rechazada': 'status-rejected',
  'Completada': 'status-completed',
};

export default function StatusBadge({ status }) {
  return <span className={`status-badge ${statusClass[status] || 'status-pending'}`}><i />{status || 'Pendiente'}</span>;
}
