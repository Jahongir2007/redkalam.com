const EMAIL_RE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;
export const MAX_EMAIL_LENGTH = 254;

export const isValidEmail = (email) =>
    typeof email === "string" && email.length <= MAX_EMAIL_LENGTH && EMAIL_RE.test(email);