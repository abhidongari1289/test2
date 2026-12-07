import { BadRequestException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { checkPasswordStrength } from '../common/password-strength';
import { config } from '../config/env';
import { MailService } from '../mail/mail.service';
import { PublicUser, toPublicUser } from '../users/user.entity';
import { UsersService } from '../users/users.service';
import { ChangePasswordDto, ForgotPasswordDto, LoginDto, ResetPasswordDto, SignupDto } from './dto/auth.dto';
import { LoginAttemptsService } from './login-attempts.service';
import { PasswordResetService } from './password-reset.service';
import { SessionsService } from './sessions.service';

const BCRYPT_ROUNDS = 12;
// Compared against when the email is unknown, so login takes the same time either way.
const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', BCRYPT_ROUNDS);

export const SIGNUP_MESSAGE =
  'Sign-up complete. You can now log in. If this email was already registered, we have sent a note to it instead.';
export const FORGOT_MESSAGE =
  'If an account exists for this email, a 6-digit reset code has been sent to it.';
const INVALID_CREDENTIALS = 'Invalid email or password';
const INVALID_RESET = 'The reset code is invalid or has expired. Request a new one.';

export interface JwtPayload {
  sub: number;
  sid: string;
  tv: number;
  typ: 'access';
}

export interface IssuedSession {
  token: string;
  expiresInSeconds: number;
  user: PublicUser;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly users: UsersService,
    private readonly sessions: SessionsService,
    private readonly resets: PasswordResetService,
    private readonly loginAttempts: LoginAttemptsService,
    private readonly mail: MailService,
    private readonly jwt: JwtService,
  ) {}

  /** Same response whether or not the email is already registered (no user enumeration). */
  async signup(dto: SignupDto): Promise<{ message: string }> {
    const weakness = checkPasswordStrength(dto.password, { email: dto.email, username: dto.username });
    if (weakness) throw new BadRequestException(weakness);

    // Hash before the lookup so both paths do the same expensive work.
    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    const existing = await this.users.findByEmail(dto.email);
    if (existing) {
      void this.mail.sendSignupAttemptNotice(existing.email, existing.username);
      return { message: SIGNUP_MESSAGE };
    }

    try {
      await this.users.create(dto.username, dto.email, passwordHash);
      this.logger.log('User signed up');
    } catch (err) {
      // 23505 = unique violation: a concurrent sign-up with the same email. Same response.
      if ((err as { code?: string }).code !== '23505') throw err;
    }
    return { message: SIGNUP_MESSAGE };
  }

  async login(dto: LoginDto): Promise<IssuedSession> {
    this.loginAttempts.assertNotLocked(dto.email);

    const user = await this.users.findByEmailWithPassword(dto.email);
    const passwordOk = await bcrypt.compare(dto.password, user?.password ?? DUMMY_HASH);
    if (!user || !passwordOk) {
      this.loginAttempts.recordFailure(dto.email);
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }

    this.loginAttempts.reset(dto.email);
    return this.issueSession(user.id, user.tokenVersion, toPublicUser(user));
  }

  /** Revokes the session named in the verified token only. */
  async logout(userId: number, sessionId: string): Promise<void> {
    await this.sessions.revoke(sessionId, userId);
  }

  async me(userId: number): Promise<PublicUser> {
    const user = await this.users.findById(userId);
    if (!user) throw new UnauthorizedException();
    return toPublicUser(user);
  }

  /**
   * Answers immediately with the same message for every email; the lookup and the email are
   * done in the background so response time does not reveal whether the account exists.
   */
  forgotPassword(dto: ForgotPasswordDto): { message: string } {
    void this.sendResetCode(dto.email).catch((err: Error) =>
      this.logger.error(`Forgot-password processing failed: ${err.name}`),
    );
    return { message: FORGOT_MESSAGE };
  }

  private async sendResetCode(email: string): Promise<void> {
    const user = await this.users.findByEmail(email);
    if (!user) return;
    const code = await this.resets.issue(user.id);
    await this.mail.sendPasswordResetCode(user.email, user.username, code, config.resetCode.ttlMinutes);
    this.logger.log('Password reset code issued');
  }

  /** Password reset via emailed code (proof of identity checked by the server). */
  async resetPassword(dto: ResetPasswordDto): Promise<{ message: string }> {
    // Validate the new password first so a weak choice doesn't burn the code.
    const weakness = checkPasswordStrength(dto.newPassword, { email: dto.email });
    if (weakness) throw new BadRequestException(weakness);

    const user = await this.users.findByEmail(dto.email);
    const valid = user ? await this.resets.verifyAndConsume(user.id, dto.code) : false;
    if (!user || !valid) throw new BadRequestException(INVALID_RESET);

    const hash = await bcrypt.hash(dto.newPassword, BCRYPT_ROUNDS);
    await this.users.updatePasswordAndRevokeTokens(user.id, hash); // token_version bump revokes all JWTs
    await this.revokeOtherSessions(user.id);
    this.loginAttempts.reset(dto.email);
    void this.mail.sendPasswordChangedNotice(user.email, user.username);
    this.logger.log('Password reset completed');
    return { message: 'Your password has been reset. Please log in with your new password.' };
  }

  /**
   * In-app password change for a logged-in user. Requires the current password, signs out every
   * other session, and returns a fresh session for the current browser so the user stays logged in.
   */
  async changePassword(userId: number, dto: ChangePasswordDto): Promise<IssuedSession> {
    const user = await this.users.findByIdWithPassword(userId);
    if (!user) throw new UnauthorizedException();

    const currentOk = await bcrypt.compare(dto.currentPassword, user.password);
    if (!currentOk) throw new BadRequestException('Current password is incorrect');
    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException('New password must be different from the current password');
    }

    const weakness = checkPasswordStrength(dto.newPassword, { email: user.email, username: user.username });
    if (weakness) throw new BadRequestException(weakness);

    const hash = await bcrypt.hash(dto.newPassword, BCRYPT_ROUNDS);
    const newVersion = await this.users.updatePasswordAndRevokeTokens(user.id, hash);
    await this.revokeOtherSessions(user.id);
    void this.mail.sendPasswordChangedNotice(user.email, user.username);
    this.logger.log('Password changed');
    return this.issueSession(user.id, newVersion, toPublicUser(user));
  }

  /** Revocation must not fail the password change itself (the token_version bump already applies). */
  private async revokeOtherSessions(userId: number): Promise<void> {
    try {
      await this.sessions.revokeAllForUser(userId);
    } catch (err) {
      this.logger.error(`Session revocation failed: ${(err as Error).name}`);
    }
  }

  private async issueSession(userId: number, tokenVersion: number, user: PublicUser): Promise<IssuedSession> {
    const session = await this.sessions.create(userId);
    const payload: JwtPayload = { sub: userId, sid: session.id, tv: tokenVersion, typ: 'access' };
    const token = await this.jwt.signAsync(payload);
    return { token, expiresInSeconds: config.jwt.expiresInSeconds, user };
  }
}
