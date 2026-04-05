import WeeklySuggestedSetCard from "./WeeklySuggestedSetCard";

export default function WeeklySuggestedSetsSection({
  roadmapWeek,
  onStartSet,
}) {
  if (!roadmapWeek) {
    return null;
  }

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border bg-white p-5 shadow-sm">
        <h2 className="text-xl font-semibold text-slate-900">
          Week {roadmapWeek.weekNumber}: {roadmapWeek.title}
        </h2>
        <p className="mt-2 text-sm text-slate-600">{roadmapWeek.description}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {(roadmapWeek.suggestedSets || []).map((setItem) => (
          <WeeklySuggestedSetCard
            key={setItem.id}
            setItem={setItem}
            onStart={onStartSet}
          />
        ))}
      </div>
    </div>
  );
}
