import React, { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, Search } from 'lucide-react';
import { AttendanceTable } from '../components/AttendanceTable';
import { TeacherShell } from '../components/Sidebar';
import { useAttendly } from '../context/AttendlyContext';

export const Records: React.FC<{ mode?: 'records' | 'reports' }> = ({ mode = 'records' }) => {
  const { attendanceRecords, sessions } = useAttendly();

  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const classOptions = useMemo(() => {
    const set = new Set<string>(['B.Tech CS-3A', 'B.Tech CS-3B']);
    for (const r of attendanceRecords) set.add(r.className);
    for (const s of sessions) set.add(s.className);
    return Array.from(set);
  }, [attendanceRecords, sessions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return attendanceRecords.filter((rec) => {
      if (classFilter !== 'all' && rec.className !== classFilter) return false;
      if (dateFilter && rec.date !== dateFilter) return false;
      if (statusFilter !== 'all' && rec.status !== statusFilter) return false;
      if (q) {
        const hay = `${rec.studentName} ${rec.rollNumber} ${rec.subject} ${rec.sessionId}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [attendanceRecords, search, dateFilter, classFilter, statusFilter]);

  const presentTotal = filtered.filter((r) => r.status === 'present').length;
  const absentTotal = filtered.filter((r) => r.status === 'absent').length;
  const ratePct = filtered.length > 0 ? Math.round((presentTotal / filtered.length) * 100) : 0;

  const handleExportCsv = () => {
    const headers = [
      'Event ID',
      'Student Name',
      'Roll Number',
      'Class',
      'Section',
      'Subject',
      'Session ID',
      'Date',
      'Time',
      'Status',
      'QR Verified',
      'OTP Verified',
      'Sync Status',
    ];

    const rows = filtered.map((r) => [
      r.eventId,
      r.studentName,
      r.rollNumber,
      r.className,
      r.section,
      r.subject,
      r.sessionId,
      r.date,
      new Date(r.timestamp).toISOString(),
      r.status,
      r.qrVerified ? 'Verified' : 'No',
      r.otpVerified ? 'Verified' : 'No',
      r.syncStatus,
    ]);

    const csvContent = [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendly-attendance-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadReport = () => {
    const summaryLines = [
      'ATTENDLY — CLASSROOM ATTENDANCE REPORT',
      `Generated: ${new Date().toLocaleString()}`,
      `Filter Class: ${classFilter} | Date: ${dateFilter || 'All Dates'} | Status: ${statusFilter}`,
      '------------------------------------------------------------',
      `Total Records: ${filtered.length}`,
      `Present: ${presentTotal} | Absent: ${absentTotal} | Attendance Rate: ${ratePct}%`,
      '------------------------------------------------------------',
      '',
      ...filtered.map(
        (r) =>
          `${r.date} | ${r.rollNumber} | ${r.studentName} | ${r.className} (${r.subject}) | ${r.status.toUpperCase()} | QR:${
            r.qrVerified ? 'OK' : 'NO'
          } | OTP:${r.otpVerified ? 'OK' : 'NO'} | SYNC:${r.syncStatus.toUpperCase()}`
      ),
    ];

    const blob = new Blob([summaryLines.join('\n')], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendly-summary-report-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <TeacherShell
      title={mode === 'reports' ? 'Attendance Reports' : 'Student Attendance Records'}
      breadcrumb={`Attendly / ${mode === 'reports' ? 'Reports' : 'Student Records'}`}
    >
      {/* Summary Strip */}
      <div className="mb-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Filtered Records</p>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {filtered.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Present Verified</p>
          <p className="mt-1 font-display text-2xl font-bold text-emerald-700 tabular-nums">
            {presentTotal}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Absent</p>
          <p className="mt-1 font-display text-2xl font-bold text-rose-700 tabular-nums">
            {absentTotal}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Attendance Rate</p>
          <p className="mt-1 font-display text-2xl font-bold text-navy-900 tabular-nums">
            {ratePct}%
          </p>
        </div>
      </div>

      {/* Filters & Export Toolbar */}
      <div className="mb-5 rounded-xl border border-slate-200 bg-white p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 flex-1">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student, roll no..."
              className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-700 focus:border-indigo-600 focus:outline-none"
          />

          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700 focus:border-indigo-600 focus:outline-none"
          >
            <option value="all">All Classes</option>
            {classOptions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700 focus:border-indigo-600 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="present">Present Only</option>
            <option value="absent">Absent Only</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
            Export to CSV
          </button>
          <button
            type="button"
            onClick={handleDownloadReport}
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-navy-800 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Download Report
          </button>
        </div>
      </div>

      <AttendanceTable records={filtered} />
    </TeacherShell>
  );
};
