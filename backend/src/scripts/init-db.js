import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { initialServices, initialQuotes } from '../data/initialData.js';
import { getPool, closePool } from '../config/db.js';

const envPath = fileURLToPath(new URL('../../.env', import.meta.url));
dotenv.config({ path: envPath });

function validateEnvironment() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('Configura JWT_SECRET (mínimo 32 caracteres) en backend/.env.');
  }
  if (!process.env.ADMIN_EMAIL || !/^\S+@\S+\.\S+$/.test(process.env.ADMIN_EMAIL)) {
    throw new Error('Configura ADMIN_EMAIL con un correo válido en backend/.env.');
  }
  if (!process.env.ADMIN_PASSWORD || Buffer.byteLength(process.env.ADMIN_PASSWORD, 'utf8') < 12 || Buffer.byteLength(process.env.ADMIN_PASSWORD, 'utf8') > 72) {
    throw new Error('ADMIN_PASSWORD debe tener entre 12 y 72 bytes en backend/.env.');
  }
}



async function seedServices(pool) {
  for (const service of initialServices) {
    await pool.execute(
      `INSERT IGNORE INTO services (id, nombre, categoria, descripcion, precio, duracion, activo)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [service.id, service.nombre, service.categoria, service.descripcion || '', service.precio, service.duracion || '', service.activo ? 1 : 0],
    );
  }
}

async function seedDemoQuotes(pool) {
  const [rows] = await pool.query('SELECT COUNT(*) AS total FROM quotes');
  if (Number(rows[0].total) > 0) return;

  for (const quote of initialQuotes) {
    await pool.execute(
      `INSERT IGNORE INTO quotes
       (id, user_id, cliente_nombre, correo, telefono, vehiculo, placa, subtotal, descuento, igv, total, notas, estado, fecha)
       VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [quote.id, quote.cliente, quote.correo, quote.telefono || '', quote.vehiculo || '', quote.placa || '', quote.subtotal, quote.descuento || 0, quote.igv, quote.total, quote.notas || '', quote.estado, quote.fecha],
    );
    for (const item of quote.items || []) {
      await pool.execute(
        `INSERT INTO quote_items (quote_id, service_id, servicio_id_snapshot, nombre, precio, cantidad)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [quote.id, item.servicioId || null, item.servicioId || 'LEGACY', item.nombre, item.precio, item.cantidad],
      );
    }
  }
}

async function seedAdmin(pool) {
  const nombre = String(process.env.ADMIN_NAME || 'Administrador').trim();
  const email = String(process.env.ADMIN_EMAIL).trim().toLowerCase();
  const passwordHash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
  await pool.execute(
    `INSERT INTO users (nombre, email, password_hash, \`role\`, activo)
     VALUES (?, ?, ?, 'admin', 1)
     ON DUPLICATE KEY UPDATE nombre = VALUES(nombre), \`role\` = 'admin', activo = 1`,
    [nombre || 'Administrador', email, passwordHash],
  );
  if (String(process.env.ADMIN_RESET_PASSWORD || '').toLowerCase() === 'true') {
    await pool.execute('UPDATE users SET password_hash = ? WHERE email = ?', [passwordHash, email]);
    console.log('La contraseña administrativa se restableció según ADMIN_RESET_PASSWORD=true.');
  }
}

async function main() {
  validateEnvironment();
  const pool = getPool();
  await pool.query('SELECT 1');
  await seedServices(pool);
  await seedDemoQuotes(pool);
  await seedAdmin(pool);
  const [counts] = await pool.query(`
    SELECT
      (SELECT COUNT(*) FROM users) AS usuarios,
      (SELECT COUNT(*) FROM services) AS servicios,
      (SELECT COUNT(*) FROM quotes) AS cotizaciones
  `);
  console.log('Base de datos MecánicaPro inicializada correctamente.');
  console.log(`Usuarios: ${counts[0].usuarios} | Servicios: ${counts[0].servicios} | Cotizaciones: ${counts[0].cotizaciones}`);
  console.log(`Administrador: ${String(process.env.ADMIN_EMAIL).trim().toLowerCase()}`);
}

main()
  .catch((error) => {
    console.error('No se pudo inicializar MySQL:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closePool();
  });
