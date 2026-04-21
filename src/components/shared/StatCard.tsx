import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';

export type StatCardVariant = 'default' | 'muted' | 'primary' | 'success' | 'warning' | 'destructive';

const variantStyles: Record<StatCardVariant, { icon: string; bg: string }> = {
  default: { icon: 'text-foreground', bg: 'bg-muted' },
  muted: { icon: 'text-muted-foreground', bg: 'bg-muted' },
  primary: { icon: 'text-primary', bg: 'bg-primary/10' },
  success: { icon: 'text-emerald-600', bg: 'bg-emerald-500/10' },
  warning: { icon: 'text-amber-600', bg: 'bg-amber-500/10' },
  destructive: { icon: 'text-destructive', bg: 'bg-destructive/10' },
};

export interface StatCardProps {
  title: string;
  value: React.ReactNode;
  icon: LucideIcon;
  variant?: StatCardVariant;
  className?: string;
  description?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  icon: Icon,
  variant = 'default',
  className,
  description,
}) => {
  const styles = variantStyles[variant];
  return (
    <Card className={cn('overflow-hidden', className)}>
      <CardContent className="flex items-center gap-4 p-5">
        <div className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-lg', styles.bg)}>
          <Icon className={cn('h-5 w-5', styles.icon)} aria-hidden />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-2xl font-semibold tabular-nums tracking-tight">{value}</p>
          <p className="text-sm text-muted-foreground truncate">{title}</p>
          {description != null && description !== '' && (
            <p className="text-xs text-muted-foreground mt-0.5 truncate" title={description}>
              {description}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
