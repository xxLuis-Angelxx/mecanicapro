import { useState } from 'react';
import { CheckCircle2, CreditCard, LockKeyhole, ShieldCheck, X } from 'lucide-react';
import { apiRequest } from '../../services/api.js';
import { isValidLuhn } from '../../utils/validation.js';

const money = (value) => new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(Number(value || 0));
const initialForm = { cardNumber: '', cardholder: '', expMonth: '', expYear: '', cvv: '' };

export default function PaymentModal({ quote, onClose, onPaid }) {
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [payment, setPayment] = useState(null);

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    const number = form.cardNumber.replace(/\D/g, '');
    const holder = form.cardholder.trim();
    const month = Number(form.expMonth);
    const year = Number(form.expYear);
    const cvv = form.cvv.replace(/\D/g, '');

    if (!isValidLuhn(number)) return setError('Ingresa un número de tarjeta de 16 dígitos válido.');
    if (holder.length < 3 || holder.length > 60) return setError('El nombre del titular debe tener entre 3 y 60 caracteres.');
    if (!Number.isInteger(month) || month < 1 || month > 12) return setError('El mes debe estar entre 01 y 12.');
    if (!Number.isInteger(year) || year < new Date().getFullYear() || year > 2099) return setError('El año de vencimiento no es válido.');
    if (year < new Date().getFullYear() || (year === new Date().getFullYear() && month < new Date().getMonth() + 1)) return setError('La tarjeta está vencida.');
    if (!/^\d{3,4}$/.test(cvv)) return setError('El CVV debe tener 3 o 4 dígitos.');

    setLoading(true);
    try {
      const result = await apiRequest('/pagos/simular', {
        method: 'POST',
        body: JSON.stringify({
          quoteId: quote.id,
          cardNumber: number,
          cardholder: holder,
          expMonth: month,
          expYear: year,
          cvv,
        }),
      });
      setPayment(result.payment);
      await onPaid?.();
    } catch (requestError) {
      setError(requestError.message || 'No fue posible completar el pago .');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-overlay payment-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !loading) onClose(); }}>
      <section className="modal-card payment-modal" role="dialog" aria-modal="true" aria-labelledby="payment-modal-title">
        <div className="modal-heading">
          <div>
            <span className="eyebrow"><ShieldCheck size={14} /> PASARELA DE PRUEBA</span>
            <h2 id="payment-modal-title">{payment ? 'Pago realizado' : 'Pagar cotización'}</h2>
            <p>{quote.id}</p>
          </div>
          {!loading && <button type="button" className="icon-button" onClick={onClose} aria-label="Cerrar"><X size={20} /></button>}
        </div>

        {payment ? (
          <div className="payment-success">
            <span><CheckCircle2 size={35} /></span>
            <h3>¡Pago aprobado!</h3>
            <p>La simulación se registró correctamente. No se realizó ningún cargo bancario real.</p>
            <div className="payment-receipt">
              <div><span>Importe simulado</span><strong>{money(payment.amount)}</strong></div>
              <div><span>Referencia</span><strong>{payment.reference}</strong></div>
              <div><span>Tarjeta</span><strong>{payment.brand} •••• {payment.last4}</strong></div>
              <div><span>Estado</span><strong>Pagado</strong></div>
            </div>
            <button className="button button-primary button-large" type="button" onClick={onClose}>Cerrar comprobante</button>
          </div>
        ) : (
          <>
            <div className="payment-amount-strip"><span>Total a pagar</span><strong>{money(quote.total)}</strong></div>
            <form className="form-stack payment-form" onSubmit={handleSubmit} noValidate>
              <label className="form-field">
                <span>Número de tarjeta *</span>
                <div className="payment-input-icon"><CreditCard size={17} /><input type="text" inputMode="numeric" autoComplete="off" value={form.cardNumber} onChange={(event) => updateField('cardNumber', event.target.value.replace(/\D/g, '').slice(0, 16))} placeholder="0000 0000 0000 0000" maxLength={16} required /></div>
              </label>
              <label className="form-field">
                <span>Nombre del titular *</span>
                <input type="text" autoComplete="off" value={form.cardholder} onChange={(event) => updateField('cardholder', event.target.value.toUpperCase().slice(0, 60))} placeholder="NOMBRE DEL TITULAR" maxLength={60} required />
              </label>
              <div className="payment-fields-grid">
                <label className="form-field">
                  <span>Mes de vencimiento *</span>
                  <input type="text" inputMode="numeric" autoComplete="off" value={form.expMonth} onChange={(event) => updateField('expMonth', event.target.value.replace(/\D/g, '').slice(0, 2))} placeholder="MM" maxLength={2} required />
                </label>
                <label className="form-field">
                  <span>Año *</span>
                  <input type="text" inputMode="numeric" autoComplete="off" value={form.expYear} onChange={(event) => updateField('expYear', event.target.value.replace(/\D/g, '').slice(0, 4))} placeholder="AAAA" maxLength={4} required />
                </label>
                <label className="form-field">
                  <span>CVV *</span>
                  <input type="password" inputMode="numeric" autoComplete="off" value={form.cvv} onChange={(event) => updateField('cvv', event.target.value.replace(/\D/g, '').slice(0, 4))} placeholder="•••" maxLength={4} required />
                </label>
              </div>
              {error && <p className="form-error" role="alert">{error}</p>}
              <div className="payment-security-note"><LockKeyhole size={16} /><span>Entorno académico de simulación. Solo se autorizan las dos tarjetas de prueba indicadas en la guía del proyecto. No introduzcas tarjetas reales.</span></div>
              <div className="modal-actions">
                <button type="button" className="button button-outline" onClick={onClose} disabled={loading}>Cancelar</button>
                <button type="submit" className="button button-primary" disabled={loading}>{loading ? 'Validando tarjeta...' : `Pagar · ${money(quote.total)}`}</button>
              </div>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
