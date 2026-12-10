
import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Download,
  FileText,
  Users,
  ClipboardList,
  TrendingUp,
  RefreshCw,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { jsPDF } from "jspdf";
import api from "../services/api";

function getDateKey(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getRecordDate(record) {
  return record.captured_at || record.created_at || record.timestamp;
}

export default function Reports() {
  const [records, setRecords] = useState([]);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(10);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");

  const loadRecords = async () => {
    try {
      setLoading(true);
      setError("");

      const params = {
        page,
        limit,
      };

      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      if (search.trim()) params.search = search.trim();

      const response = await api.get("/attendance/", { params });
      const data = response.data;

      setRecords(Array.isArray(data.records) ? data.records : []);
      setTotal(data.total || 0);
      setTotalPages(data.total_pages || 0);
    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.detail ||
          "Unable to load attendance records."
      );
      setRecords([]);
      setTotal(0);
      setTotalPages(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecords();
  }, [page, limit, startDate, endDate, search]);

  const pagePeople = records.reduce(
    (sum, record) => sum + Number(record.detected_count || 0),
    0
  );

  const dailyData = useMemo(() => {
    const grouped = {};

    records.forEach((record) => {
      const date = getDateKey(getRecordDate(record));
      if (!date) return;

      grouped[date] =
        (grouped[date] || 0) +
        Number(record.detected_count || 0);
    });

    return Object.entries(grouped)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, people]) => ({ date, people }));
  }, [records]);

  const fetchAllMatchingRecords = async () => {
    const allRecords = [];
    const exportLimit = 200;

    const params = { page: 1, limit: exportLimit };

    if (startDate) params.start_date = startDate;
    if (endDate) params.end_date = endDate;
    if (search.trim()) params.search = search.trim();

    const firstResponse = await api.get("/attendance/", { params });
    const firstData = firstResponse.data;

    allRecords.push(...(firstData.records || []));

    const pages = firstData.total_pages || 0;

    for (let currentPage = 2; currentPage <= pages; currentPage++) {
      const response = await api.get("/attendance/", {
        params: {
          ...params,
          page: currentPage,
        },
      });

      allRecords.push(...(response.data.records || []));
    }

    return allRecords;
  };

  const exportCSV = async () => {
    try {
      setExporting(true);
      setError("");

      const allRecords = await fetchAllMatchingRecords();

      if (allRecords.length === 0) {
        setError("There are no records to export.");
        return;
      }

      const headers = [
        "Session Name",
        "People Counted",
        "Date",
        "Time",
        "Source",
        "Notes",
      ];

      const rows = allRecords.map((record) => {
        const date = new Date(getRecordDate(record));

        return [
          record.session_name || "Unnamed Session",
          record.detected_count ?? 0,
          date.toLocaleDateString("en-IN"),
          date.toLocaleTimeString("en-IN"),
          record.source || "Manual",
          record.notes || "",
        ];
      });

      const escapeCSV = (value) =>
        `"${String(value ?? "").replace(/"/g, '""')}"`;

      const csv = [headers, ...rows]
        .map((row) => row.map(escapeCSV).join(","))
        .join("\n");

      const blob = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;",
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = "complete-attendance-report.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();

      URL.revokeObjectURL(url);
    } catch (err) {
      setError("CSV export failed: " + (err.message || "Unknown error"));
    } finally {
      setExporting(false);
    }
  };

  const exportPDF = async () => {
    try {
      setExporting(true);
      setError("");

      const allRecords = await fetchAllMatchingRecords();

      if (allRecords.length === 0) {
        setError("There are no records to export.");
        return;
      }

      const pdf = new jsPDF();

      const totalPeople = allRecords.reduce(
        (sum, record) =>
          sum + Number(record.detected_count || 0),
        0
      );

      pdf.setFontSize(18);
      pdf.text("Complete Attendance Report", 14, 18);

      pdf.setFontSize(10);
      pdf.text(`Start Date: ${startDate || "All dates"}`, 14, 28);
      pdf.text(`End Date: ${endDate || "All dates"}`, 14, 35);
      pdf.text(`Search: ${search || "All sessions"}`, 14, 42);
      pdf.text(`Total Sessions: ${allRecords.length}`, 14, 49);
      pdf.text(`Total People Counted: ${totalPeople}`, 14, 56);

      let y = 68;

      const drawHeader = () => {
        pdf.setFont(undefined, "bold");
        pdf.text("Session", 14, y);
        pdf.text("Count", 105, y);
        pdf.text("Date", 130, y);
        pdf.setFont(undefined, "normal");
        y += 8;
      };

      drawHeader();

      allRecords.forEach((record) => {
        if (y > 275) {
          pdf.addPage();
          y = 20;
          drawHeader();
        }

        const date = new Date(getRecordDate(record));
        const session = pdf.splitTextToSize(
          String(record.session_name || "Unnamed Session"),
          85
        );

        pdf.text(session, 14, y);
        pdf.text(String(record.detected_count ?? 0), 105, y);
        pdf.text(date.toLocaleDateString("en-IN"), 130, y);

        y += Math.max(8, session.length * 5);
      });

      pdf.save("complete-attendance-report.pdf");
    } catch (err) {
      setError("PDF export failed: " + (err.message || "Unknown error"));
    } finally {
      setExporting(false);
    }
  };

  const clearFilters = () => {
    setStartDate("");
    setEndDate("");
    setSearch("");
    setPage(1);
  };

  return (
    <div className="min-h-screen space-y-6 bg-slate-950 p-4 text-white md:p-8">

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Attendance Reports</h1>
          <p className="mt-2 text-slate-400">
            Search, filter and export complete attendance reports.
          </p>
        </div>

        <button
          onClick={loadRecords}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 hover:bg-slate-800 disabled:opacity-50"
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
          <CalendarDays className="text-red-500" />
          Search and Filter
        </h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-2 block text-sm text-slate-400">
              Search Session
            </label>
            <div className="flex items-center rounded-lg border border-slate-700 bg-slate-950 px-3">
              <Search size={17} className="text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Enter session name"
                className="w-full bg-transparent p-3 text-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-400">
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              max={endDate || undefined}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-400">
              End Date
            </label>
            <input
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-400">
              Records Per Page
            </label>
            <select
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white"
            >
              <option value={10}>10 Records</option>
              <option value={25}>25 Records</option>
              <option value={50}>50 Records</option>
            </select>
          </div>
        </div>

        <button
          onClick={clearFilters}
          className="mt-4 rounded-lg bg-slate-800 px-4 py-2 hover:bg-slate-700"
        >
          Clear Filters
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-red-300">
          {error}
        </div>
      )}

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <StatCard
          title="Matching Sessions"
          value={total}
          icon={<ClipboardList />}
        />
        <StatCard
          title="People Counted on This Page"
          value={pagePeople}
          icon={<Users />}
        />
        <StatCard
          title="Current Page"
          value={`${page} / ${Math.max(totalPages, 1)}`}
          icon={<TrendingUp />}
        />
      </div>

      {/* Exports */}
      <div className="flex flex-wrap gap-3">
        <button
          onClick={exportCSV}
          disabled={loading || exporting || total === 0}
          className="flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 font-medium hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Download size={18} />
          {exporting ? "Exporting..." : "Export All CSV"}
        </button>

        <button
          onClick={exportPDF}
          disabled={loading || exporting || total === 0}
          className="flex items-center gap-2 rounded-lg bg-red-600 px-5 py-3 font-medium hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <FileText size={18} />
          {exporting ? "Exporting..." : "Download All PDF"}
        </button>
      </div>

      {/* Chart */}
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
        <h2 className="mb-5 text-lg font-semibold">
          Daily Headcount – Current Page
        </h2>

        {loading ? (
          <p className="text-slate-400">Loading chart...</p>
        ) : dailyData.length === 0 ? (
          <p className="text-slate-400">No records available.</p>
        ) : (
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="date" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip />
                <Bar dataKey="people" fill="#ef4444" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900">
        <div className="p-5">
          <h2 className="text-lg font-semibold">Attendance Records</h2>
          <p className="mt-1 text-sm text-slate-400">
            {loading
              ? "Loading..."
              : `Showing ${records.length} of ${total} matching records`}
          </p>
        </div>

        <table className="w-full text-left text-sm">
          <thead className="bg-slate-800 text-slate-300">
            <tr>
              <th className="p-4">Session</th>
              <th className="p-4">People Counted</th>
              <th className="p-4">Date</th>
              <th className="p-4">Time</th>
              <th className="p-4">Source</th>
            </tr>
          </thead>

          <tbody>
            {records.map((record, index) => {
              const date = new Date(getRecordDate(record));

              return (
                <tr
                  key={record._id || index}
                  className="border-t border-slate-800"
                >
                  <td className="p-4">
                    {record.session_name || "Unnamed Session"}
                  </td>
                  <td className="p-4">
                    {record.detected_count ?? 0}
                  </td>
                  <td className="p-4">
                    {date.toLocaleDateString("en-IN")}
                  </td>
                  <td className="p-4">
                    {date.toLocaleTimeString("en-IN")}
                  </td>
                  <td className="p-4">
                    {record.source || "Manual"}
                  </td>
                </tr>
              );
            })}

            {!loading && records.length === 0 && (
              <tr>
                <td colSpan="5" className="p-8 text-center text-slate-400">
                  No attendance records found.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 p-4">
          <p className="text-sm text-slate-400">
            Page {page} of {Math.max(totalPages, 1)}
          </p>

          <div className="flex gap-2">
            <button
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={loading || page <= 1}
              className="flex items-center gap-1 rounded-lg bg-slate-800 px-4 py-2 hover:bg-slate-700 disabled:opacity-40"
            >
              <ChevronLeft size={17} />
              Previous
            </button>

            <button
              onClick={() =>
                setPage((current) =>
                  Math.min(totalPages, current + 1)
                )
              }
              disabled={loading || page >= totalPages}
              className="flex items-center gap-1 rounded-lg bg-slate-800 px-4 py-2 hover:bg-slate-700 disabled:opacity-40"
            >
              Next
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-slate-400">{title}</p>
        <span className="text-red-500">{icon}</span>
      </div>
      <p className="text-3xl font-bold">{value}</p>
    </div>
  );
}
