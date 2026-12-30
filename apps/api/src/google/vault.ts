import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const cipher = 'aes-256-gcm';
const nonceLength = 12;
const tagLength = 16;

export class Vault {
  private readonly key: Buffer;

  constructor(secretKey: string) {
    this.key = Buffer.from(secretKey, 'base64');
  }

  lock(text: string, purpose: string): string {
    const nonce = randomBytes(nonceLength);
    const locking = createCipheriv(cipher, this.key, nonce).setAAD(Buffer.from(purpose));
    const locked = Buffer.concat([locking.update(text, 'utf8'), locking.final()]);
    return Buffer.concat([nonce, locking.getAuthTag(), locked]).toString('base64url');
  }

  unlock(locked: string, purpose: string): string | null {
    const bytes = Buffer.from(locked, 'base64url');
    if (bytes.length < nonceLength + tagLength) {
      return null;
    }
    const tagEnd = nonceLength + tagLength;
    try {
      const unlocking = createDecipheriv(cipher, this.key, bytes.subarray(0, nonceLength), {
        authTagLength: tagLength,
      })
        .setAAD(Buffer.from(purpose))
        .setAuthTag(bytes.subarray(nonceLength, tagEnd));
      return unlocking.update(bytes.subarray(tagEnd), undefined, 'utf8') + unlocking.final('utf8');
    } catch {
      return null;
    }
  }
}
