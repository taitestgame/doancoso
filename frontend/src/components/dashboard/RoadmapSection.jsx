import RoadmapWeekCard from "./RoadmapWeekCard";
import WeaknessSummaryCard from "./WeaknessSummaryCard";

export default function RoadmapSection({
  roadmap,
  onWeekClick,
}) {
  if (!roadmap) {
    return (
      <div className="rounded-3xl border border-dashed p-5 text-sm text-slate-500">
        No roadmap yet.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        <WeaknessSummaryCard
          title="Weakest skill"
          primary={roadmap.weakestSkillLabel || roadmap.weakestSkill}
          secondary={`Code: ${roadmap.weakestSkill || "N/A"}`}
        />
        <WeaknessSummaryCard
          title="Weakest part"
          primary={roadmap.weakestPart ? `Part ${roadmap.weakestPart}` : "Mixed"}
          secondary={
            roadmap.analytics?.topWeakSubskills?.length
              ? roadmap.analytics.topWeakSubskills.join(", ")
              : ""
          }
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {(roadmap.weeks || []).map((week) => (
          <RoadmapWeekCard
            key={week.id}
            week={week}
            onClick={onWeekClick}
          />
        ))}
      </div>
    </div>
  );
}
