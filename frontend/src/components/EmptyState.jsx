export default function EmptyState({ title, message, actionLabel, onAction }) {
  return (
    <div className="w-full min-h-48 flex flex-col items-center justify-center text-center px-4">
      <svg className="w-14 h-14 text-gray-300 mb-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M4 7h16v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7z" />
        <path d="M9 7V5a3 3 0 0 1 6 0v2" />
      </svg>
      <h3 className="text-lg font-semibold text-gray-700">{title}</h3>
      <p className="text-sm text-gray-400 mt-1 max-w-md">{message}</p>
      {actionLabel && onAction && (
        <button type="button" className="btn-primary mt-4" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}

