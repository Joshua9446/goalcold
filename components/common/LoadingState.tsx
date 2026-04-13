/**
 * LoadingState - Loading and empty state components
 * 
 * Used when:
 * - Data is being fetched
 * - No data available
 * - Retry after error
 */

import { LucideIcon, Inbox, AlertCircle, RotateCw } from "lucide-react";

export function LoadingSpinner() {
  return (
    <div className="flex items-center justify-center py-8">
      <div className="animate-spin">
        <div className="w-8 h-8 border-4 border-outline-variant border-t-primary rounded-full" />
      </div>
    </div>
  );
}

export function LoadingCard() {
  return (
    <div className="p-4 bg-surface-container-low border-l-4 border-outline-variant/20 animate-pulse">
      <div className="space-y-2">
        <div className="h-4 bg-surface-container w-3/4 rounded" />
        <div className="h-3 bg-surface-container w-1/2 rounded" />
      </div>
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: LucideIcon;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export function EmptyState({
  title,
  description,
  icon: Icon = Inbox,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <Icon className="w-10 h-10 text-outline-variant mb-4" strokeWidth={1.5} />
      <h3 className="font-headline text-lg font-bold uppercase text-on-surface mb-2">
        {title}
      </h3>
      <p className="font-body text-sm text-outline-variant mb-6 max-w-xs">
        {description}
      </p>
      {action && (
        <button
          onClick={action.onClick}
          className="px-6 py-2 bg-primary text-on-primary font-headline font-bold text-sm uppercase hover:brightness-110 active:scale-95 transition-all"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}

interface ErrorStateProps {
  title: string;
  description: string;
  onRetry?: () => void;
}

export function ErrorState({
  title,
  description,
  onRetry,
}: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <AlertCircle className="w-10 h-10 text-red-500 mb-4" strokeWidth={1.5} />
      <h3 className="font-headline text-lg font-bold uppercase text-on-surface mb-2">
        {title}
      </h3>
      <p className="font-body text-sm text-outline-variant mb-6 max-w-xs">
        {description}
      </p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-6 py-2 bg-red-600 text-white font-headline font-bold text-sm uppercase hover:brightness-110 active:scale-95 transition-all"
        >
          <RotateCw className="w-4 h-4" strokeWidth={1.5} />
          Reintentar
        </button>
      )}
    </div>
  );
}
