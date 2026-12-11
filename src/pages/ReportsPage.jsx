import React, { useEffect, useMemo, useState } from 'react';
import { Download, Eye, FileSpreadsheet } from 'lucide-react';
import api from '../api/client';
import {
  Badge,
  Card,
  Modal,
  PageHeader,
  Pagination,
  PrintButton,
  SearchInput,
  usePagination,
} from '../components/UI';

const downloadCSV = (filename, rows) => {
  if (!rows || rows.length === 0) return window.__erpToast?.warning('No rows to export');
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(','),
    ...rows.map((r) =>
      headers.map((h) => `"${String(r[h] ?? '').replace(/"/g, '""')}"`).join(',')
    ),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

export default function ReportsPage() {
  const [data, setData] = useState(null);
  const [cardSearch, setCardSearch] = useState('');
  const [previewReport, setPreviewReport] = useState(null);
  const [previewSearch, setPreviewSearch] = useState('');

  useEffect(() => {
    api.get('/reports/overview').then((res) => setData(res.data));
  }, []);

  const reports = useMemo(() => {
    if (!data) return [];
    return [
      {
        title: 'Student Master Report',
        description: 'Complete list of enrolled students, classes, sections, status & parent contacts',
        count: data.students.length,
        rows: data.students.map((s) => ({
          AdmissionNo: s.admissionNo,
          Name: `${s.firstName} ${s.lastName}`,
          Class: s.classId?.name || '-',
          Section: s.sectionName || '-',
          Status: s.status,
          ParentPhone: s.parentDetails?.phone || s.phone || '-',
        })),
        file: 'students-report.csv',
      },
      {
        title: 'Teacher Faculty Report',
        description: 'Faculty directory with employee IDs, specializations, experience & salary config',
        count: data.teachers.length,
        rows: data.teachers.map((t) => ({
          EmployeeId: t.employeeId,
          Name: t.name,
          Specialization: t.specialization || '-',
          ExperienceYears: t.experienceYears || 0,
          BasicSalary: t.salaryConfig?.basicSalary || 0,
          UPI: t.paymentDetails?.upiId || 'Not Set',
        })),
        file: 'teachers-report.csv',
      },
      {
        title: 'Fee Collection & Pending Report',
        description: 'Invoice-level net payable, paid amount, pending dues & collection status',
        count: data.fees.length,
        rows: data.fees.map((f) => ({
          Student: `${f.studentId?.firstName || ''} ${f.studentId?.lastName || ''}`.trim() || '-',
          AdmNo: f.studentId?.admissionNo || '-',
          Title: f.title,
          NetAmount: f.netAmount,
          PaidAmount: f.paidAmount,
          PendingAmount: f.pendingAmount,
          Status: f.status,
        })),
        file: 'fee-report.csv',
      },
      {
        title: 'Income & Expense Report',
        description: 'All income receipts and school expense transactions with dates & categories',
        count: data.accounts.length,
        rows: data.accounts.map((a) => ({
          Date: new Date(a.date).toLocaleDateString(),
          Type: a.type,
          Category: a.category,
          Title: a.title,
          Amount: a.amount,
        })),
        file: 'accounts-report.csv',
      },
      {
        title: 'Library Catalog Report',
        description: 'Books inventory, author details, total copies and available stock',
        count: data.books.length,
        rows: data.books.map((b) => ({
          Code: b.bookCode,
          Title: b.title,
          Author: b.author,
          TotalCopies: b.totalCopies,
          AvailableCopies: b.availableCopies,
        })),
        file: 'library-report.csv',
      },
      {
        title: 'Admission Enquiries Report',
        description: 'Website & walk-in admission enquiries with parent contacts & approval status',
        count: data.admissions.length,
        rows: data.admissions.map((a) => ({
          Student: a.studentName,
          Parent: a.parentName,
          Phone: a.phone,
          Class: a.applyingClass,
          Status: a.status,
        })),
        file: 'admissions-report.csv',
      },
    ];
  }, [data]);

  const visibleReports = useMemo(() => {
    const q = cardSearch.trim().toLowerCase();
    if (!q) return reports;
    return reports.filter(
      (r) => r.title.toLowerCase().includes(q) || r.description.toLowerCase().includes(q)
    );
  }, [reports, cardSearch]);

  const previewRows = useMemo(() => {
    if (!previewReport) return [];
    const q = previewSearch.trim().toLowerCase();
    if (!q) return previewReport.rows;
    return previewReport.rows.filter((row) =>
      Object.values(row).some((val) => String(val ?? '').toLowerCase().includes(q))
    );
  }, [previewReport, previewSearch]);

  const { page, setPage, totalPages, totalItems, paginatedItems } = usePagination(previewRows, 20);
  const previewHeaders = previewReport?.rows?.[0] ? Object.keys(previewReport.rows[0]) : [];

  if (!data) {
    return <div className="p-6 text-sm font-semibold text-slate-500">Loading institutional reports...</div>;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Analytics Center"
        subtitle="Preview full file contents before downloading Excel/CSV or PDF reports"
        actions={<PrintButton label="Print Summary PDF" />}
      />

      <Card className="p-4">
        <SearchInput
          value={cardSearch}
          onChange={setCardSearch}
          placeholder="Search report name or category..."
        />
      </Card>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {visibleReports.map((rep) => (
          <Card key={rep.title} className="flex flex-col justify-between p-5 transition hover:shadow-md">
            <div>
              <div className="flex items-center justify-between">
                <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-700">
                  <FileSpreadsheet className="h-5 w-5" />
                </div>
                <Badge variant="info">{rep.file}</Badge>
              </div>
              <h3 className="mt-3 text-base font-extrabold text-slate-900">{rep.title}</h3>
              <p className="mt-1 text-xs font-medium text-slate-500">{rep.description}</p>
              <p className="mt-3 text-3xl font-extrabold text-[#122659]">{rep.count} Records</p>
            </div>
            <button
              onClick={() => {
                setPreviewSearch('');
                setPage(1);
                setPreviewReport(rep);
              }}
              className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-[#122659] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#1C387D]"
            >
              <Eye className="h-4 w-4" /> Preview File & Export
            </button>
          </Card>
        ))}
      </div>

      {/* File Content Preview Modal BEFORE Download */}
      <Modal
        open={Boolean(previewReport)}
        onClose={() => setPreviewReport(null)}
        title={previewReport ? `File Preview • ${previewReport.file}` : 'File Preview'}
        maxWidth="max-w-5xl"
      >
        {previewReport && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div>
                <div className="text-sm font-extrabold text-slate-900">{previewReport.title}</div>
                <div className="text-xs font-semibold text-slate-500">
                  Filename: <span className="font-mono text-indigo-700">{previewReport.file}</span> •{' '}
                  {previewRows.length} rows ready
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <SearchInput
                  value={previewSearch}
                  onChange={(v) => {
                    setPreviewSearch(v);
                    setPage(1);
                  }}
                  placeholder="Search inside file..."
                  className="w-60"
                />
                <PrintButton label="Print / PDF" />
                <button
                  type="button"
                  onClick={() => downloadCSV(previewReport.file, previewRows)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <Download className="h-4 w-4" /> Download CSV / Excel
                </button>
              </div>
            </div>

            {previewRows.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm font-semibold text-slate-400">
                No data rows found in this file.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead className="border-b bg-slate-100 text-xs font-extrabold uppercase text-slate-600">
                    <tr>
                      <th className="p-3">#</th>
                      {previewHeaders.map((h) => (
                        <th key={h} className="p-3 whitespace-nowrap">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedItems.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="p-3 text-xs font-bold text-slate-400">
                          {(page - 1) * 20 + idx + 1}
                        </td>
                        {previewHeaders.map((h) => (
                          <td key={h} className="p-3 text-xs font-semibold text-slate-700 whitespace-nowrap">
                            {String(row[h] ?? '-')}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <Pagination
              page={page}
              totalPages={totalPages}
              totalItems={totalItems}
              onPageChange={setPage}
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
