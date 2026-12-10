
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  RefreshCw,
  Users,
  CalendarDays,
  Clock,
  AlertCircle,
} from "lucide-react";
import api from "../services/api";

export default function History() {
  const navigate = useNavigate();

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadHistory() {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/attendance/");
      const data = response.data;

      setRecords(Array.isArray(data) ? data : data.records || []);
    } catch (err) {
      console.error("History loading error:", err);
      setError(
        err.response?.data?.detail ||
        "Unable to load attendance history. Check the backend."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHistory();
  }, []);

  function formatDate(value) {
    if (!value) return "Date unavailable";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "Date unavailable";

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  function formatTime(value) {
    if (!value) return "--";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "--";

    return date.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <div className="min-h-screen bg-slate-950 p-6 text-white">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <button
              onClick={() => navigate("/")}
              className="mb-4 flex items-center gap-2 text-slate-400 hover:text-white"
            >
              <ArrowLeft size={18} />
              Dashboard
            </button>

            <h1 className="text-3xl font-bold">
              Attendance History
            </h1>

            <p className="mt-2 text-slate-400">
              View your saved classroom attendance sessions.
            </p>
          </div>

          <button
            onClick={loadHistory}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-3 hover:bg-slate-900 disabled:opacity-50"
          >
            <RefreshCw
              size={18}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <p className="text-sm text-slate-400">
              Total sessions loaded
            </p>
            <p className="mt-2 text-3xl font-bold">
              {records.length}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <p className="text-sm text-slate-400">
              Total people counted in these records
            </p>
            <p className="mt-2 text-3xl font-bold text-green-400">
              {records.reduce(
                (total, record) =>
                  total + Number(record.detected_count || 0),
                0
              )}
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-5 flex items-center gap-2 rounded-xl bg-red-950 p-4 text-red-300">
            <AlertCircle size={20} />
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-16 text-center text-slate-400">
            <RefreshCw className="mx-auto mb-3 animate-spin" size={30} />
            Loading attendance records...
          </div>
        ) : records.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-12 text-center">
            <Users className="mx-auto mb-4 text-slate-500" size={42} />
            <h2 className="text-xl font-semibold">
              No attendance records yet
            </h2>
            <p className="mt-2 text-slate-400">
              Capture a classroom image to create your first record.
            </p>
            <button
              onClick={() => navigate("/camera")}
              className="mt-6 rounded-xl bg-red-600 px-6 py-3 font-semibold hover:bg-red-700"
            >
              Take Attendance
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900">
            <table className="w-full min-w-[650px] text-left">
              <thead className="border-b border-slate-800 bg-slate-950 text-sm text-slate-400">
                <tr>
                  <th className="p-4">Session</th>
                  <th className="p-4">People Counted</th>
                  <th className="p-4">Date</th>
                  <th className="p-4">Time</th>
                  <th className="p-4">Source</th>
                </tr>
              </thead>

              <tbody>
                {records.map((record, index) => (
                  <tr
                    key={record._id || index}
                    className="border-b border-slate-800 last:border-0 hover:bg-slate-800/50"
                  >
                    <td className="p-4 font-medium">
                      {record.session_name || "Classroom Session"}
                    </td>

                    <td className="p-4">
                      <span className="inline-flex items-center gap-2 rounded-lg bg-green-950 px-3 py-2 text-green-400">
                        <Users size={16} />
                        {record.detected_count ?? 0}
                      </span>
                    </td>

                    <td className="p-4 text-slate-300">
                      <span className="flex items-center gap-2">
                        <CalendarDays size={15} />
                        {formatDate(record.captured_at)}
                      </span>
                    </td>

                    <td className="p-4 text-slate-300">
                      <span className="flex items-center gap-2">
                        <Clock size={15} />
                        {formatTime(record.captured_at)}
                      </span>
                    </td>

                    <td className="p-4 text-slate-400">
                      {record.source || "AI Detection"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
