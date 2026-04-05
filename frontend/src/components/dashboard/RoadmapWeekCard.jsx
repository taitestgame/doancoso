export default function RoadmapWeekCard({ week, onClick }) {
  return (
    <button
      type="button"
      onClick={() => onClick?.(week)}
      className="w-full rounded-3xl border bg-white p-5 text-left shadow-sm transition hover:border-blue-300 hover:bg-blue-50"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="inline-flex rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
            Week {week.weekNumber}
          </div>
          <h3 className="mt-3 text-base font-semibold text-slate-900">
            {week.title}
          </h3>
        </div>
        <span className="rounded-full border px-3 py-1 text-xs text-slate-600">
          {week.status}
        </span>
      </div>

      <p className="mt-3 text-sm text-slate-600">{week.description}</p>

      <div className="mt-4 space-y-2 text-sm text-slate-600">
        <div>Focus skill: {week.focusSkill}</div>
        <div>Focus part: {week.focusPart ? `Part ${week.focusPart}` : "Mixed"}</div>
        <div>Suggested sets: {week.suggestedSets?.length || 0}</div>
      </div>
    </button>
  );
}
