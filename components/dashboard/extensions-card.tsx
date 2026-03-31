import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface Extension {
  id: string;
  number: string;
  status: 'active' | 'inactive';
  name: string;
  lastActive?: string;
}

interface ExtensionsCardProps {
  extensions: Extension[];
}

export function ExtensionsCard({ extensions }: ExtensionsCardProps) {
  const activeCount = extensions.filter(e => e.status === 'active').length;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium">Active Extensions</CardTitle>
          <Badge variant="default" className="bg-accent">
            {activeCount}/{extensions.length}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {extensions.map((ext) => (
            <div key={ext.id} className="flex items-center justify-between p-2 rounded-lg bg-card/50 border border-border/50">
              <div className="space-y-1">
                <p className="text-sm font-medium">{ext.name}</p>
                <p className="text-xs text-muted-foreground">{ext.number}</p>
              </div>
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${ext.status === 'active' ? 'bg-green-500' : 'bg-red-500'}`} />
                <span className="text-xs font-medium capitalize">{ext.status}</span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
