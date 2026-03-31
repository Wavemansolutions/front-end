import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface SMSCardProps {
  balance: number;
  usedThisMonth: number;
  totalLimit: number;
}

export function SMSCard({ balance, usedThisMonth, totalLimit }: SMSCardProps) {
  const usagePercentage = (usedThisMonth / totalLimit) * 100;
  const remainingBalance = totalLimit - usedThisMonth;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium text-muted-foreground">SMS Balance</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-end gap-2">
            <div>
              <p className="text-3xl font-bold text-accent">{balance}</p>
              <p className="text-xs text-muted-foreground">SMS Credits</p>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>This Month Usage</span>
            <span>{usedThisMonth} / {totalLimit}</span>
          </div>
          <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-accent to-primary rounded-full transition-all"
              style={{ width: `${Math.min(usagePercentage, 100)}%` }}
            />
          </div>
          <p className="text-xs text-muted-foreground text-right">{remainingBalance} remaining</p>
        </div>

        <Button size="sm" className="w-full" variant="outline">Buy More SMS</Button>
      </CardContent>
    </Card>
  );
}
