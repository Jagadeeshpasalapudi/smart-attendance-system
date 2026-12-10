
import { Bell, CalendarDays } from "lucide-react";

export default function Header({ title = "Dashboard" }) {
  const today = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return (
    <header className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6 sm:mb-8">
      <div className="min-w-0">
        <p className="text-gray-500 text-[10px] sm:text-xs tracking-[2px]">
          SMART ATTENDANCE SYSTEM
        </p>

        <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold mt-1 text-white break-words">
          {title}
        </h1>
      </div>

      <div className="flex items-center justify-between sm:justify-end gap-3">
        <div className="flex items-center gap-2 text-gray-400 text-xs sm:text-sm">
          <CalendarDays size={17} />
          <span>{today}</span>
        </div>

        <button
          type="button"
          aria-label="Notifications"
          className="p-2.5 sm:p-3 rounded-xl bg-[#101625] border border-white/10 hover:bg-white/10 transition"
        >
          <Bell size={18} />
        </button>
      </div>
    </header>
  );
}
