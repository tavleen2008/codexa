import React from 'react';
import { cn } from "../../lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className="flex h-6 w-6 items-center justify-center rounded bg-primary text-background font-bold text-xs">
        C
      </div>
      <span className="font-semibold text-primary tracking-tight">Codexa</span>
    </div>
  );
}
