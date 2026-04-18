export default function LoadingSpinner({ message = "Loading..." }) {
  return (
    <div className="w-full min-h-48 flex flex-col items-center justify-center gap-3">
      <div className="w-10 h-10 border-4 border-green-200 border-t-green-600 rounded-full animate-spin" />
      <p className="text-sm text-gray-600">{message}</p>
    </div>
  );
}

