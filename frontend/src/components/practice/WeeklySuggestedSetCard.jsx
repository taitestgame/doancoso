export default function WeeklySuggestedSetCard({ setItem, onStart }) {
  return (
    <div className="rounded-3xl border bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">
            {setItem.title}
          </h3>
          <p className="mt-2 text-sm text-slate-600">{setItem.description}</p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
          {setItem.difficulty}
        </span>
      </div>

      <div className="mt-4 space-y-2 text-sm text-slate-600">
        <div>Focus skill: {setItem.focusSkill}</div>
        <div>Focus part: {setItem.focusPart ? `Part ${setItem.focusPart}` : "Mixed"}</div>
        <div>Questions: {setItem.questionCount}</div>
      </div>

      <button
        type="button"
        onClick={() => onStart?.(setItem)}
        className="mt-5 inline-flex w-full items-center justify-center rounded-xl bg-blue-500 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-600"
      >
        Start set
      </button>
    </div>
  );
}
