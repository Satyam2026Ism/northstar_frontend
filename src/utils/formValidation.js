export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const PHONE_CHAR_REGEX = /^\+?[\d\s().-]+$/;
const SEQUENTIAL_DUMMY_NUMBERS = new Set(['1234567890', '0123456789']);

/** Validates a person or contact name field. */
export function validatePersonName(value, label = 'Name') {
  const clean = String(value ?? '').trim();
  if (!clean) {
    return `${label} is required.`;
  }
  if (clean.length < 2) {
    return `Please enter at least 2 characters for ${label.toLowerCase()}.`;
  }
  if (!/\p{L}/u.test(clean)) {
    return `Please enter a valid ${label.toLowerCase()}.`;
  }
  return '';
}

/** Validates a 10 to 15 digit Indian or international mobile number. */
export function validateMobileNumber(value) {
  const clean = String(value ?? '').trim();
  if (!clean) {
    return 'Mobile number is required.';
  }
  if (!PHONE_CHAR_REGEX.test(clean)) {
    return 'Please enter a valid mobile number using digits only (e.g. +91 98765 43210).';
  }
  const digits = clean.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) {
    return 'Please enter a valid 10 to 15 digit mobile number.';
  }
  if (/^(\d)\1+$/.test(digits) || SEQUENTIAL_DUMMY_NUMBERS.has(digits)) {
    return 'Please enter a valid mobile number.';
  }
  return '';
}

/** Validates an email address (required or optional). */
export function validateEmailAddress(value, { required = true } = {}) {
  const clean = String(value ?? '').trim();
  if (!clean) {
    return required ? 'Email address is required.' : '';
  }
  if (!EMAIL_REGEX.test(clean)) {
    return 'Please enter a valid email address (e.g. name@example.com).';
  }
  return '';
}

/** Validates a generic required text or textarea field with trimmed minimum length. */
export function validateRequiredText(value, label = 'This field', minLength = 2) {
  const clean = String(value ?? '').trim();
  if (!clean) {
    return `${label} is required.`;
  }
  if (clean.length < minLength) {
    return `Please enter at least ${minLength} characters for ${label.toLowerCase()}.`;
  }
  return '';
}

/** Focuses and scrolls smoothly to the first invalid control by field key. */
export function focusFirstInvalidField(fieldKeys, errors, getElementId = (key) => key) {
  if (typeof document === 'undefined') return;
  const firstKey = fieldKeys.find((key) => Boolean(errors[key]));
  if (!firstKey) return;
  const el = document.getElementById(getElementId(firstKey));
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.focus?.({ preventScroll: true });
  }
}
