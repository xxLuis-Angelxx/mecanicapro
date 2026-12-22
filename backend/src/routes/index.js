import { Router } from 'express';
import { getPool } from '../config/db.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import authRoutes from './auth.js';
import serviceRoutes from './services.js';
import clientRoutes from './clients.js';
import quoteRoutes from './quotes.js';
import paymentRoutes from './payments.js';

const router = Router();
router.get('/health', asyncHandler(async (_req, res) => {
  await getPool().query('SELECT 1');
  res.json({ ok: true, name: 'MecánicaPro API', version: '3.0.0', database: 'MySQL', connected: true });
}));
router.use('/auth', authRoutes);
router.use('/servicios', serviceRoutes);
router.use('/clientes', clientRoutes);
router.use('/cotizaciones', quoteRoutes);
router.use('/pagos', paymentRoutes);

export default router;
