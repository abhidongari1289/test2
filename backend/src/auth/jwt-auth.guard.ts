import { CanActivate, ExecutionContext, Injectable, UnauthorizedException, createParamDecorator } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { AUTH_COOKIE } from '../config/env';
import { UsersService } from '../users/users.service';
import type { JwtPayload } from './auth.service';
import { SessionsService } from './sessions.service';

export interface AuthenticatedUser {
  id: number;
  sessionId: string;
}

type AuthedRequest = Request & { user?: AuthenticatedUser };

/**
 * Verifies the httpOnly session cookie and checks, on every request, that:
 *  - the token is an access token (`typ`),
 *  - its session still exists and is not revoked (logout),
 *  - the user's token_version matches (password change/reset revokes all tokens).
 * The caller's identity comes only from this verified token, never from the request body.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly sessions: SessionsService,
    private readonly users: UsersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const token: unknown = req.cookies?.[AUTH_COOKIE];
    if (typeof token !== 'string' || token.length === 0) throw new UnauthorizedException('Not logged in');

    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(token);
    } catch {
      throw new UnauthorizedException('Session expired. Please log in again.');
    }
    if (payload.typ !== 'access' || typeof payload.sub !== 'number' || typeof payload.sid !== 'string') {
      throw new UnauthorizedException('Invalid session');
    }

    const [session, user] = await Promise.all([
      this.sessions.findActive(payload.sid, payload.sub),
      this.users.findById(payload.sub),
    ]);
    if (!session || !user || user.tokenVersion !== payload.tv) {
      throw new UnauthorizedException('Session expired. Please log in again.');
    }

    req.user = { id: user.id, sessionId: session.id };
    return true;
  }
}

export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): AuthenticatedUser => {
  const req = ctx.switchToHttp().getRequest<AuthedRequest>();
  if (!req.user) throw new UnauthorizedException();
  return req.user;
});
