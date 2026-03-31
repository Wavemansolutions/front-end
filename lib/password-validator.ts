export interface PasswordStrength {
  score: number; // 0-100
  isValid: boolean;
  feedback: string[];
  requirements: {
    minLength: boolean;
    hasUppercase: boolean;
    hasLowercase: boolean;
    hasNumbers: boolean;
    hasSpecialChars: boolean;
  };
}

export const PASSWORD_REQUIREMENTS = {
  minLength: 12,
  specialChars: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/,
};

export function validatePassword(password: string): PasswordStrength {
  const feedback: string[] = [];
  const requirements = {
    minLength: password.length >= PASSWORD_REQUIREMENTS.minLength,
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasNumbers: /[0-9]/.test(password),
    hasSpecialChars: PASSWORD_REQUIREMENTS.specialChars.test(password),
  };

  // Calculate score
  let score = 0;
  if (requirements.minLength) score += 20;
  if (requirements.hasUppercase) score += 20;
  if (requirements.hasLowercase) score += 20;
  if (requirements.hasNumbers) score += 20;
  if (requirements.hasSpecialChars) score += 20;

  // Generate feedback
  if (!requirements.minLength) {
    feedback.push(`Password must be at least ${PASSWORD_REQUIREMENTS.minLength} characters`);
  }
  if (!requirements.hasUppercase) {
    feedback.push('Password must contain at least one uppercase letter (A-Z)');
  }
  if (!requirements.hasLowercase) {
    feedback.push('Password must contain at least one lowercase letter (a-z)');
  }
  if (!requirements.hasNumbers) {
    feedback.push('Password must contain at least one number (0-9)');
  }
  if (!requirements.hasSpecialChars) {
    feedback.push('Password must contain at least one special character (!@#$%^&*...)');
  }

  return {
    score,
    isValid: score === 100,
    feedback,
    requirements,
  };
}

export function getPasswordStrengthLabel(score: number): string {
  if (score < 40) return 'Weak';
  if (score < 60) return 'Fair';
  if (score < 80) return 'Good';
  if (score < 100) return 'Strong';
  return 'Very Strong';
}

export function getPasswordStrengthColor(score: number): string {
  if (score < 40) return '#ef4444'; // red
  if (score < 60) return '#f97316'; // orange
  if (score < 80) return '#eab308'; // yellow
  if (score < 100) return '#84cc16'; // lime
  return '#22c55e'; // green
}
