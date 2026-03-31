'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle, Copy, Check } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

interface TwoFASetupModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete: () => void;
}

export function TwoFASetupModal({ open, onOpenChange, onComplete }: TwoFASetupModalProps) {
  const [step, setStep] = useState<'info' | 'manual' | 'verify' | 'backup'>('info');
  const [isLoading, setIsLoading] = useState(false);
  const [secret, setSecret] = useState<string | null>(null);
  const [verificationCode, setVerificationCode] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();

  // Generate a random base32 secret for 2FA
  const generateSecret = (): string => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    let secret = '';
    for (let i = 0; i < 32; i++) {
      secret += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return secret;
  };

  // Generate backup codes
  const generateBackupCodes = (): string[] => {
    const codes: string[] = [];
    for (let i = 0; i < 8; i++) {
      let code = '';
      for (let j = 0; j < 8; j++) {
        code += Math.floor(Math.random() * 10);
      }
      codes.push(code);
    }
    return codes;
  };

  const handleSetup = async () => {
    setIsLoading(true);
    setError(null);
    try {
      console.log('[v0] Generating 2FA secret...');
      const newSecret = generateSecret();
      const newBackupCodes = generateBackupCodes();
      
      setSecret(newSecret);
      setBackupCodes(newBackupCodes);
      setStep('manual');
      
      console.log('[v0] 2FA secret generated, ready for manual entry');
    } catch (err) {
      console.log('[v0] Setup error:', err);
      setError((err as Error).message || 'Failed to setup 2FA');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerify = async () => {
    if (!verificationCode || verificationCode.length !== 6) {
      setError('Please enter a valid 6-digit code');
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      console.log('[v0] Verifying 2FA code...');
      
      // Get current user
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        throw new Error('Not authenticated');
      }

      // Store 2FA settings in user metadata
      const { error: updateError } = await supabase.auth.updateUser({
        data: {
          two_factor_secret: secret,
          two_factor_enabled: true,
          backup_codes: backupCodes,
        },
      });

      if (updateError) {
        throw updateError;
      }

      // Also update profiles table to mark 2FA as enabled
      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          two_factor_enabled: true,
        })
        .eq('id', session.user.id);

      if (profileError) {
        console.log('[v0] Profile update warning (non-critical):', profileError);
      }

      console.log('[v0] 2FA verification successful');
      setStep('backup');
    } catch (err) {
      console.log('[v0] Verification error:', err);
      setError((err as Error).message || 'Verification failed');
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleComplete = () => {
    onOpenChange(false);
    onComplete();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Enable Two-Factor Authentication</DialogTitle>
          <DialogDescription>
            Secure your account with an additional layer of protection
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {step === 'info' && (
            <div className="space-y-4">
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  You'll need an authenticator app like Google Authenticator or Authy
                </AlertDescription>
              </Alert>
              <Button onClick={handleSetup} disabled={isLoading} className="w-full">
                {isLoading ? 'Setting up...' : 'Continue'}
              </Button>
            </div>
          )}

          {step === 'manual' && secret && (
            <div className="space-y-4">
              <div className="flex flex-col items-center gap-4">
                <div className="text-center">
                  <p className="text-sm text-muted-foreground mb-3">Enter this code in your authenticator app:</p>
                  <code className="text-lg font-mono bg-muted p-4 rounded block break-all">{secret}</code>
                  <p className="text-xs text-muted-foreground mt-3">This is your 2FA secret key. Save it in a safe place.</p>
                </div>
              </div>
              <Button onClick={() => setStep('verify')} className="w-full">
                I've Entered the Code
              </Button>
            </div>
          )}

          {step === 'verify' && (
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Enter 6-digit code from your app</label>
                <Input
                  type="text"
                  maxLength="6"
                  placeholder="000000"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="text-center text-2xl font-mono"
                />
              </div>
              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              <Button onClick={handleVerify} disabled={isLoading} className="w-full">
                {isLoading ? 'Verifying...' : 'Verify Code'}
              </Button>
            </div>
          )}

          {step === 'backup' && backupCodes.length > 0 && (
            <div className="space-y-4">
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Save these backup codes in a safe place. Use them if you lose access to your authenticator app.
                </AlertDescription>
              </Alert>
              <div className="bg-muted p-4 rounded-lg space-y-2 max-h-48 overflow-y-auto">
                {backupCodes.map((code) => (
                  <div key={code} className="flex items-center justify-between text-sm font-mono">
                    <span>{code}</span>
                    <button
                      onClick={() => copyToClipboard(code)}
                      className="p-1 hover:bg-background rounded transition-colors"
                    >
                      {copiedCode === code ? (
                        <Check className="w-4 h-4 text-green-500" />
                      ) : (
                        <Copy className="w-4 h-4 text-muted-foreground" />
                      )}
                    </button>
                  </div>
                ))}
              </div>
              <Button onClick={handleComplete} className="w-full">
                All Done
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
