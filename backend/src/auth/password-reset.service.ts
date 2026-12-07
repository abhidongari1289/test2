import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, randomInt, timingSafeEqual } from 'node:crypto';
import { IsNull, MoreThan, Repository } from 'typeorm';
import { config } from '../config/env';
import { PasswordResetCode } from './password-reset-code.entity';

function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

/**
 * One-time reset codes (security rule 37, binding `otpService`):
 * CSPRNG 6-digit code, only its hash stored, short TTL, max 5 attempts, single use.
 */
@Injectable()
export class PasswordResetService {
  constructor(@InjectRepository(PasswordResetCode) private readonly codes: Repository<PasswordResetCode>) {}

  /** Creates a new code for the user (invalidating older ones) and returns the plain code to email. */
  async issue(userId: number): Promise<string> {
    await this.codes.update({ userId, usedAt: IsNull() }, { usedAt: new Date() });
    const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
    const expiresAt = new Date(Date.now() + config.resetCode.ttlMinutes * 60 * 1000);
    await this.codes.save(this.codes.create({ userId, codeHash: sha256(code), expiresAt, attempts: 0, usedAt: null }));
    return code;
  }

  /**
   * Checks the code. On success the code is consumed. On failure the attempt is counted and the
   * code is burned after the maximum number of attempts.
   */
  async verifyAndConsume(userId: number, code: string): Promise<boolean> {
    const record = await this.codes.findOne({
      where: { userId, usedAt: IsNull(), expiresAt: MoreThan(new Date()) },
      order: { createdAt: 'DESC' },
    });
    if (!record || record.attempts >= config.resetCode.maxAttempts) return false;

    const expected = Buffer.from(record.codeHash, 'hex');
    const actual = Buffer.from(sha256(code), 'hex');
    const matches = expected.length === actual.length && timingSafeEqual(expected, actual);

    if (!matches) {
      const attempts = record.attempts + 1;
      await this.codes.update(
        { id: record.id },
        { attempts, usedAt: attempts >= config.resetCode.maxAttempts ? new Date() : null },
      );
      return false;
    }

    // Conditional update so two concurrent requests can't both use the same code.
    const result = await this.codes.update({ id: record.id, usedAt: IsNull() }, { usedAt: new Date() });
    return (result.affected ?? 0) === 1;
  }
}
