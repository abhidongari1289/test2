/**
 * Server-side password policy (security rule 19, binding `passwordStrengthCheck`).
 * Every path that sets a password calls this. Client-side hints are UX only.
 *
 * Returns a human-readable reason when the password is too weak, or null when it is acceptable.
 */
export const PASSWORD_MIN_LENGTH = 8;
// bcrypt only uses the first 72 bytes; refuse longer input instead of silently truncating it.
export const PASSWORD_MAX_LENGTH = 72;

const COMMON_PASSWORDS = new Set([
  'password', 'password1', 'password123', 'passw0rd', '12345678', '123456789', '1234567890',
  'qwerty123', 'qwertyuiop', 'iloveyou1', 'welcome1', 'welcome123', 'admin123', 'letmein1',
  'abc12345', 'abcd1234', 'football1', 'monkey123', 'sunshine1', 'princess1', 'trustno1',
  'changeme1', 'p@ssw0rd', 'p@ssword1', 'qwerty1234', '11111111', '00000000', 'baseball1',
]);

export function checkPasswordStrength(
  password: string,
  context: { email?: string; username?: string } = {},
): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters`;
  }
  if (Buffer.byteLength(password, 'utf8') > PASSWORD_MAX_LENGTH) {
    return `Password must be at most ${PASSWORD_MAX_LENGTH} characters`;
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must contain at least one letter and one number';
  }
  const lower = password.toLowerCase();
  if (COMMON_PASSWORDS.has(lower)) {
    return 'This password is too common; choose another';
  }
  if (/^(.)\1+$/.test(password)) {
    return 'Password cannot be a single repeated character';
  }
  const emailLocal = context.email?.split('@')[0]?.toLowerCase();
  const username = context.username?.toLowerCase();
  for (const personal of [emailLocal, username]) {
    if (personal && personal.length >= 3 && lower.includes(personal)) {
      return 'Password must not contain your username or email';
    }
  }
  return null;
}
