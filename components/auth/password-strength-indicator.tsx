import { validatePassword, getPasswordStrengthLabel, getPasswordStrengthColor } from '@/lib/password-validator';
import { Check, X } from 'lucide-react';

interface PasswordStrengthIndicatorProps {
  password: string;
  showRequirements?: boolean;
}

export function PasswordStrengthIndicator({ password, showRequirements = true }: PasswordStrengthIndicatorProps) {
  const validation = validatePassword(password);
  const { score, requirements, feedback } = validation;
  const label = getPasswordStrengthLabel(score);
  const color = getPasswordStrengthColor(score);

  return (
    <div className="space-y-3">
      {/* Strength Bar */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium">Password Strength</span>
          <span className="text-sm" style={{ color }}>
            {label}
          </span>
        </div>
        <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full transition-all duration-300"
            style={{
              width: `${score}%`,
              backgroundColor: color,
            }}
          />
        </div>
      </div>

      {/* Requirements List */}
      {showRequirements && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">Requirements:</p>
          <ul className="space-y-1 text-xs">
            <li className="flex items-center gap-2">
              {requirements.minLength ? (
                <Check className="w-4 h-4 text-green-500" />
              ) : (
                <X className="w-4 h-4 text-red-500" />
              )}
              <span>At least 12 characters</span>
            </li>
            <li className="flex items-center gap-2">
              {requirements.hasUppercase ? (
                <Check className="w-4 h-4 text-green-500" />
              ) : (
                <X className="w-4 h-4 text-red-500" />
              )}
              <span>One uppercase letter (A-Z)</span>
            </li>
            <li className="flex items-center gap-2">
              {requirements.hasLowercase ? (
                <Check className="w-4 h-4 text-green-500" />
              ) : (
                <X className="w-4 h-4 text-red-500" />
              )}
              <span>One lowercase letter (a-z)</span>
            </li>
            <li className="flex items-center gap-2">
              {requirements.hasNumbers ? (
                <Check className="w-4 h-4 text-green-500" />
              ) : (
                <X className="w-4 h-4 text-red-500" />
              )}
              <span>One number (0-9)</span>
            </li>
            <li className="flex items-center gap-2">
              {requirements.hasSpecialChars ? (
                <Check className="w-4 h-4 text-green-500" />
              ) : (
                <X className="w-4 h-4 text-red-500" />
              )}
              <span>One special character (!@#$%^&*...)</span>
            </li>
          </ul>
        </div>
      )}

      {/* Feedback Messages */}
      {feedback.length > 0 && (
        <div className="text-xs text-amber-600 space-y-1">
          {feedback.map((msg, idx) => (
            <p key={idx}>• {msg}</p>
          ))}
        </div>
      )}
    </div>
  );
}
