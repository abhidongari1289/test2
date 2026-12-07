import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { config } from '../config/env';
import { Session } from './session.entity';

/**
 * Server-side session store (security rule 18, binding `sessionStore`).
 * Every JWT carries its session id (`sid`); the auth guard rejects a token whose session
 * was revoked (logout) or whose user token_version changed (password change/reset).
 */
@Injectable()
export class SessionsService {
  constructor(@InjectRepository(Session) private readonly sessions: Repository<Session>) {}

  create(userId: number): Promise<Session> {
    const expiresAt = new Date(Date.now() + config.jwt.expiresInSeconds * 1000);
    return this.sessions.save(this.sessions.create({ userId, expiresAt, revokedAt: null }));
  }

  async findActive(id: string, userId: number): Promise<Session | null> {
    const session = await this.sessions.findOne({ where: { id, userId, revokedAt: IsNull() } });
    if (!session || session.expiresAt.getTime() <= Date.now()) return null;
    return session;
  }

  /** Logout: revoke one session. */
  async revoke(id: string, userId: number): Promise<void> {
    await this.sessions.update({ id, userId, revokedAt: IsNull() }, { revokedAt: new Date() });
  }

  /** Password change/reset (binding `sessionRevoke`): revoke every session of the user. */
  async revokeAllForUser(userId: number): Promise<void> {
    await this.sessions.update({ userId, revokedAt: IsNull() }, { revokedAt: new Date() });
  }
}
