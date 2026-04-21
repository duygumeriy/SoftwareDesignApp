import React from 'react';
import { cn } from '@/lib/utils';

export interface SectionHeaderProps {
  title: string;
  description?: string;
  className?: string;
  actions?: React.ReactNode;
  as?: 'h1' | 'h2';
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  description,
  className,
  actions,
  as: Tag = 'h1',
}) => {
  return (
    <div className={cn('flex flex-col gap-1 md:flex-row md:items-center md:justify-between', className)}>
      <div>
        <Tag className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
          {title}
        </Tag>
        {description != null && description !== '' && (
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {actions != null && <div className="mt-2 flex shrink-0 items-center gap-2 md:mt-0">{actions}</div>}
    </div>
  );
};
