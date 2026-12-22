import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getPool } from '../config/db.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { cleanText, duplicateEmail, isValidEmail, isValidName, isValidPassword, isValidPeruvianPhone } from '../middleware/validation.js';

const router = Router();
const SALT_ROUNDS = 12;

function createToken(user) {
  const secret = process.env.JWT_SECRET;
  return jwt.sign({ sub: String(user.id) }, secret, {
    algorithm: 'HS256',
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
    issuer: 'mecanicapro-api',
    audience: 'mecanicapro-web',
  });
}

function publicUser(user) {
  return {
    id: Number(user.id),
    nombre: user.nombre,
    email: user.email,
    telefono: user.telefono || '',
    role: user.role,
    createdAt: user.created_at || user.createdAt || null,
  };
}

router.post('/register', asyncHandler(async (req, res) => {
  const nombre = cleanText(req.body?.nombre, 100);
  const email = cleanText(req.body?.email, 150).toLowerCase();
  const telefono = cleanText(req.body?.telefono, 30);
  const password = String(req.body?.password || '');

  if (!isValidName(nombre)) return res.status(400).json({ message: 'El nombre debe tener entre 3 y 100 caracteres y contener solo letras, espacios o guiones.' });
  if (!isValidEmail(email)) return res.status(400).json({ message: 'Ingresa un correo electrónico válido.' });
  if (!isValidPeruvianPhone(telefono)) return res.status(400).json({ message: 'El teléfono debe tener exactamente 9 dígitos y comenzar por 9.' });
  if (!isValidPassword(password)) return res.status(400).json({ message: 'La contraseña debe tener entre 8 y 72 bytes.' });

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  try {
    const [result] = await getPool().execute(
      'INSERT INTO users (nombre, email, telefono, password_hash, `role`, activo) VALUES (?, ?, ?, ?, \'client\', 1)',
      [nombre, email, telefono || null, passwordHash],
    );
    const user = { id: result.insertId, nombre, email, telefono, role: 'client' };
    const token = createToken(user);
    return res.status(201).json({ message: 'Cuenta creada correctamente.', token, user: publicUser(user) });
  } catch (error) {
    if (duplicateEmail(error)) return res.status(409).json({ message: 'Ya existe una cuenta con ese correo electrónico.' });
    throw error;
  }
}));

router.post('/login', asyncHandler(async (req, res) => {
  const email = cleanText(req.body?.email, 150).toLowerCase();
  const password = String(req.body?.password || '');
  if (!isValidEmail(email) || !password) return res.status(400).json({ message: 'Ingresa tu correo y contraseña.' });

  const [rows] = await getPool().execute(
    'SELECT id, nombre, email, telefono, password_hash, `role`, activo, created_at FROM users WHERE email = ? LIMIT 1',
    [email],
  );
  const account = rows[0];
  const validPassword = account ? await bcrypt.compare(password, account.password_hash) : false;
  if (!account || !account.activo || !validPassword) {
    return res.status(401).json({ message: 'El correo o la contraseña son incorrectos.' });
  }

  const user = publicUser(account);
  return res.json({ message: 'Sesión iniciada correctamente.', token: createToken(user), user });
}));

router.get('/me', authenticate, (req, res) => res.json({ user: req.user }));

router.put('/me', authenticate, asyncHandler(async (req, res) => {
  const nombre = cleanText(req.body?.nombre, 100);
  const email = cleanText(req.body?.email, 150).toLowerCase();
  const telefono = cleanText(req.body?.telefono, 30);
  if (!isValidName(nombre)) return res.status(400).json({ message: 'El nombre debe tener entre 3 y 100 caracteres y contener solo letras, espacios o guiones.' });
  if (!isValidEmail(email)) return res.status(400).json({ message: 'Ingresa un correo electrónico válido.' });
  if (!isValidPeruvianPhone(telefono)) return res.status(400).json({ message: 'El teléfono debe tener exactamente 9 dígitos y comenzar por 9.' });

  try {
    await getPool().execute('UPDATE users SET nombre = ?, email = ?, telefono = ? WHERE id = ?', [nombre, email, telefono || null, req.user.id]);
  } catch (error) {
    if (duplicateEmail(error)) return res.status(409).json({ message: 'Ese correo ya está registrado por otra cuenta.' });
    throw error;
  }
  const [rows] = await getPool().execute('SELECT id, nombre, email, telefono, `role`, created_at FROM users WHERE id = ?', [req.user.id]);
  return res.json({ user: publicUser(rows[0]) });
}));

export default router;
