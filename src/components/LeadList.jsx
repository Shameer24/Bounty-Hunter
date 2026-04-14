'use client';

export default function LeadList({ leads, selectedDomain, onSelect }) {
  return (
    <div className="lead-list h-full overflow-y-auto">
      <div className="space-y-2 p-2">
        {leads.map((lead) => {
          const isSelected = lead.domain === selectedDomain;
          return (
            <button
              key={lead.domain}
              onClick={() => onSelect(lead)}
              className={`w-full text-left p-3 rounded-xl border transition-all ${
                isSelected
                  ? 'bg-white border-gray-300 shadow-md ring-2 ring-gray-900/10'
                  : 'bg-white border-gray-100 hover:border-gray-200 hover:shadow-sm'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-gray-900 text-sm truncate">
                    {lead.business_name}
                  </p>
                  <p className="text-xs text-gray-400 truncate">{lead.domain}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-medium text-gray-500">
                    {lead.total_score}
                  </span>
                  <GradeBadge grade={lead.grade} />
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function GradeBadge({ grade }) {
  let colorClasses;
  switch (grade) {
    case 'A':
    case 'B':
      colorClasses = 'bg-green-100 text-green-700 border-green-200';
      break;
    case 'C':
      colorClasses = 'bg-amber-100 text-amber-700 border-amber-200';
      break;
    default:
      colorClasses = 'bg-red-100 text-red-700 border-red-200';
  }

  return (
    <span className={`inline-flex items-center justify-center w-8 h-8 rounded-lg text-sm font-bold border ${colorClasses}`}>
      {grade}
    </span>
  );
}
