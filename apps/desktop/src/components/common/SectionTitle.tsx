import React from 'react';
import { cn } from "../../lib/utils";

interface SectionTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {
  title: string;
  description?: string;
}

export function SectionTitle({ title, description, className, ...props }: SectionTitleProps) {
  return (
    <div className={cn("mb-4", className)}>
      <h2 className="text-lg font-medium text-primary tracking-tight" {...props}>{title}</h2>
      {description && <p className="text-sm text-secondary mt-1">{description}</p>}
    </div>
  );
}
