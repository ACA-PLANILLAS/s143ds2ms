'use strict';
const crypto = require('crypto');

const rawKey = process.env.DATA_KEY_ENCRYPT || '';
if (!rawKey) throw new Error('Missing DATA_KEY_ENCRYPT env variable');

// Normaliza clave a 32 bytes.
// Acepta: hex64, base64 que decodifique a 32 bytes, o cualquier string (deriva con sha256)
let key;
if (/^[0-9a-fA-F]{64}$/.test(rawKey)) {
  key = Buffer.from(rawKey, 'hex');
} else {
  // intentar base64
  const maybe = Buffer.from(rawKey, 'base64');
  if (maybe.length === 32) key = maybe;
  else key = crypto.createHash('sha256').update(rawKey).digest();
}

if (!Buffer.isBuffer(key) || key.length !== 32) {
  throw new Error('DATA_KEY_ENCRYPT must result in 32 bytes');
}

// Config
const ALGO = 'aes-256-gcm';
const IV_LEN = 12;
const TAG_LEN = 16;

/*
 * 1) Recomendado: AES-256-GCM con IV aleatorio -> no determinista (mejor privacidad)
 *    Output: base64(iv || ciphertext || tag)
 */
function encrypt(plainText) {
  if (plainText === null || plainText === undefined) return null;
  const iv = crypto.randomBytes(IV_LEN);
  const cipher = crypto.createCipheriv(ALGO, key, iv, { authTagLength: TAG_LEN });
  const ct1 = cipher.update(String(plainText), 'utf8');
  const ct2 = cipher.final();
  const tag = cipher.getAuthTag();
  const payload = Buffer.concat([iv, ct1, ct2, tag]);
  return payload.toString('base64');
}

function decrypt(payloadB64) {
  if (payloadB64 === null || payloadB64 === undefined) return null;
  const payload = Buffer.from(payloadB64, 'base64');
  if (payload.length < IV_LEN + TAG_LEN) throw new Error('Invalid payload');
  const iv = payload.slice(0, IV_LEN);
  const tag = payload.slice(payload.length - TAG_LEN);
  const ciphertext = payload.slice(IV_LEN, payload.length - TAG_LEN);
  const decipher = crypto.createDecipheriv(ALGO, key, iv, { authTagLength: TAG_LEN });
  decipher.setAuthTag(tag);
  const pt1 = decipher.update(ciphertext, null, 'utf8');
  const pt2 = decipher.final('utf8');
  return pt1 + pt2;
}

/*
 *    Deriva IV = HMAC-SHA256(key, plaintext) and take first 12 bytes => deterministic IV.
 *    Esto hace que el mismo plaintext cifrado con la misma key produzca EXACTAMENTE el mismo ciphertext.
 *    WARNING: revela cuándo dos plaintexts son iguales; usar solo si entiendes los riesgos.
 */
function dataEncrypt(plainText) {
  if (plainText === null || plainText === undefined) return null;
  const pt = String(plainText);
  // HMAC para generar IV determinista (12 bytes)
  const hmac = crypto.createHmac('sha256', key).update(pt).digest();
  const iv = hmac.slice(0, IV_LEN);
  const cipher = crypto.createCipheriv(ALGO, key, iv, { authTagLength: TAG_LEN });
  const ct1 = cipher.update(pt, 'utf8');
  const ct2 = cipher.final();
  const tag = cipher.getAuthTag();
  const payload = Buffer.concat([iv, ct1, ct2, tag]);
  return payload.toString('base64');
}

function dataDecrypt(payloadB64) {
  // identical to decrypt (we still read iv from payload)
  return decrypt(payloadB64);
}

/*
 * 3) hashForSearch: HMAC-SHA256 (recomendado sobre SHA256 simple) -> determinista y resistente a diccionario si la clave es secreta.
 *    Usar para almacenar e indexar email_hash en la BD.
 */
function hashForSearch(text) {
  if (text === null || text === undefined) return null;
  // Normaliza texto (ej. email): trim + lowercase antes de llamar
  const normalized = String(text);
  const hmac = crypto.createHmac('sha256', key).update(normalized).digest('hex');
  return hmac; // hex 64 chars
}

module.exports = {
  // seguro (no determinista)
  encrypt,
  decrypt,
  // determinista (reversible) - usar con extremo cuidado
  dataEncrypt,
  dataDecrypt,
  // índice determinista para búsqueda (no reversible)
  hashForSearch,
};
