import { Body, Controller, Get, HttpCode, HttpStatus, Post, Res, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { CookieOptions, Response } from 'express';
import { AUTH_COOKIE, config } from '../config/env';
import { AuthService, IssuedSession } from './auth.service';
import { ChangePasswordDto, ForgotPasswordDto, LoginDto, ResetPasswordDto, SignupDto } from './dto/auth.dto';
import { AuthenticatedUser, CurrentUser, JwtAuthGuard } from './jwt-auth.guard';

const MINUTE = 60_000;

function cookieOptions(): CookieOptions {
  return {
    httpOnly: true, // not readable by JavaScript, so XSS can't steal it
    secure: config.isProduction,
    sameSite: 'strict',
    path: '/api',
  };
}

/**
 * Public routes: signup, login, forgot-password, reset-password (each rate-limited per client IP).
 * Authenticated routes (JwtAuthGuard): me, logout, change-password.
 */
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('signup')
  @Throttle({ default: { limit: 5, ttl: MINUTE } })
  signup(@Body() dto: SignupDto) {
    return this.auth.signup(dto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: MINUTE } })
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    return this.startSession(res, await this.auth.login(dto));
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  async logout(@CurrentUser() user: AuthenticatedUser, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(user.id, user.sessionId);
    res.clearCookie(AUTH_COOKIE, cookieOptions());
    return { message: 'Logged out' };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async me(@CurrentUser() user: AuthenticatedUser) {
    return { user: await this.auth.me(user.id) };
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 3, ttl: MINUTE } })
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.auth.forgotPassword(dto);
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: MINUTE } })
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.auth.resetPassword(dto);
  }

  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 5, ttl: MINUTE } })
  async changePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ChangePasswordDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const session = await this.auth.changePassword(user.id, dto);
    this.startSession(res, session);
    return { message: 'Password changed. Other devices have been signed out.', user: session.user };
  }

  /** The token goes only into the httpOnly cookie; the body carries the public user profile. */
  private startSession(res: Response, session: IssuedSession) {
    res.cookie(AUTH_COOKIE, session.token, { ...cookieOptions(), maxAge: session.expiresInSeconds * 1000 });
    return { user: session.user };
  }
}
