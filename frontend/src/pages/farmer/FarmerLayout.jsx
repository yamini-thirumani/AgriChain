import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import Navbar from "../../components/Navbar";

const navItems = [
  { to: "/farmer/dashboard", label: "Dashboard", icon: "?" },
  { to: "/farmer/add-crop", label: "Add Crop", icon: "+" },
  { to: "/farmer/my-crops", label: "My Crops", icon: "◆" },
  { to: "/farmer/orders", label: "Orders", icon: "◇" },
];

export default function FarmerLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar onMobileMenuOpen={() => setSidebarOpen(true)} />
      {sidebarOpen ? (
        <button
          type="button"
          className="fixed inset-0 bg-black/40 z-[44] md:hidden"
          aria-label="Close menu"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}
      <aside
        className={`fixed top-16 left-0 bottom-0 w-56 bg-white border-r border-gray-200 p-3 z-[45] transition-transform duration-200 ease-out ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } md:translate-x-0`}
      >
        <nav className="space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                  isActive ? "bg-green-100 text-green-700" : "text-gray-600 hover:bg-gray-50"
                }`
              }
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      <main className="ml-0 md:ml-56 pt-16 p-4 sm:p-6 min-h-screen bg-gray-50">
        <Outlet />
      </main>
    </div>
  );
}
