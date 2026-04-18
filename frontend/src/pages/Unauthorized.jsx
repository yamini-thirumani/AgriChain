import { Link } from "react-router-dom";
import { usePageTitle } from "../hooks/usePageTitle";

export default function Unauthorized() {
  usePageTitle("Access Denied");
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-6 text-center">
      <p className="text-6xl font-bold text-gray-300 mb-2">403</p>
      <h1 className="text-xl font-semibold text-gray-800 mb-2">Access denied</h1>
      <p className="text-gray-600 max-w-md mb-6">You do not have permission to view this page.</p>
      <Link to="/login" className="btn-primary">
        Go to sign in
      </Link>
    </div>
  );
}
