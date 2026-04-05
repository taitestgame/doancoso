export default function WeaknessSummaryCard({
  title,
  primary,
  secondary,
}) {
  return (
    <div className="rounded-2xl border bg-white p-4 shadow-sm">
      <p className="text-sm text-slate-500">{title}</p>
      <p className="mt-2 text-lg font-semibold text-slate-900">
        {primary || "No data"}
      </p>
      <p className="mt-1 text-sm text-slate-600">{secondary || ""}</p>
    </div>
  );
}
