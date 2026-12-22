import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import api from './routes/index.js';
import { getPool } from './config/db.js';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

const app = express();
const PORT = Number(process.env.PORT) || 4000;
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',').map((origin) => origin.trim()).filter(Boolean);

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('Falta JWT_SECRET en backend/.env. Debe tener al menos 32 caracteres.');
}

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Origen no permitido por CORS.'));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json({ limit: '1mb' }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Demasiados intentos. Espera unos minutos y vuelve a intentarlo.' },
});
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
const paymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Demasiados intentos de pago. Espera unos minutos y vuelve a intentarlo.' },
});
app.use('/api/pagos/simular', paymentLimiter);

app.get('/', (_req, res) => res.json({ name: 'MecánicaPro API', version: '3.0.0', health: '/api/health' }));
app.use('/api', api);
app.use((_req, res) => res.status(404).json({ message: 'Ruta no encontrada.' }));
app.use((error, _req, res, _next) => {
  if (error.message === 'Origen no permitido por CORS.') {
    return res.status(403).json({ message: error.message });
  }
  if ([
    'ER_NO_SUCH_TABLE', 'ER_BAD_DB_ERROR', 'ER_ACCESS_DENIED_ERROR',
    'ECONNREFUSED', 'ETIMEDOUT', 'PROTOCOL_CONNECTION_LOST',
  ].includes(error.code)) {
    console.error('Error de MySQL:', error.message);
    return res.status(503).json({ message: 'No se pudo acceder a MySQL. Verifica que el servicio esté activo, los datos de backend/.env sean correctos y hayas ejecutado npm run db:init.' });
  }
  console.error(error);
  return res.status(error.status || 500).json({ message: error.status ? error.message : 'Error interno del servidor.' });
});

async function startServer() {
  try {
    await getPool().query('SELECT 1');
    await getPool().query(`
      CREATE TABLE IF NOT EXISTS payments (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        quote_id VARCHAR(64) NOT NULL,
        user_id BIGINT UNSIGNED NOT NULL,
        reference VARCHAR(48) NOT NULL,
        amount DECIMAL(12,2) NOT NULL,
        currency CHAR(3) NOT NULL DEFAULT 'PEN',
        card_brand VARCHAR(20) NOT NULL,
        card_last4 CHAR(4) NOT NULL,
        status ENUM('Pagado') NOT NULL DEFAULT 'Pagado',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_payments_quote_id (quote_id),
        UNIQUE KEY uq_payments_reference (reference),
        KEY idx_payments_user_id (user_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('Conexión a MySQL: correcta.');
    console.log('Tabla de pagos simulados: verificada.');
  } catch (error) {
    console.error('No se pudo inicializar MySQL:', error.message);
    console.error('Verifica las variables de entorno y que la base de datos y las tablas principales de MecánicaPro existan.');
    process.exit(1);
  }

  const server = app.listen(PORT, () => {
    console.log(`MecánicaPro API v3 disponible en http://localhost:${PORT}`);
  });
  process.on('SIGINT', () => server.close(() => process.exit(0)));
  process.on('SIGTERM', () => server.close(() => process.exit(0)));
}

startServer();
