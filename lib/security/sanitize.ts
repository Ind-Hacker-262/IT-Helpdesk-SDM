const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F\u200B-\u200D\uFEFF]/g;
const MULTILINE_CONTROL_CHARS_RE = /[\u0000-\u0009\u000B-\u001F\u007F\u200B-\u200D\uFEFF]/g;
const HTML_TAGS_RE = /<[^>]*>/g;
const ANGLE_BRACKETS_RE = /[<>]/g;

/** Strip HTML/control characters and normalize single-line user input on client and server. */
export function sanitizeText(value: string): string {
  return value
    .replace(CONTROL_CHARS_RE, " ")
    .replace(HTML_TAGS_RE, "")
    .replace(ANGLE_BRACKETS_RE, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Strip HTML/unsafe control characters while preserving intentional newlines. */
export function sanitizeMultilineText(value: string): string {
  return value
    .replace(/\r\n?/g, "\n")
    .replace(MULTILINE_CONTROL_CHARS_RE, "")
    .replace(HTML_TAGS_RE, "")
    .replace(ANGLE_BRACKETS_RE, "")
    .replace(/[ \t]+\n/g, "\n")
    .trim();
}

/** Validate a sanitized phone string as a real 10-digit number (allowing optional +91 or 0 prefix). */
export function isValidPhoneNumber(value: string): boolean {
  const cleaned = sanitizeText(value);
  if (!cleaned || !/^[+0-9()\s-]+$/.test(cleaned)) {
    return false;
  }

  const digits = cleaned.replace(/\D/g, "");
  const isAcceptedLength =
    digits.length === 10 ||
    (digits.length === 11 && digits.startsWith("0")) ||
    (digits.length === 12 && digits.startsWith("91"));

  if (!isAcceptedLength) {
    return false;
  }

  const subscriberDigits = digits.slice(-10);
  if (/^(\d)\1{9}$/.test(subscriberDigits)) {
    return false;
  }

  return true;
}
