// Same box as NutritionistCard, with grey blocks where its content goes.
function NutritionistCardSkeleton() {
  return (
    <div
      data-testid="skeleton-card"
      className="flex flex-col gap-4 rounded-card bg-surface p-6 shadow-card md:flex-row md:items-start md:px-8"
    >
      <div className="flex flex-1 items-center gap-6">
        <div className="size-18 shrink-0 rounded-full bg-skeleton" />
        <div className="flex flex-col gap-2">
          <div className="h-5 w-40 rounded-card bg-skeleton" />
          <div className="h-3 w-28 rounded-card bg-skeleton" />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <div className="h-8 w-full rounded-card bg-skeleton md:w-56.5" />
        <div className="h-8 w-full rounded-card bg-skeleton md:w-56.5" />
      </div>
    </div>
  )
}

export default NutritionistCardSkeleton
