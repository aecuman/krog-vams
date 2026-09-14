import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

// Dedicated KMS-style key for AES-256 encryption at rest
const ENCRYPTION_KEY = process.env.VAMS_ENCRYPTION_KEY || 'krog-vams-master-secret-key-32b!!'; // 32 characters
const JWT_SECRET = process.env.JWT_SECRET || 'krog-vams-jwt-super-secret-key-2026';
const IV_LENGTH = 12; // GCM standard

function getKey(): Buffer {
  return crypto.createHash('sha256').update(ENCRYPTION_KEY).digest();
}

/**
 * Encrypt sensitive string data at application layer with AES-256-GCM
 */
export function encryptData(text: string): string {
  if (!text) return '';
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv('aes-256-gcm', getKey(), iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex');
  return `${iv.toString('hex')}:${authTag}:${encrypted}`;
}

/**
 * Decrypt AES-256-GCM encrypted data
 */
export function decryptData(cipherText: string): string {
  if (!cipherText) return '';
  try {
    const parts = cipherText.split(':');
    if (parts.length !== 3) return cipherText; // Fallback if plain
    const iv = Buffer.from(parts[0], 'hex');
    const authTag = Buffer.from(parts[1], 'hex');
    const encrypted = parts[2];
    const decipher = crypto.createDecipheriv('aes-256-gcm', getKey(), iv);
    decipher.setAuthTag(authTag);
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (err) {
    console.error('Decryption failed:', err);
    return '***-DECRYPT-ERR-***';
  }
}

/**
 * Mask government ID for UI display (e.g. *******1234)
 */
export function maskGovtId(plainText: string): string {
  if (!plainText) return 'N/A';
  if (plainText.length <= 4) return '****' + plainText;
  const visible = plainText.slice(-4);
  return '*'.repeat(plainText.length - 4) + visible;
}

/**
 * Hash password with bcrypt
 */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

/**
 * Verify password against bcrypt hash
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Issue JWT token
 */
export function signSessionToken(payload: { userId: string; institutionId: string | null; role: string; subRole: string | null; sessionId: string }): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '12h' });
}

/**
 * Verify JWT token
 */
export function verifySessionToken(token: string): { userId: string; institutionId: string | null; role: string; subRole: string | null; sessionId: string } | null {
  try {
    return jwt.verify(token, JWT_SECRET) as any;
  } catch (err) {
    return null;
  }
}
