import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;

/**
 * Per-identifier failure counter for login (security rules 22 and 37).
 * Keyed by the submitted email whether or not an account exists, so locking out says nothing
 * about which emails are registered. The IP-based throttler covers per-client limits; this
 * covers an attacker who rotates IPs against one account.
 *
 * In-memory: fine for a single instance. Use Redis (or similar) when running several instances.
 */
@Injectable()
export class LoginAttemptsService {
  private readonly failures = new Map<string, { count: number; firstAt: number }>();

  assertNotLocked(email: string): void {
    const entry = this.current(email);
    if (entry && entry.count >= MAX_FAILURES) {
      throw new HttpException(
        'Too many failed attempts. Please wait 15 minutes and try again.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  recordFailure(email: string): void {
    const entry = this.current(email);
    if (entry) entry.count += 1;
    else this.failures.set(email, { count: 1, firstAt: Date.now() });
  }

  reset(email: string): void {
    this.failures.delete(email);
  }

  private current(email: string) {
    const entry = this.failures.get(email);
    if (entry && Date.now() - entry.firstAt > WINDOW_MS) {
      this.failures.delete(email);
      return undefined;
    }
    return entry;
  }
}
