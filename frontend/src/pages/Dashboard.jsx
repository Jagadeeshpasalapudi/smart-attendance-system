
import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  CalendarCheck,
  GraduationCap,
  Camera,
  RefreshCw,
  Clock,
  ArrowRight,
  AlertCircle,
  Activity,
} from "lucide-react";
import api from "../services/api";

export default function Dashboard() {
  const navigate = useNavigate();

  const [stats, setStats] = useState({
    present_today: 0,
    total_sessions: 0,
    total_students: 0,
  });

  const [recentRecords, setRecentRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [statsResponse, historyResponse] = await Promise.all([
        api.get("/attendance/stats"),
        api.get("/attendance/"),
      ]);

      setStats({
        present_today: statsResponse.data.present_today ?? 0,
        total_sessions: statsResponse.data.total_sessions ?? 0,
        total_students: statsResponse.data.total_students ?? 0,
      });

      const records = Array.isArray(historyResponse.data)
        ? historyResponse.data
        : historyResponse.data?.records || [];

      setRecentRecords(records.slice(0, 5));
    } catch (err) {
      console.error("Dashboard error:", err);
      setError(
        err.response?.data?.detail ||
          "Unable to load dashboard information."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  function formatDate(value) {
    if (!value) return "--";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "--";

    return date.toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  const cards = [
    {
      title: "Today's Headcount",
      value: stats.present_today,
      icon: Users,
      description: "Sum of today's recorded group counts",
      color: "text-red-400",
      bg: "bg-red-500/10",
    },
    {
      title: "Total Sessions",
      value: stats.total_sessions,
      icon: CalendarCheck,
      description: "All recorded attendance sessions",
      color: "text-blue-400",
      bg: "bg-blue-500/10",
    },
    {
      title: "Registered Students",
      value: stats.total_students,
      icon: GraduationCap,
      description: "Students stored in the database",
      color: "text-purple-400",
      bg: "bg-purple-500/10",
    },
  ];

  return (
    <div className="w-full min-w-0 text-white">
      <div className="mx-auto w-full max-w-7xl">

        {/* Dashboard header */}
        <header className="mb-6 sm:mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="mb-2 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-green-500" />
              <p className="text-[10px] sm:text-xs font-semibold tracking-[2px] text-red-400">
                SMART ATTENDANCE SYSTEM
              </p>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight">
              Dashboard
            </h1>

            <p className="mt-2 text-xs sm:text-sm text-slate-400">
              Monitor your classroom attendance activity.
            </p>
          </div>

          <button
            type="button"
            onClick={loadDashboard}
            disabled={loading}
            className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm font-medium transition hover:bg-slate-800 disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />
            Refresh Dashboard
          </button>
        </header>

        {/* Error message */}
        {error && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-950/40 p-4 text-sm text-red-300">
            <AlertCircle size={20} className="mt-0.5 shrink-0" />
            <p className="min-w-0 break-words">{error}</p>
          </div>
        )}

        {/* Take attendance banner */}
        <section className="relative mb-7 sm:mb-9 overflow-hidden rounded-2xl bg-gradient-to-br from-red-700 via-red-600 to-red-500 p-5 sm:p-7 lg:p-9 shadow-xl shadow-red-950/20">
          <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full border-[25px] border-white/10" />
          <div className="pointer-events-none absolute -bottom-24 right-24 h-48 w-48 rounded-full border-[25px] border-white/10" />

          <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-xl min-w-0">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs text-white">
                <Activity size={14} />
                AI POWERED ATTENDANCE
              </div>

              <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold leading-tight">
                Ready to take attendance?
              </h2>

              <p className="mt-2 text-xs sm:text-sm leading-relaxed text-red-100">
                Open your camera and count people in your classroom.
                Save the attendance record instantly.
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate("/camera")}
              className="flex w-full sm:w-auto shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 sm:px-6 py-3.5 text-sm font-bold text-red-600 shadow-lg transition hover:bg-red-50 active:scale-[0.98]"
            >
              <Camera size={19} />
              Take Attendance
              <ArrowRight size={17} />
            </button>
          </div>
        </section>

        {/* Statistics */}
        <section className="mb-7 sm:mb-9">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg sm:text-xl font-bold">
                Attendance Overview
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Your attendance statistics
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 sm:gap-4 lg:gap-5">
            {cards.map((card) => {
              const Icon = card.icon;

              return (
                <article
                  key={card.title}
                  className="min-w-0 rounded-2xl border border-slate-800 bg-[#101625] p-4 sm:p-5 lg:p-6 transition duration-200 hover:border-slate-700 hover:bg-[#131d2e]"
                >
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <p className="text-xs sm:text-sm font-medium text-slate-400">
                      {card.title}
                    </p>

                    <div className={`shrink-0 rounded-xl p-3 ${card.bg} ${card.color}`}>
                      <Icon size={21} />
                    </div>
                  </div>

                  <p className="break-words text-3xl sm:text-4xl font-bold tracking-tight tabular-nums">
                    {loading ? "..." : card.value.toLocaleString("en-IN")}
                  </p>

                  <p className="mt-2 text-[11px] sm:text-xs leading-relaxed text-slate-500">
                    {card.description}
                  </p>
                </article>
              );
            })}
          </div>

          <p className="mt-3 text-[10px] sm:text-xs text-slate-600">
            Headcount represents recorded group counts, not unique identified students.
          </p>
        </section>

        {/* Recent attendance */}
        <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-800 bg-[#101625]">
          <div className="flex flex-col gap-3 border-b border-slate-800 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5 lg:p-6">
            <div>
              <h2 className="text-lg sm:text-xl font-bold">
                Recent Attendance
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-400">
                Your latest saved classroom sessions.
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate("/history")}
              className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg border border-slate-700 px-4 py-2.5 text-xs sm:text-sm font-medium text-red-400 transition hover:bg-white/5 hover:text-red-300"
            >
              View All Records
              <ArrowRight size={16} />
            </button>
          </div>

          <div className="p-3 sm:p-5 lg:p-6">
            {loading ? (
              <div className="flex flex-col items-center justify-center gap-3 py-12 text-slate-400">
                <RefreshCw size={25} className="animate-spin" />
                <p className="text-sm">Loading attendance data...</p>
              </div>
            ) : recentRecords.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="mb-3 rounded-2xl bg-slate-800 p-4 text-slate-400">
                  <CalendarCheck size={28} />
                </div>
                <h3 className="font-semibold text-slate-200">
                  No attendance records yet
                </h3>
                <p className="mt-2 text-xs text-slate-500">
                  Take your first attendance to see records here.
                </p>
                <button
                  type="button"
                  onClick={() => navigate("/camera")}
                  className="mt-4 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold hover:bg-red-500"
                >
                  Start Attendance
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {recentRecords.map((record, index) => (
                  <article
                    key={record._id || index}
                    className="flex min-w-0 flex-col gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="mt-0.5 shrink-0 rounded-xl bg-slate-800 p-2.5 text-slate-300">
                        <CalendarCheck size={19} />
                      </div>

                      <div className="min-w-0">
                        <h3 className="break-words text-sm sm:text-base font-semibold text-slate-100">
                          {record.session_name || "Classroom Session"}
                        </h3>

                        <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] sm:text-xs text-slate-400">
                          <Clock size={13} className="shrink-0" />
                          {formatDate(record.captured_at)}
                        </p>

                        {record.source && (
                          <p className="mt-1 text-[10px] text-slate-600">
                            Source: {record.source}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex w-full sm:w-auto shrink-0 items-center justify-between sm:justify-center gap-2 rounded-lg bg-green-950/50 px-3 py-2 text-green-400 sm:min-w-28">
                      <span className="text-xs">People counted</span>
                      <span className="text-lg font-bold tabular-nums">
                        {record.detected_count ?? 0}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Footer */}
        <footer className="py-6 text-center text-[10px] sm:text-xs text-slate-600">
          Smart Attendance System · AI-powered group people counting
        </footer>
      </div>
    </div>
  );
}
