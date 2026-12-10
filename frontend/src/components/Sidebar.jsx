
import { useState } from "react";
import { NavLink, Link } from "react-router-dom";

import {
  LayoutDashboard,
  Camera,
  History,
  ChartNoAxesCombined,
  GraduationCap,
  Menu,
  X,
  ChevronRight,
} from "lucide-react";

const links = [
  { name: "Dashboard", path: "/", icon: LayoutDashboard },
  { name: "Take Attendance", path: "/camera", icon: Camera },
  { name: "History", path: "/history", icon: History },
  { name: "Reports", path: "/reports", icon: ChartNoAxesCombined },
];

export default function Sidebar() {
  const [menuOpen, setMenuOpen] = useState(false);

  const Brand = ({ onClick }) => (
    <Link
      to="/"
      onClick={onClick}
      aria-label="SMART ATTEND - Go to Dashboard"
      className="flex items-center gap-3 px-2 py-3 mb-8 rounded-xl hover:bg-white/5 transition"
    >
      <div className="flex items-center justify-center w-11 h-11 rounded-xl bg-red-600/15">
        <GraduationCap className="text-red-500" size={28} />
      </div>

      <div>
        <h1 className="font-bold text-lg tracking-wide text-white">
          SMART ATTEND
        </h1>
        <p className="text-xs text-gray-500">
          AI Attendance System
        </p>
      </div>
    </Link>
  );

  const navigation = (
    <>
      <Brand onClick={() => setMenuOpen(false)} />

      <p className="px-3 mb-3 text-[10px] font-semibold tracking-[2px] text-gray-600">
        MAIN MENU
      </p>

      <nav className="space-y-2">
        {links.map(({ name, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === "/"}
            onClick={() => setMenuOpen(false)}
            className={({ isActive }) =>
              `group flex items-center justify-between gap-3 p-3 rounded-xl transition-all duration-200 ${
                isActive
                  ? "bg-red-600 text-white shadow-lg shadow-red-950/30"
                  : "text-gray-400 hover:bg-white/5 hover:text-white"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span className="flex items-center gap-3">
                  <Icon size={19} />
                  <span className="text-sm font-medium">{name}</span>
                </span>

                {isActive && <ChevronRight size={16} />}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mt-10 p-4 rounded-xl bg-[#080b14] border border-white/5">
        <div className="flex items-center gap-2 mb-2">
          <span className="w-2 h-2 rounded-full bg-green-500" />
          <span className="text-xs text-green-400 font-medium">
            System Ready
          </span>
        </div>

        <p className="text-xs leading-relaxed text-gray-500">
          AI attendance monitoring system is ready to use.
        </p>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile top navigation */}
      <div className="md:hidden sticky top-0 z-40 flex items-center justify-between px-4 py-3 bg-[#101625] border-b border-white/10">
        <Link to="/" className="flex items-center gap-2">
          <GraduationCap className="text-red-500" size={27} />
          <span className="font-bold text-sm tracking-wide">
            SMART ATTEND
          </span>
        </Link>

        <button
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          className="p-2 rounded-lg bg-white/5 hover:bg-white/10"
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Desktop sidebar */}
      <aside className="hidden md:flex flex-col w-64 min-h-screen shrink-0 bg-[#101625] border-r border-white/10 p-5">
        {navigation}
      </aside>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="md:hidden fixed inset-0 z-50">
          <button
            type="button"
            aria-label="Close navigation overlay"
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 w-full h-full bg-black/70"
          />

          <aside className="relative z-10 flex flex-col w-[min(82vw,300px)] h-full bg-[#101625] border-r border-white/10 p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs text-gray-500 tracking-widest">
                NAVIGATION
              </span>

              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                className="p-2 rounded-lg hover:bg-white/10"
              >
                <X size={20} />
              </button>
            </div>

            {navigation}
          </aside>
        </div>
      )}
    </>
  );
}
