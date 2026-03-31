import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

interface WalletCardProps {
  balance: number
  currency?: string
}

export function WalletCard({ balance }: WalletCardProps) {
  return (
    <Card className="bg-gradient-to-br from-primary/10 to-accent/10 border-primary/20">
      <CardHeader>
        <CardTitle className="text-sm font-medium text-muted-foreground">Wallet Balance</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-1">
          <div className="text-4xl font-bold text-primary">
            ₦{Number(balance || 0).toFixed(2)}
          </div>
          <p className="text-xs text-muted-foreground">Available credit</p>
        </div>

        <div className="flex gap-2">
          <Button size="sm" className="flex-1">Add Funds</Button>
          <Button size="sm" variant="outline" className="flex-1">Withdraw</Button>
        </div>
      </CardContent>
    </Card>
  )
}