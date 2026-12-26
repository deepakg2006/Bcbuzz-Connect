const STATUS_STYLES = {
  confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  in_progress: 'bg-teal-50 text-teal-800 border-teal-200',
  completed: 'bg-zinc-100 text-zinc-700 border-zinc-200',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  no_show: 'bg-zinc-100 text-zinc-500 border-zinc-200',
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  inactive: 'bg-zinc-100 text-zinc-600 border-zinc-200',
};

const LABELS = {
  in_progress: 'In Progress',
  no_show: 'No Show',
};

export function StatusBadge({ status }) {
  const key = String(status || '').toLowerCase();
  const style = STATUS_STYLES[key] || 'bg-zinc-100 text-zinc-700 border-zinc-200';
  const label = LABELS[key] || key.charAt(0).toUpperCase() + key.slice(1);
  return (
    <span className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-md border ${style}`}>
      {label}
    </span>
  );
}
