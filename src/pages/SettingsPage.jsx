import React, { useEffect, useState } from 'react';
import { Save, DatabaseBackup, CheckCircle2, ShieldAlert } from 'lucide-react';
import api from '../api/client';
import { Card, ImageUploadField, Input, PageHeader, PageLoader } from '../components/UI';
import { useAuth } from '../context/AuthContext';

export default function SettingsPage() {
  const { user } = useAuth();
  const [form, setForm] = useState(null);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    if (user?.role === 'Super Admin') {
      api.get('/settings').then((res) => setForm(res.data));
    }
  }, [user?.role]);

  if (user?.role !== 'Super Admin') {
    return (
      <Card className="mx-auto mt-10 max-w-lg p-8 text-center">
        <ShieldAlert className="mx-auto mb-3 h-10 w-10 text-rose-500" />
        <h2 className="text-xl font-extrabold text-slate-900">Super Admin Access Only</h2>
        <p className="mt-1.5 text-sm font-medium text-slate-600">
          School ERP Settings, branding, fee rules, and database backups can only be accessed and modified by the Super Admin.
        </p>
      </Card>
    );
  }

  const handleSave = async (e) => {
    e.preventDefault();
    setSavedMsg('');
    const { data } = await api.put('/settings', form);
    setForm(data);
    window.dispatchEvent(new CustomEvent('erp:credentials-dir-changed', { detail: data.showCredentialsDirectory !== false }));
    setSavedMsg('School ERP settings and branding saved successfully!');
  };

  const downloadBackup = async () => {
    const { data } = await api.get('/settings/backup');
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `school-erp-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!form) return <PageLoader message="Loading School Settings..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="School ERP Settings & Configuration"
        subtitle="School identity, official logo, academic session, attendance, fee rules & database backup"
        actions={
          <button
            onClick={downloadBackup}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            <DatabaseBackup className="h-4 w-4" /> Download Database Backup
          </button>
        }
      />

      {savedMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-bold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {savedMsg}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <Card className="space-y-4 p-5">
          <h3 className="text-base font-extrabold text-slate-900">School Identity & Contact</h3>
          <ImageUploadField
            label="School Official Logo (Shown in Sidebar, Website, ID Cards & Certificates)"
            value={form.schoolLogo}
            onChange={(url) => setForm({ ...form, schoolLogo: url })}
            folder="branding"
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="School Name"
              value={form.schoolName || ''}
              onChange={(e) => setForm({ ...form, schoolName: e.target.value })}
            />
            <Input
              label="School Motto / Tagline"
              value={form.schoolMotto || ''}
              onChange={(e) => setForm({ ...form, schoolMotto: e.target.value })}
            />
            <Input
              label="Phone"
              value={form.phone || ''}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
            <Input
              label="Email"
              value={form.email || ''}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <Input
              label="Active Academic Session"
              value={form.activeSessionName || ''}
              onChange={(e) => setForm({ ...form, activeSessionName: e.target.value })}
            />
            <Input
              label="Website URL"
              value={form.website || ''}
              onChange={(e) => setForm({ ...form, website: e.target.value })}
            />
            <Input
              className="sm:col-span-2"
              label="Address"
              value={form.address || ''}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
        </Card>

        <Card className="space-y-4 p-5">
          <h3 className="text-base font-extrabold text-slate-900">Attendance, Fee & Notification Settings</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              label="Late Entry Cutoff Time"
              type="time"
              value={form.attendanceSettings?.lateAfterTime || '08:15'}
              onChange={(e) =>
                setForm({
                  ...form,
                  attendanceSettings: { ...form.attendanceSettings, lateAfterTime: e.target.value },
                })
              }
            />
            <Input
              label="Default Late Fine / Day (₹)"
              type="number"
              value={form.feeSettings?.defaultLateFinePerDay || 20}
              onChange={(e) =>
                setForm({
                  ...form,
                  feeSettings: { ...form.feeSettings, defaultLateFinePerDay: Number(e.target.value) },
                })
              }
            />
            <Input
              label="Currency Symbol"
              value={form.feeSettings?.currencySymbol || '₹'}
              onChange={(e) =>
                setForm({
                  ...form,
                  feeSettings: { ...form.feeSettings, currencySymbol: e.target.value },
                })
              }
            />
          </div>

          {user?.role === 'Super Admin' && (
            <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                checked={form.showCredentialsDirectory !== false}
                onChange={(e) => setForm({ ...form, showCredentialsDirectory: e.target.checked })}
              />
              Show &ldquo;User Credentials&rdquo; Directory section in Super Admin sidebar
            </label>
          )}
        </Card>

        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#122659] px-6 py-2.5 text-xs font-extrabold text-white hover:bg-[#1C387D]"
        >
          <Save className="h-4 w-4" /> Save All Settings
        </button>
      </form>
    </div>
  );
}
