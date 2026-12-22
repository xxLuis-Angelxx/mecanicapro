-- MecánicaPro: tabla de pagos simulados.
-- El backend también crea esta tabla automáticamente al iniciar.
USE mecanicapro;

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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
