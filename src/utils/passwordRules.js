const COMMON_WEAK_PASSWORDS = new Set([
  'password',
  'password123',
  'password1234',
  '12345678',
  '123456789',
  '1234567890',
  'qwerty123',
  'admin123',
  'edulearn123',
  'welcome123',
  'abc12345',
  'letmein123',
]);

export function evaluatePassword(password = '', { email = '', name = '' } = {}) {
  const value = String(password);
  const lower = value.toLowerCase();

  const emailLocal = email ? String(email).split('@')[0].toLowerCase().trim() : '';
  const nameTokens = name
    ? String(name)
        .toLowerCase()
        .split(/\s+/)
        .filter((t) => t.length >= 3)
    : [];

  const isCommon = value.length > 0 && COMMON_WEAK_PASSWORDS.has(lower);
  const containsEmail = emailLocal.length >= 3 && lower.includes(emailLocal);
  const containsName = nameTokens.some((token) => lower.includes(token));

  const checks = [
    {
      id: 'length',
      label: 'At least 8 characters (max 64)',
      passed: value.length >= 8 && value.length <= 64,
    },
    {
      id: 'uppercase',
      label: 'One uppercase letter (A–Z)',
      passed: /[A-Z]/.test(value),
    },
    {
      id: 'lowercase',
      label: 'One lowercase letter (a–z)',
      passed: /[a-z]/.test(value),
    },
    {
      id: 'number',
      label: 'One number (0–9)',
      passed: /[0-9]/.test(value),
    },
    {
      id: 'special',
      label: 'One special character (!@#$%^&*)',
      passed: /[^A-Za-z0-9\s]/.test(value),
    },
    {
      id: 'notCommon',
      label: 'Not a common password or your name/email',
      passed: value.length > 0 && !isCommon && !containsEmail && !containsName,
    },
  ];

  const passedCoreCount = checks.filter((c) => c.id !== 'notCommon' && c.passed).length;
  const allPassed = checks.every((c) => c.passed);

  let score = 0; // 0 to 4
  if (value.length === 0) {
    score = 0;
  } else if (isCommon || containsEmail || passedCoreCount <= 2) {
    score = 1;
  } else if (passedCoreCount === 3) {
    score = 2;
  } else if (passedCoreCount === 4 || (passedCoreCount === 5 && !allPassed)) {
    score = 3;
  } else if (allPassed) {
    score = 4;
  }

  const levels = {
    0: { label: '', color: 'text-slate-400', bar: 'bg-slate-200' },
    1: { label: 'Weak', color: 'text-red-600', bar: 'bg-red-500' },
    2: { label: 'Fair', color: 'text-amber-600', bar: 'bg-amber-500' },
    3: { label: 'Good', color: 'text-blue-600', bar: 'bg-blue-500' },
    4: { label: 'Strong', color: 'text-emerald-600', bar: 'bg-emerald-500' },
  };

  return {
    checks,
    score,
    allPassed,
    isCommon,
    containsEmail,
    containsName,
    ...levels[score],
  };
}