/**
 * SkeletonLoaders - Specialized loading skeletons for different components
 * 
 * Provides realistic placeholders while data loads:
 * - CourtCardSkeleton - Individual court/plan card
 * - CourtListSkeleton - Multiple court cards
 * - MapSkeleton - Full screen map placeholder
 * - RankingsSkeleton - Rankings panel skeleton
 * - DetailSheetSkeleton - Court detail panel skeleton
 * - ActivityListSkeleton - Activity screen list
 */

/**
 * Reusable pulse animation for skeleton elements
 */
function SkeletonPulse({ className = "" }: { className?: string }) {
  return <div className={`bg-surface-container/50 animate-pulse ${className}`} />;
}

/**
 * Single court/plan card skeleton
 * Matches the height and layout of actual court cards
 */
export function CourtCardSkeleton() {
  return (
    <div className="p-4 bg-surface-container-low border border-outline-variant/10 space-y-3">
      <div className="flex items-start justify-between gap-3">
        {/* Court name and info */}
        <div className="flex-1 space-y-2">
          <SkeletonPulse className="h-5 w-3/4 rounded" />
          <SkeletonPulse className="h-4 w-1/2 rounded" />
        </div>
        {/* Activity badge */}
        <SkeletonPulse className="h-6 w-16 rounded-full" />
      </div>

      {/* Court stats */}
      <div className="grid grid-cols-3 gap-2">
        <SkeletonPulse className="h-8 rounded" />
        <SkeletonPulse className="h-8 rounded" />
        <SkeletonPulse className="h-8 rounded" />
      </div>

      {/* Distance and button */}
      <div className="flex items-center justify-between pt-2">
        <SkeletonPulse className="h-4 w-20 rounded" />
        <SkeletonPulse className="h-10 w-20 rounded" />
      </div>
    </div>
  );
}

/**
 * List of multiple court card skeletons
 */
export function CourtListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <CourtCardSkeleton key={i} />
      ))}
    </div>
  );
}

/**
 * Full screen map loading skeleton
 */
export function MapSkeleton() {
  return (
    <div className="w-full h-screen bg-surface-container/30 flex flex-col items-center justify-center gap-4">
      {/* Map placeholder */}
      <div className="absolute inset-0 bg-gradient-to-b from-surface-container to-surface-container/50 animate-pulse" />

      {/* Floating skeleton elements (markers) */}
      <div className="absolute top-1/4 left-1/3 w-10 h-10 bg-surface-container rounded-full animate-pulse shadow-lg" />
      <div className="absolute top-2/3 right-1/4 w-8 h-8 bg-surface-container rounded-full animate-pulse shadow-lg" />
      <div className="absolute bottom-1/4 left-1/4 w-12 h-12 bg-surface-container rounded-full animate-pulse shadow-lg" />

      {/* Center spinner */}
      <div className="relative z-10 flex flex-col items-center gap-3">
        <div className="animate-spin">
          <div className="w-8 h-8 border-4 border-outline-variant border-t-primary rounded-full" />
        </div>
        <p className="text-sm text-outline-variant font-medium">Cargando mapa...</p>
      </div>
    </div>
  );
}

/**
 * Court detail sheet skeleton
 * Shown when opening court details
 */
export function DetailSheetSkeleton() {
  return (
    <div className="space-y-4 p-4">
      {/* Header */}
      <div className="space-y-2">
        <SkeletonPulse className="h-8 w-4/5 rounded" />
        <SkeletonPulse className="h-5 w-2/3 rounded" />
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-3 gap-3 py-4">
        <div className="space-y-1">
          <SkeletonPulse className="h-6 w-8 rounded" />
          <SkeletonPulse className="h-3 w-16 rounded" />
        </div>
        <div className="space-y-1">
          <SkeletonPulse className="h-6 w-8 rounded" />
          <SkeletonPulse className="h-3 w-16 rounded" />
        </div>
        <div className="space-y-1">
          <SkeletonPulse className="h-6 w-8 rounded" />
          <SkeletonPulse className="h-3 w-16 rounded" />
        </div>
      </div>

      {/* Description */}
      <div className="space-y-2">
        <SkeletonPulse className="h-4 w-full rounded" />
        <SkeletonPulse className="h-4 w-full rounded" />
        <SkeletonPulse className="h-4 w-2/3 rounded" />
      </div>

      {/* Button */}
      <SkeletonPulse className="h-12 w-full rounded mt-6" />
    </div>
  );
}

/**
 * Rankings panel skeleton
 */
export function RankingsSkeleton() {
  return (
    <div className="space-y-4 p-4">
      {/* Title */}
      <SkeletonPulse className="h-6 w-40 rounded" />

      {/* Ranking items */}
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3">
          {/* Rank badge */}
          <SkeletonPulse className="h-8 w-8 rounded-full flex-shrink-0" />

          {/* User info */}
          <div className="flex-1 space-y-1">
            <SkeletonPulse className="h-4 w-28 rounded" />
            <SkeletonPulse className="h-3 w-20 rounded" />
          </div>

          {/* Score */}
          <SkeletonPulse className="h-6 w-12 rounded" />
        </div>
      ))}
    </div>
  );
}

/**
 * Activity list skeleton
 * Used in ActivityScreen
 */
export function ActivityListSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="p-4 bg-surface-container-low border border-outline-variant/10">
          {/* Court name and district */}
          <div className="flex items-center justify-between mb-3">
            <div className="flex-1 space-y-1">
              <SkeletonPulse className="h-5 w-3/4 rounded" />
              <SkeletonPulse className="h-4 w-1/3 rounded" />
            </div>
            <SkeletonPulse className="h-6 w-12 rounded-full" />
          </div>

          {/* Stats row */}
          <div className="flex items-center gap-4">
            <SkeletonPulse className="h-4 w-24 rounded" />
            <SkeletonPulse className="h-4 w-24 rounded" />
            <SkeletonPulse className="h-4 w-24 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Profile section skeleton
 * Used in ProfileScreen
 */
export function ProfileSectionSkeleton() {
  return (
    <div className="space-y-4 p-4">
      {/* Header */}
      <div className="flex items-center gap-4">
        {/* Avatar */}
        <SkeletonPulse className="w-16 h-16 rounded-full flex-shrink-0" />

        {/* User info */}
        <div className="flex-1 space-y-2">
          <SkeletonPulse className="h-5 w-32 rounded" />
          <SkeletonPulse className="h-4 w-40 rounded" />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 pt-4">
        <div className="space-y-1">
          <SkeletonPulse className="h-6 w-12 rounded" />
          <SkeletonPulse className="h-3 w-20 rounded" />
        </div>
        <div className="space-y-1">
          <SkeletonPulse className="h-6 w-12 rounded" />
          <SkeletonPulse className="h-3 w-20 rounded" />
        </div>
      </div>
    </div>
  );
}

/**
 * Radar panel skeleton
 * Used in NearbyRadarPanel
 */
export function RadarPanelSkeleton() {
  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="px-4">
        <SkeletonPulse className="h-6 w-32 rounded" />
      </div>

      {/* Radar items */}
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="p-3 border-b border-outline-variant/10 space-y-2">
          <SkeletonPulse className="h-5 w-4/5 rounded" />
          <div className="flex items-center gap-2">
            <SkeletonPulse className="h-4 w-20 rounded" />
            <SkeletonPulse className="h-4 w-20 rounded" />
            <SkeletonPulse className="h-4 w-20 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Streak card skeleton
 * Used in gamification section
 */
export function StreakCardSkeleton() {
  return (
    <div className="p-4 bg-surface-container-low border border-outline-variant/10 space-y-3">
      {/* Title */}
      <SkeletonPulse className="h-6 w-32 rounded" />

      {/* Streak item */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <SkeletonPulse className="h-8 w-8 rounded" />
          <div className="flex-1 space-y-1">
            <SkeletonPulse className="h-4 w-3/4 rounded" />
            <SkeletonPulse className="h-3 w-1/2 rounded" />
          </div>
        </div>
      </div>
    </div>
  );
}
