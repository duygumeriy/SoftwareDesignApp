import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export interface ChartContainerProps {
  title: string;
  description?: string;
  className?: string;
  children: React.ReactNode;
  isLoading?: boolean;
  emptyMessage?: string;
  isEmpty?: boolean;
}

export const ChartContainer: React.FC<ChartContainerProps> = ({
  title,
  description,
  className,
  children,
  isLoading = false,
  emptyMessage = 'Veri bulunamadı',
  isEmpty = false,
}) => {
  return (
    <Card className={cn(className)}>
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
        {description != null && description !== '' && (
          <CardDescription>{description}</CardDescription>
        )}
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex h-[300px] items-center justify-center rounded-md border border-dashed bg-muted/30">
            <p className="text-sm text-muted-foreground">Yükleniyor…</p>
          </div>
        ) : isEmpty ? (
          <div className="flex h-[300px] items-center justify-center rounded-md border border-dashed bg-muted/30">
            <p className="text-sm text-muted-foreground">{emptyMessage}</p>
          </div>
        ) : (
          children
        )}
      </CardContent>
    </Card>
  );
};
