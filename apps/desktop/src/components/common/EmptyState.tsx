import React from 'react';
import { cn } from "../../lib/utils";

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center justify-center text-center p-8 h-full min-h-[400px]", className)}>
      {icon && <div className="mb-4 text-muted">{icon}</div>}
      <h3 className="mb-2 text-lg font-semibold text-primary">{title}</h3>
      {description && <p className="mb-6 text-sm text-secondary max-w-sm">{description}</p>}
      {action && <div>{action}</div>}
    </div>
  );
}
