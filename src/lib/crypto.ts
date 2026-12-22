import crypto from 'crypto';

function getKey(): Buffer {
  const secret = process.env.JWT_SECRET || 'gamehub-dev-secret-key-2026-change-in-production';
  return crypto.createHash('sha256').update(secret).digest();
}

export function encryptCredentials(data: Record<string, unknown>): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getKey(), iv);
  const json = JSON.stringify(data);
  const encrypted = Buffer.concat([cipher.update(json, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc:v1:${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptCredentials(raw: string): {
  username: string;
  password: string;
  email?: string;
  note?: string;
} {
  if (!raw) return { username: '', password: '' };
  if (!raw.startsWith('enc:v1:')) {
    try {
      return JSON.parse(raw);
    } catch {
      return { username: '', password: '' };
    }
  }

  try {
    const [, , ivHex, tagHex, dataHex] = raw.split(':');
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      getKey(),
      Buffer.from(ivHex, 'hex')
    );
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataHex, 'hex')),
      decipher.final(),
    ]).toString('utf8');
    return JSON.parse(decrypted);
  } catch {
    return { username: '', password: '' };
  }
}
