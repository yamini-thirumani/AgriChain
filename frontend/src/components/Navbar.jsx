import { useAuth } from "../context/AuthContext";
import NotificationBell from "./NotificationBell";

const roleStyles = {
  farmer: "bg-green-100 text-green-700",
  retailer: "bg-amber-100 text-amber-700",
  transporter: "bg-blue-100 text-blue-700",
  consumer: "bg-purple-100 text-purple-700",
};

export default function Navbar({ onMobileMenuOpen }) {
  const { user, logout } = useAuth();
  const role = user?.role || "consumer";

  return (
    <nav className="fixed top-0 left-0 right-0 h-16 bg-white border-b border-gray-200 z-50">
      <div className="max-w-7xl mx-auto h-full px-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {onMobileMenuOpen ? (
            <button
              type="button"
              className="md:hidden p-2 rounded-lg hover:bg-gray-100 -ml-2 shrink-0"
              onClick={onMobileMenuOpen}
              aria-label="Open navigation menu"
            >
              <svg className="w-6 h-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          ) : null}
          <span className="text-xl shrink-0">🌿</span>
          <span className="font-bold text-green-700 text-lg truncate">AgriChain</span>
        </div>

        <span className={`badge shrink-0 hidden sm:inline-flex ${roleStyles[role] || roleStyles.consumer}`}>
          {role.charAt(0).toUpperCase() + role.slice(1)}
        </span>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <NotificationBell />
          <button type="button" className="btn-secondary text-sm py-1.5 px-3" onClick={logout}>
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
}
