import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { getPool } from '../config/db.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { cleanText, duplicateEmail, isValidEmail, isValidName, isValidPassword, isValidPeruvianPhone, toBoolean } from '../middleware/validation.js';

const router = Router();
const SALT_ROUNDS = 12;

function toClient(row) {
  return {
    id: Number(row.id),
    nombre: row.nombre,
    correo: row.email,
    email: row.email,
    telefono: row.telefono || '',
    role: row.role,
    activo: Boolean(row.activo),
    createdAt: row.created_at,
  };
}

router.use(authenticate);

router.get('/', authorize('admin'), asyncHandler(async (_req, res) => {
  const [rows] = await getPool().query(
    "SELECT id, nombre, email, telefono, `role`, activo, created_at FROM users WHERE `role` = 'client' ORDER BY created_at DESC",
  );
  res.json(rows.map(toClient));
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const isSelf = Number(req.params.id) === req.user.id;
  if (req.user.role !== 'admin' && !isSelf) return res.status(403).json({ message: 'No puedes consultar los datos de otro cliente.' });
  const [rows] = await getPool().execute(
    'SELECT id, nombre, email, telefono, `role`, activo, created_at FROM users WHERE id = ? LIMIT 1',
    [req.params.id],
  );
  if (!rows[0]) return res.status(404).json({ message: 'Cliente no encontrado.' });
  res.json(toClient(rows[0]));
}));

router.post('/', authorize('admin'), asyncHandler(async (req, res) => {
  const nombre = cleanText(req.body?.nombre, 100);
  const email = cleanText(req.body?.email || req.body?.correo, 150).toLowerCase();
  const telefono = cleanText(req.body?.telefono, 30);
  const password = String(req.body?.password || '');
  const role = ['client', 'admin'].includes(req.body?.role) ? req.body.role : 'client';
  if (!isValidName(nombre) || !isValidEmail(email) || !isValidPassword(password) || (telefono && !isValidPeruvianPhone(telefono))) {
    return res.status(400).json({ message: 'Revisa el nombre, correo, contraseña (8 a 72 bytes) y teléfono (9 dígitos que comiencen por 9). El teléfono puede quedar vacío.' });
  }
  const hash = await bcrypt.hash(password, SALT_ROUNDS);
  try {
    const [result] = await getPool().execute(
      'INSERT INTO users (nombre, email, telefono, password_hash, `role`, activo) VALUES (?, ?, ?, ?, ?, 1)',
      [nombre, email, telefono || null, hash, role],
    );
    const [rows] = await getPool().execute('SELECT id, nombre, email, telefono, `role`, activo, created_at FROM users WHERE id = ?', [result.insertId]);
    res.status(201).json(toClient(rows[0]));
  } catch (error) {
    if (duplicateEmail(error)) return res.status(409).json({ message: 'Ya existe una cuenta con ese correo.' });
    throw error;
  }
}));

router.put('/:id', asyncHandler(async (req, res) => {
  const isSelf = Number(req.params.id) === req.user.id;
  if (req.user.role !== 'admin' && !isSelf) return res.status(403).json({ message: 'No puedes modificar otro cliente.' });
  const [rows] = await getPool().execute('SELECT * FROM users WHERE id = ? LIMIT 1', [req.params.id]);
  if (!rows[0]) return res.status(404).json({ message: 'Cliente no encontrado.' });
  const current = rows[0];
  const nombre = req.body?.nombre === undefined ? current.nombre : cleanText(req.body.nombre, 100);
  const email = req.body?.email === undefined && req.body?.correo === undefined
    ? current.email
    : cleanText(req.body.email || req.body.correo, 150).toLowerCase();
  const telefono = req.body?.telefono === undefined ? (current.telefono || '') : cleanText(req.body.telefono, 30);
  const role = req.user.role === 'admin' && ['admin', 'client'].includes(req.body?.role) ? req.body.role : current.role;
  const activo = req.user.role === 'admin' && req.body?.activo !== undefined ? toBoolean(req.body.activo) : Boolean(current.activo);
  if (isSelf && (!activo || role !== 'admin')) return res.status(409).json({ message: 'No puedes desactivar ni cambiar el rol de la cuenta administrativa con la que has iniciado sesión.' });
  if (!isValidName(nombre) || !isValidEmail(email) || (telefono && !isValidPeruvianPhone(telefono))) return res.status(400).json({ message: 'Revisa el nombre, correo y teléfono. El teléfono debe tener 9 dígitos y comenzar por 9.' });
  try {
    await getPool().execute(
      'UPDATE users SET nombre = ?, email = ?, telefono = ?, `role` = ?, activo = ? WHERE id = ?',
      [nombre, email, telefono || null, role, activo ? 1 : 0, req.params.id],
    );
  } catch (error) {
    if (duplicateEmail(error)) return res.status(409).json({ message: 'Ese correo ya está registrado por otra cuenta.' });
    throw error;
  }
  const [updated] = await getPool().execute('SELECT id, nombre, email, telefono, `role`, activo, created_at FROM users WHERE id = ?', [req.params.id]);
  res.json(toClient(updated[0]));
}));

router.delete('/:id', authorize('admin'), asyncHandler(async (req, res) => {
  if (Number(req.params.id) === req.user.id) return res.status(409).json({ message: 'No puedes eliminar la cuenta administrativa con la que tienes iniciada sesión.' });
  const [result] = await getPool().execute('DELETE FROM users WHERE id = ?', [req.params.id]);
  if (!result.affectedRows) return res.status(404).json({ message: 'Cliente no encontrado.' });
  res.status(204).end();
}));

export default router;
