import jwt from 'jsonwebtoken';
import { getPool } from '../config/db.js';

function getJwtSecret() {
  const secret = process.env.JWT_SECRET || '';
  if (secret.length < 32) {
    throw new Error('JWT_SECRET debe tener al menos 32 caracteres. Configura backend/.env.');
  }
  return secret;
}

async function loadUserFromToken(token) {
  const payload = jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'], issuer: 'mecanicapro-api', audience: 'mecanicapro-web' });
  if (!payload.sub) return null;
  const [rows] = await getPool().execute(
    'SELECT id, nombre, email, telefono, `role`, activo, created_at FROM users WHERE id = ? LIMIT 1',
    [payload.sub],
  );
  const user = rows[0];
  if (!user || !user.activo) return null;
  return {
    id: Number(user.id),
    nombre: user.nombre,
    email: user.email,
    telefono: user.telefono || '',
    role: user.role,
    createdAt: user.created_at,
  };
}

export async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) {
      return res.status(401).json({ message: 'Debes iniciar sesión para continuar.' });
    }
    const user = await loadUserFromToken(token);
    if (!user) return res.status(401).json({ message: 'La sesión no es válida o la cuenta está desactivada.' });
    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'La sesión expiró. Inicia sesión nuevamente.' });
    }
    next(error);
  }
}

export async function optionalAuthenticate(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header) return next();
  return authenticate(req, res, next);
}

export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ message: 'Debes iniciar sesión.' });
    if (!roles.includes(req.user.role)) return res.status(403).json({ message: 'No tienes permisos para realizar esta acción.' });
    next();
  };
}
