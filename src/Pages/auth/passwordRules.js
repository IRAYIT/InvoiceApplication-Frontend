export const MIN_PASSWORD_LENGTH = 8;

/** Returns the translation key of the problem, or null when the new password is fine. */
export function passwordProblem(password, confirm) {
  if (password.length < MIN_PASSWORD_LENGTH) return "auth.passwordTooShort";
  if (!/[A-Z]/.test(password)) return "auth.passwordUppercaseRequired";
  if (!/[0-9]/.test(password)) return "auth.passwordNumberRequired";
  if (!/[^A-Za-z0-9]/.test(password)) return "auth.passwordSpecialRequired";
  if (password !== confirm) return "auth.errors.PASSWORD_MISMATCH";
  return null;
}