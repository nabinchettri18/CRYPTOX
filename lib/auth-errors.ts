export function getPublicAuthError(error: unknown, fallback = "Something went wrong. Please try again."): string {
  const message = error instanceof Error ? error.message : typeof error === "string" ? error : "";
  const normalized = message.toLowerCase();

  if (normalized.includes("invalid login credentials") || normalized.includes("invalid credentials") || normalized.includes("invalid password")) {
    return "Invalid email or password.";
  }
  if (normalized.includes("email") && (normalized.includes("already") || normalized.includes("registered") || normalized.includes("exists"))) {
    return "An account with this email may already exist. Try signing in.";
  }
  if (normalized.includes("password") && (normalized.includes("weak") || normalized.includes("short") || normalized.includes("length"))) {
    return "Please choose a stronger password.";
  }
  if (normalized.includes("rate limit") || normalized.includes("too many requests")) {
    return "Too many attempts. Please wait a moment and try again.";
  }
  if (normalized.includes("network") || normalized.includes("fetch") || normalized.includes("connection")) {
    return "Connection error. Check your internet and try again.";
  }
  if (normalized.includes("email confirmation") || normalized.includes("confirm email") || normalized.includes("signups") || normalized.includes("signup")) {
    return "Account registration is temporarily unavailable. Please try again later.";
  }
  if (normalized.includes("factor") || normalized.includes("challenge") || normalized.includes("mfa") || normalized.includes("authenticator") || normalized.includes("code")) {
    return "We couldn't verify your authenticator code. Please try again.";
  }

  // Do not expose provider errors, internal configuration, database details or stack traces.
  return fallback;
}
