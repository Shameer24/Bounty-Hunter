'use client';

export default function LoadingState({ progress }) {
  const { message, completed, total, targets } = progress;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-md text-center">
        <div className="text-4xl mb-6 animate-pulse">🔍</div>
        <h2 className="text-xl font-semibold text-gray-900 mb-2">{message}</h2>

        {total > 0 && (
          <>
            {/* Progress bar */}
            <div className="w-full h-3 bg-gray-200 rounded-full mb-3 overflow-hidden">
              <div
                className="h-full bg-gray-900 rounded-full transition-all duration-500 ease-out"
                style={{ width: `${pct}%` }}
              />
            </div>
            <p className="text-gray-500 text-sm mb-6">
              {completed} of {total} complete
            </p>

            {/* Target list */}
            <div className="text-left space-y-2">
              {(targets || []).map((t) => (
                <div
                  key={t.domain}
                  className={`flex items-center gap-2 text-sm px-3 py-2 rounded-lg transition-colors ${
                    t.status === 'done'
                      ? 'bg-green-50 text-green-700'
                      : 'bg-gray-50 text-gray-500'
                  }`}
                >
                  <span className="w-5 text-center">
                    {t.status === 'done' ? '✓' : (
                      <span className="inline-block w-3 h-3 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin" />
                    )}
                  </span>
                  <span className="truncate">{t.domain}</span>
                  {t.status === 'done' && t.grade && (
                    <span className={`ml-auto text-xs font-bold px-1.5 py-0.5 rounded ${gradeColor(t.grade)}`}>
                      {t.grade}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function gradeColor(grade) {
  switch (grade) {
    case 'A':
    case 'B':
      return 'bg-green-100 text-green-700';
    case 'C':
      return 'bg-amber-100 text-amber-700';
    default:
      return 'bg-red-100 text-red-700';
  }
}
