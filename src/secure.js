// Password checks without storing any password in the app code.
// Only a salted PBKDF2-SHA256 hash is kept here, so reading the bundle does not reveal the passwords.
// NOTE: this is still client-side. For real protection use Firebase Authentication (see FIREBASE-SETUP.md).
const OWNER = { salt: 'a43cf5f5b65667ce6ff96334d9ee3d9d', iter: 150000, hash: '49325ccb90cb70504730f4cf625cf33660b581e3e0cacf92ce3a36b7f7dac0b1' };
const ADMIN = { salt: 'd85df5be6d9d52461d8df335112616ad', iter: 150000, hash: '52aef703808df593852ea85676abd679c42f81486fc3a9d1b9a0c5e64970f2f8' };

const hexToBytes = (hex) => new Uint8Array(hex.match(/.{1,2}/g).map((b) => parseInt(b, 16)));
const bytesToHex = (buf) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');

async function derive(secret, cfg) {
  const subtle = window.crypto && window.crypto.subtle;
  if (!subtle) return null; // needs https
  const key = await subtle.importKey('raw', new TextEncoder().encode(secret), 'PBKDF2', false, ['deriveBits']);
  const bits = await subtle.deriveBits({ name: 'PBKDF2', salt: hexToBytes(cfg.salt), iterations: cfg.iter, hash: 'SHA-256' }, key, 256);
  return bytesToHex(bits);
}

async function check(secret, cfg) {
  try {
    const h = await derive(String(secret || ''), cfg);
    if (!h) return false;
    let diff = 0; // constant-time compare
    for (let i = 0; i < h.length; i++) diff |= h.charCodeAt(i) ^ cfg.hash.charCodeAt(i);
    return diff === 0 && h.length === cfg.hash.length;
  } catch {
    return false;
  }
}

export const checkOwnerPassword = (input) => check(input, OWNER);
export const checkAdminPassword = (input) => check(input, ADMIN);
