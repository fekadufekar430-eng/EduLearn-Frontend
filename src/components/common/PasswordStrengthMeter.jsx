import { Check, X, AlertCircle } from 'lucide-react';
import { evaluatePassword } from '../../utils/passwordRules';

export default function PasswordStrengthMeter({
  password = '',
  email = '',
  name = '',
  showErrors = false,
}) {
  const result = evaluatePassword(password, { email, name });

  // Hide checklist until user starts typing or tries to submit a weak password
  if (!password && !showErrors) {
    return null;
  }

  return (
    <div
      className={`mt-2.5 rounded-lg border p-3 transition-colors ${
        showErrors && !result.allPassed
          ? 'border-red-200 bg-red-50/70'
          : 'border-slate-200/90 bg-slate-50/70'
      }`}
      aria-live="polite"
    >
      {/* Strength Label & 4-Segment Bar */}
      <div className="flex items-center justify-between text-[11px] font-medium">
        <span className="text-slate-600">Password strength</span>
        <span className={`font-semibold ${result.color}`}>
          {password ? result.label : showErrors ? 'Required' : ''}
        </span>
      </div>

      <div className="mt-1.5 grid grid-cols-4 gap-1.5">
        {[1, 2, 3, 4].map((segment) => (
          <div
            key={segment}
            className={`h-1.5 rounded-full transition-all duration-200 ${
              segment <= result.score ? result.bar : 'bg-slate-200'
            }`}
          />
        ))}
      </div>

      {/* Warning message when user tries to submit weak password */}
      {showErrors && !result.allPassed && (
        <div className="mt-2.5 flex items-start gap-1.5 text-[11px] font-medium text-red-700">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            Please satisfy all security requirements below before continuing.
          </span>
        </div>
      )}

      {/* Live Requirements Checklist */}
      <ul className="mt-2.5 space-y-1">
        {result.checks.map((item) => {
          const isFailedAlert = !item.passed && showErrors;
          return (
            <li
              key={item.id}
              className={`flex items-center gap-1.5 text-[11px] transition-colors ${
                item.passed
                  ? 'text-emerald-700'
                  : isFailedAlert
                    ? 'font-medium text-red-600'
                    : 'text-slate-500'
              }`}
            >
              {item.passed ? (
                <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
              ) : (
                <X
                  className={`h-3.5 w-3.5 shrink-0 ${
                    isFailedAlert ? 'text-red-500' : 'text-slate-400'
                  }`}
                />
              )}
              <span>{item.label}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}