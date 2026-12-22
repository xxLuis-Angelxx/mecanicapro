export function cleanText(value, maxLength = 255) {
  return String(value ?? '').trim().replace(/\s+/g, ' ').slice(0, maxLength);
}

export function isValidName(value) {
  const name = String(value || '').trim();
  return name.length >= 3 && name.length <= 100 && /^[\p{L}]+(?:[ '\u2019-][\p{L}]+)*$/u.test(name);
}

export function isValidEmail(value) {
  const email = String(value || '').trim();
  return email.length <= 150 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

// Número móvil peruano: exactamente nueve dígitos y comienza por 9.
export function isValidPeruvianPhone(value) {
  return /^9\d{8}$/.test(String(value || '').trim());
}

export function isValidPassword(value) {
  const password = String(value || '');
  return password.length >= 8 && Buffer.byteLength(password, 'utf8') <= 72;
}

export function isValidVehicle(value) {
  const vehicle = String(value || '').trim();
  return vehicle.length >= 3 && vehicle.length <= 120 && /^[\p{L}\p{N} .,'’()/-]+$/u.test(vehicle);
}

export function isValidPlate(value) {
  const plate = String(value || '').trim().toUpperCase();
  if (!plate) return true;
  return /^(?=.{5,8}$)[A-Z0-9]{2,4}-?[A-Z0-9]{2,4}$/.test(plate);
}

export function isValidPrice(value) {
  if (value === undefined || value === null || String(value).trim() === '') return false;
  const price = Number(value);
  return Number.isFinite(price) && price >= 0 && price <= 10000000 && Math.abs(price * 100 - Math.round(price * 100)) < 1e-8;
}

export function toBoolean(value, fallback = true) {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'boolean') return value;
  return ['1', 'true', 'yes', 'on'].includes(String(value).toLowerCase());
}

export function duplicateEmail(error) {
  return error?.code === 'ER_DUP_ENTRY';
}
