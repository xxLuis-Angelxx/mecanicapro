import { Router } from 'express';
import { randomBytes } from 'node:crypto';
import { getPool } from '../config/db.js';
import { authenticate, authorize, optionalAuthenticate } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { cleanText, isValidPrice, toBoolean } from '../middleware/validation.js';

const router = Router();

function toService(row) {
  return {
    id: row.id,
    nombre: row.nombre,
    categoria: row.categoria,
    descripcion: row.descripcion || '',
    precio: Number(row.precio),
    duracion: row.duracion || '',
    activo: Boolean(row.activo),
  };
}

router.get('/', optionalAuthenticate, asyncHandler(async (req, res) => {
  const [rows] = req.user?.role === 'admin'
    ? await getPool().query('SELECT id, nombre, categoria, descripcion, precio, duracion, activo FROM services ORDER BY created_at DESC, nombre ASC')
    : await getPool().query('SELECT id, nombre, categoria, descripcion, precio, duracion, activo FROM services WHERE activo = 1 ORDER BY nombre ASC');
  res.json(rows.map(toService));
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const [rows] = await getPool().execute(
    'SELECT id, nombre, categoria, descripcion, precio, duracion, activo FROM services WHERE id = ? LIMIT 1',
    [req.params.id],
  );
  if (!rows[0] || !rows[0].activo) return res.status(404).json({ message: 'Servicio no encontrado.' });
  res.json(toService(rows[0]));
}));

router.post('/', authenticate, authorize('admin'), asyncHandler(async (req, res) => {
  const body = req.body || {};
  const rawNombre = String(body.nombre ?? '').trim();
  const rawCategoria = String(body.categoria ?? '').trim();
  const rawDescripcion = String(body.descripcion ?? '').trim();
  const rawDuracion = String(body.duracion ?? '').trim();
  const nombre = cleanText(rawNombre, 120);
  const categoria = cleanText(rawCategoria, 80);
  const descripcion = cleanText(rawDescripcion, 600);
  const duracion = cleanText(rawDuracion, 60);
  const precio = Number(body.precio);
  if (rawNombre.length < 3 || rawNombre.length > 120 || rawCategoria.length < 2 || rawCategoria.length > 80
      || rawDescripcion.length > 600 || rawDuracion.length > 60 || !isValidPrice(body.precio)) {
    return res.status(400).json({ message: 'Revisa el nombre (3 a 120 caracteres), categoría (2 a 80), descripción (máximo 600), duración (máximo 60) y precio (hasta 2 decimales y máximo S/ 10 000 000).' });
  }
  const id = `SRV-${randomBytes(5).toString('hex').toUpperCase()}`;
  await getPool().execute(
    'INSERT INTO services (id, nombre, categoria, descripcion, precio, duracion, activo) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [id, nombre, categoria, descripcion, precio, duracion, toBoolean(body.activo, true) ? 1 : 0],
  );
  res.status(201).json({ id, nombre, categoria, descripcion, precio, duracion, activo: toBoolean(body.activo, true) });
}));

router.put('/:id', authenticate, authorize('admin'), asyncHandler(async (req, res) => {
  const [rows] = await getPool().execute('SELECT * FROM services WHERE id = ? LIMIT 1', [req.params.id]);
  if (!rows[0]) return res.status(404).json({ message: 'Servicio no encontrado.' });
  const current = toService(rows[0]);
  const body = req.body || {};
  const rawNombre = body.nombre === undefined ? current.nombre : String(body.nombre ?? '').trim();
  const rawCategoria = body.categoria === undefined ? current.categoria : String(body.categoria ?? '').trim();
  const rawDescripcion = body.descripcion === undefined ? current.descripcion : String(body.descripcion ?? '').trim();
  const rawDuracion = body.duracion === undefined ? current.duracion : String(body.duracion ?? '').trim();
  const next = {
    nombre: cleanText(rawNombre, 120),
    categoria: cleanText(rawCategoria, 80),
    descripcion: cleanText(rawDescripcion, 600),
    duracion: cleanText(rawDuracion, 60),
    precio: body.precio === undefined ? current.precio : Number(body.precio),
    activo: body.activo === undefined ? current.activo : toBoolean(body.activo),
  };
  if (rawNombre.length < 3 || rawNombre.length > 120 || rawCategoria.length < 2 || rawCategoria.length > 80
      || rawDescripcion.length > 600 || rawDuracion.length > 60
      || !(body.precio === undefined ? isValidPrice(next.precio) : isValidPrice(body.precio))) {
    return res.status(400).json({ message: 'Revisa los límites de nombre, categoría, descripción, duración y precio del servicio.' });
  }
  await getPool().execute(
    'UPDATE services SET nombre = ?, categoria = ?, descripcion = ?, precio = ?, duracion = ?, activo = ? WHERE id = ?',
    [next.nombre, next.categoria, next.descripcion, next.precio, next.duracion, next.activo ? 1 : 0, req.params.id],
  );
  res.json({ id: req.params.id, ...next });
}));

router.delete('/:id', authenticate, authorize('admin'), asyncHandler(async (req, res) => {
  const [result] = await getPool().execute('DELETE FROM services WHERE id = ?', [req.params.id]);
  if (!result.affectedRows) return res.status(404).json({ message: 'Servicio no encontrado.' });
  res.status(204).end();
}));

export default router;
