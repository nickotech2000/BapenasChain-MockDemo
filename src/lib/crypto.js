import { secp256k1 } from '@noble/curves/secp256k1'
import { sha256 } from '@noble/hashes/sha256'
import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils'

export const hash = (str) => bytesToHex(sha256(utf8ToBytes(str)))

// Canonical JSON: sorted keys so every party hashes the same bytes.
export function canonical(obj) {
  if (Array.isArray(obj)) return '[' + obj.map(canonical).join(',') + ']'
  if (obj && typeof obj === 'object') {
    return '{' + Object.keys(obj).sort().map((k) => JSON.stringify(k) + ':' + canonical(obj[k])).join(',') + '}'
  }
  return JSON.stringify(obj)
}

// Demo only: deterministic keys from a seed so the demo is repeatable.
// In the real design keys live in Android StrongBox / TPM and never leave the device.
export function keyFromSeed(seed) {
  const priv = bytesToHex(sha256(utf8ToBytes('mpc-demo-key:' + seed)))
  const pub = bytesToHex(secp256k1.getPublicKey(priv, true))
  return { priv, pub }
}

export function sign(msgHashHex, privHex) {
  return secp256k1.sign(hexToBytes(msgHashHex), privHex).toCompactHex()
}

export function verify(sigHex, msgHashHex, pubHex) {
  try {
    return secp256k1.verify(sigHex, hexToBytes(msgHashHex), pubHex)
  } catch {
    return false
  }
}

export const short = (h, n = 8) => (h ? h.slice(0, n) + '…' : '')
