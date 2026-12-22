export function isValidName(value) {
  const name = String(value || '').trim();
  return name.length >= 3 && name.length <= 100 && /^[\p{L}]+(?:[ '\u2019-][\p{L}]+)*$/u.test(name);
}

export function isValidEmail(value) {
  const email = String(value || '').trim();
  return email.length <= 150 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

export function isValidPeruvianPhone(value) {
  return /^9\d{8}$/.test(String(value || '').trim());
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

export function isValidLuhn(value) {
  const number = String(value || '').replace(/\D/g, '');
  if (!/^\d{16}$/.test(number)) return false;
  let sum = 0;
  let double = false;
  for (let index = number.length - 1; index >= 0; index -= 1) {
    let digit = Number(number[index]);
    if (double) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    double = !double;
  }
  return sum % 10 === 0;
}

export function isValidServicePrice(value) {
  if (value === undefined || value === null || String(value).trim() === '') return false;
  const price = Number(value);
  return Number.isFinite(price) && price >= 0 && price <= 10000000
    && Math.abs(price * 100 - Math.round(price * 100)) < 1e-8;
}
