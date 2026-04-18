import { Link } from "react-router-dom";
import { usePageTitle } from "../hooks/usePageTitle";

export default function NotFound() {
  usePageTitle("Page Not Found");

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-6">
      <p className="text-7xl font-bold text-gray-300">404</p>
      <h1 className="text-xl font-semibold text-gray-800 mt-4">Page not found</h1>
      <p className="text-gray-500 text-center mt-2 max-w-md">The page you requested does not exist or has been moved.</p>
      <Link to="/login" className="btn-primary mt-8">
        Go Home
      </Link>
    </div>
  );
}
