import { Router } from 'express';
import { randomBytes } from 'node:crypto';
import { getPool } from '../config/db.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { cleanText, isValidPeruvianPhone, isValidPlate, isValidVehicle } from '../middleware/validation.js';

const router = Router();
const QUOTE_STATUSES = ['Pendiente', 'En revisión', 'Aprobada', 'Rechazada', 'Completada'];

async function loadQuotes(whereSql = '', params = []) {
  const [rows] = await getPool().execute(
    `SELECT q.id, q.user_id, q.cliente_nombre, q.correo, q.telefono, q.vehiculo, q.placa,
            q.subtotal, q.descuento, q.igv, q.total, q.notas, q.estado,
            DATE_FORMAT(q.fecha, '%Y-%m-%d') AS fecha
       FROM quotes q ${whereSql} ORDER BY q.created_at DESC`,
    params,
  );
  if (!rows.length) return [];
  const ids = rows.map((row) => row.id);
  const placeholders = ids.map(() => '?').join(',');
  const [itemRows] = await getPool().execute(
    `SELECT quote_id, servicio_id_snapshot, nombre, precio, cantidad FROM quote_items WHERE quote_id IN (${placeholders}) ORDER BY id`,
    ids,
  );
  const [paymentRows] = await getPool().execute(
    `SELECT quote_id, reference, status, created_at FROM payments WHERE quote_id IN (${placeholders})`,
    ids,
  );
  const paymentsByQuote = new Map(paymentRows.map((payment) => [payment.quote_id, payment]));
  const grouped = new Map();
  for (const item of itemRows) {
    const list = grouped.get(item.quote_id) || [];
    list.push({
      servicioId: item.servicio_id_snapshot,
      nombre: item.nombre,
      precio: Number(item.precio),
      cantidad: Number(item.cantidad),
    });
    grouped.set(item.quote_id, list);
  }
  return rows.map((row) => ({
    id: row.id,
    usuarioId: row.user_id === null ? null : Number(row.user_id),
    cliente: row.cliente_nombre,
    correo: row.correo,
    telefono: row.telefono || '',
    vehiculo: row.vehiculo || '',
    placa: row.placa || '',
    items: grouped.get(row.id) || [],
    subtotal: Number(row.subtotal),
    descuento: Number(row.descuento),
    igv: Number(row.igv),
    total: Number(row.total),
    notas: row.notas || '',
    estado: row.estado,
    paymentStatus: paymentsByQuote.get(row.id)?.status || 'Pendiente',
    paymentReference: paymentsByQuote.get(row.id)?.reference || null,
    paymentDate: paymentsByQuote.get(row.id)?.created_at || null,
    fecha: row.fecha,
  }));
}

router.use(authenticate);

router.get('/', asyncHandler(async (req, res) => {
  const rows = req.user.role === 'admin'
    ? await loadQuotes()
    : await loadQuotes('WHERE q.user_id = ?', [req.user.id]);
  res.json(rows);
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const where = req.user.role === 'admin' ? 'WHERE q.id = ?' : 'WHERE q.id = ? AND q.user_id = ?';
  const params = req.user.role === 'admin' ? [req.params.id] : [req.params.id, req.user.id];
  const rows = await loadQuotes(where, params);
  if (!rows[0]) return res.status(404).json({ message: 'Cotización no encontrada.' });
  res.json(rows[0]);
}));

router.post('/', authorize('client'), asyncHandler(async (req, res) => {
  const body = req.body || {};
  const vehiculo = cleanText(body.vehiculo, 120);
  const placa = cleanText(body.placa, 20).toUpperCase();
  const telefono = cleanText(body.telefono || req.user.telefono, 30);
  const notas = cleanText(body.notas, 1000);
  if (!isValidVehicle(vehiculo)) return res.status(400).json({ message: 'Indica un vehículo válido (3 a 120 caracteres; evita símbolos no permitidos).' });
  if (!isValidPeruvianPhone(telefono)) return res.status(400).json({ message: 'El teléfono debe tener exactamente 9 dígitos y comenzar por 9.' });
  if (!isValidPlate(placa)) return res.status(400).json({ message: 'La placa debe contener entre 5 y 8 caracteres alfanuméricos; puedes usar un guion.' });
  if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 15) {
    return res.status(400).json({ message: 'Agrega entre 1 y 15 servicios a la cotización.' });
  }

  const normalizedItems = body.items.map((item) => ({
    servicioId: cleanText(item?.servicioId || item?.serviceId, 32),
    cantidad: Number(item?.cantidad),
  }));
  if (normalizedItems.some((item) => !item.servicioId || !Number.isInteger(item.cantidad) || item.cantidad < 1 || item.cantidad > 20)) {
    return res.status(400).json({ message: 'Hay servicios o cantidades inválidas. Cada cantidad debe estar entre 1 y 20.' });
  }
  const quantityByService = new Map();
  for (const item of normalizedItems) quantityByService.set(item.servicioId, (quantityByService.get(item.servicioId) || 0) + item.cantidad);
  if ([...quantityByService.values()].some((quantity) => quantity > 20)) {
    return res.status(400).json({ message: 'La cantidad máxima por servicio es 20.' });
  }

  const serviceIds = [...quantityByService.keys()];
  const placeholders = serviceIds.map(() => '?').join(',');
  const [services] = await getPool().execute(
    `SELECT id, nombre, precio FROM services WHERE activo = 1 AND id IN (${placeholders})`,
    serviceIds,
  );
  if (services.length !== serviceIds.length) {
    return res.status(400).json({ message: 'Uno o más servicios ya no están disponibles. Actualiza el catálogo e inténtalo nuevamente.' });
  }
  const serviceById = new Map(services.map((service) => [service.id, service]));
  const items = [...quantityByService.entries()].map(([serviceId, cantidad]) => {
    const service = serviceById.get(serviceId);
    return { servicioId: service.id, nombre: service.nombre, precio: Number(service.precio), cantidad };
  });
  const subtotal = Number(items.reduce((sum, item) => sum + item.precio * item.cantidad, 0).toFixed(2));
  const descuento = 0;
  const igv = Number(((subtotal - descuento) * 0.18).toFixed(2));
  const total = Number((subtotal - descuento + igv).toFixed(2));
  const id = `COT-${new Date().getFullYear()}-${randomBytes(4).toString('hex').toUpperCase()}`;
  const fechaParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const fechaValues = Object.fromEntries(fechaParts.map((part) => [part.type, part.value]));
  const fecha = `${fechaValues.year}-${fechaValues.month}-${fechaValues.day}`;

  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    if (telefono) await connection.execute('UPDATE users SET telefono = ? WHERE id = ?', [telefono, req.user.id]);
    await connection.execute(
      `INSERT INTO quotes (id, user_id, cliente_nombre, correo, telefono, vehiculo, placa, subtotal, descuento, igv, total, notas, estado, fecha)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pendiente', ?)`,
      [id, req.user.id, req.user.nombre, req.user.email, telefono || null, vehiculo, placa || null, subtotal, descuento, igv, total, notas, fecha],
    );
    for (const item of items) {
      await connection.execute(
        'INSERT INTO quote_items (quote_id, service_id, servicio_id_snapshot, nombre, precio, cantidad) VALUES (?, ?, ?, ?, ?, ?)',
        [id, item.servicioId, item.servicioId, item.nombre, item.precio, item.cantidad],
      );
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  const created = await loadQuotes('WHERE q.id = ?', [id]);
  res.status(201).json(created[0]);
}));

router.patch('/:id/estado', authorize('admin'), asyncHandler(async (req, res) => {
  const estado = cleanText(req.body?.estado, 30);
  if (!QUOTE_STATUSES.includes(estado)) return res.status(400).json({ message: 'Estado de cotización no válido.' });
  const [exists] = await getPool().execute('SELECT id FROM quotes WHERE id = ? LIMIT 1', [req.params.id]);
  if (!exists[0]) return res.status(404).json({ message: 'Cotización no encontrada.' });
  const [paidRows] = await getPool().execute('SELECT id FROM payments WHERE quote_id = ? LIMIT 1', [req.params.id]);
  if (paidRows[0] && estado !== 'Completada') {
    return res.status(409).json({ message: 'La cotización ya tiene un pago registrado; solo puedes marcarla como Completada.' });
  }
  await getPool().execute('UPDATE quotes SET estado = ? WHERE id = ?', [estado, req.params.id]);
  const rows = await loadQuotes('WHERE q.id = ?', [req.params.id]);
  res.json(rows[0]);
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  const [paidRows] = await getPool().execute('SELECT id FROM payments WHERE quote_id = ? LIMIT 1', [req.params.id]);
  if (paidRows[0]) return res.status(409).json({ message: 'No se puede eliminar una cotización que ya tiene un pago registrado.' });
  let result;
  if (req.user.role === 'admin') {
    [result] = await getPool().execute('DELETE FROM quotes WHERE id = ?', [req.params.id]);
  } else {
    [result] = await getPool().execute(
      "DELETE FROM quotes WHERE id = ? AND user_id = ? AND estado = 'Pendiente'",
      [req.params.id, req.user.id],
    );
  }
  if (!result.affectedRows) return res.status(404).json({ message: 'Cotización no encontrada o no tienes permiso para eliminarla.' });
  res.status(204).end();
}));

export default router;
