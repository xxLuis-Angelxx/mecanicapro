import { Router } from 'express';
import { randomBytes } from 'node:crypto';
import { getPool } from '../config/db.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

const router = Router();

// TARJETAS DE PRUEBA: solo existen para esta simulación local.
// Nunca usar estos datos ni este mecanismo en producción.
const TEST_CARDS = [
  {
    number: '4111111111111111',
    holder: 'LUIS',
    cvv: '123',
    expMonth: 12,
    expYear: 2030,
    brand: 'VISA',
  },
  {
    number: '5555555555554444',
    holder: 'ANGEL',
    cvv: '456',
    expMonth: 11,
    expYear: 2031,
    brand: 'MASTERCARD',
  },
];

function digits(value) {
  return String(value ?? '').replace(/\D/g, '');
}

function passesLuhn(number) {
  let sum = 0;
  let shouldDouble = false;
  for (let index = number.length - 1; index >= 0; index -= 1) {
    let digit = Number(number[index]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

function cardInputError(body) {
  const number = digits(body.cardNumber);
  const holder = String(body.cardholder || '').trim().toUpperCase();
  const cvv = digits(body.cvv);
  const expMonth = Number(body.expMonth);
  const expYear = Number(body.expYear);

  if (!/^\d{16}$/.test(number)) return 'El número de tarjeta debe contener exactamente 16 dígitos.';
  if (!passesLuhn(number)) return 'El número de tarjeta no supera la validación de control.';
  if (holder.length < 3 || holder.length > 60) return 'Ingresa el nombre del titular (3 a 60 caracteres).';
  if (!/^\d{3,4}$/.test(cvv)) return 'El CVV debe contener 3 o 4 dígitos.';
  if (!Number.isInteger(expMonth) || expMonth < 1 || expMonth > 12) return 'El mes de vencimiento debe estar entre 01 y 12.';
  if (!Number.isInteger(expYear) || expYear < 2026 || expYear > 2099) return 'El año de vencimiento no es válido.';

  const now = new Date();
  if (expYear < now.getFullYear() || (expYear === now.getFullYear() && expMonth < now.getMonth() + 1)) {
    return 'La tarjeta está vencida.';
  }

  const allowed = TEST_CARDS.find((card) => (
    card.number === number
    && card.holder === holder
    && card.cvv === cvv
    && card.expMonth === expMonth
    && card.expYear === expYear
  ));
  if (!allowed) return 'Tarjeta no autorizada. Usa una de las dos tarjetas de prueba configuradas.';
  return null;
}

router.use(authenticate);

router.post('/simular', authorize('client'), asyncHandler(async (req, res) => {
  const quoteId = String(req.body?.quoteId || '').trim();
  if (!/^COT-\d{4}-[A-F0-9]{8}$/i.test(quoteId)) {
    return res.status(400).json({ message: 'El código de cotización no tiene un formato válido.' });
  }

  const validationError = cardInputError(req.body || {});
  if (validationError) return res.status(402).json({ message: validationError });

  const number = digits(req.body.cardNumber);
  const holder = String(req.body.cardholder || '').trim().toUpperCase();
  const card = TEST_CARDS.find((item) => item.number === number && item.holder === holder);
  if (!card) return res.status(402).json({ message: 'No fue posible autorizar la tarjeta de prueba.' });

  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const [quoteRows] = await connection.execute(
      'SELECT id, user_id, total, estado FROM quotes WHERE id = ? AND user_id = ? LIMIT 1 FOR UPDATE',
      [quoteId, req.user.id],
    );
    const quote = quoteRows[0];
    if (!quote) {
      await connection.rollback();
      return res.status(404).json({ message: 'No se encontró una cotización tuya con ese código.' });
    }
    if (quote.estado !== 'Aprobada') {
      await connection.rollback();
      return res.status(409).json({ message: 'Solo puedes pagar cotizaciones que el taller haya aprobado.' });
    }

    const [existingRows] = await connection.execute(
      'SELECT reference, amount, currency, card_brand, card_last4, status, created_at FROM payments WHERE quote_id = ? LIMIT 1 FOR UPDATE',
      [quoteId],
    );
    if (existingRows[0]) {
      await connection.rollback();
      return res.status(409).json({ message: 'Esta cotización ya tiene un pago registrado.', payment: {
        reference: existingRows[0].reference,
        amount: Number(existingRows[0].amount),
        currency: existingRows[0].currency,
        brand: existingRows[0].card_brand,
        last4: existingRows[0].card_last4,
        status: existingRows[0].status,
        createdAt: existingRows[0].created_at,
      } });
    }

    const amount = Number(Number(quote.total).toFixed(2));
    if (!Number.isFinite(amount) || amount <= 0) {
      await connection.rollback();
      return res.status(400).json({ message: 'El importe de la cotización no es válido.' });
    }

    const reference = `PAY-${new Date().getFullYear()}-${randomBytes(5).toString('hex').toUpperCase()}`;
    await connection.execute(
      `INSERT INTO payments (quote_id, user_id, reference, amount, currency, card_brand, card_last4, status)
       VALUES (?, ?, ?, ?, 'PEN', ?, ?, 'Pagado')`,
      [quoteId, req.user.id, reference, amount, card.brand, number.slice(-4)],
    );
    await connection.commit();

    return res.status(201).json({
      message: 'Pago realizado correctamente. No se realizó ningún cargo bancario real.',
      payment: {
        reference,
        quoteId,
        amount,
        currency: 'PEN',
        brand: card.brand,
        last4: number.slice(-4),
        status: 'Pagado',
      },
    });
  } catch (error) {
    await connection.rollback();
    if (error?.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Esta cotización ya tiene un pago registrado.' });
    }
    throw error;
  } finally {
    connection.release();
  }
}));

export default router;
