import React, { useEffect, useState } from 'react';
import { QrCode, Upload, Save, CheckCircle2, Loader2 } from 'lucide-react';
import api, { resolveMediaUrl, uploadFile } from '../api/client';
import { Badge, Card, Input, PageHeader } from '../components/UI';
import {
  buildTeacherUpiUri,
  decodeQRFromFile,
  extractUpiIdFromPayload,
  QRCodeImage,
} from '../components/QRCodeBox';

export default function TeacherQRPage() {
  const [teacher, setTeacher] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [form, setForm] = useState({
    upiId: '',
    qrCodeUrl: '',
    qrPayload: '',
    accountHolderName: '',
    bankName: '',
    accountNumber: '',
    ifsc: '',
  });

  useEffect(() => {
    api
      .get('/teachers/my-payment-qr')
      .then((res) => {
        setTeacher(res.data);
        setForm({
          upiId: res.data.paymentDetails?.upiId || '',
          qrCodeUrl: res.data.paymentDetails?.qrCodeUrl || '',
          qrPayload: res.data.paymentDetails?.qrPayload || '',
          accountHolderName: res.data.paymentDetails?.accountHolderName || res.data.name || '',
          bankName: res.data.paymentDetails?.bankName || '',
          accountNumber: res.data.paymentDetails?.accountNumber || '',
          ifsc: res.data.paymentDetails?.ifsc || '',
        });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleQrUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const [decoded, uploaded] = await Promise.all([
        decodeQRFromFile(file),
        uploadFile(file, 'teacher-qr'),
      ]);
      const extractedUpi = extractUpiIdFromPayload(decoded);
      setForm((prev) => ({
        ...prev,
        qrCodeUrl: uploaded.url,
        qrPayload: decoded || prev.qrPayload,
        upiId: extractedUpi || prev.upiId,
      }));
      setSavedMsg(
        decoded
          ? `QR uploaded & UPI decoded (${extractedUpi || 'Payload captured'}). Click Save to confirm.`
          : 'QR image uploaded. Please verify/enter your UPI ID so Admin can generate exact-amount QRs.'
      );
    } catch (err) {
      window.__erpToast?.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      await api.put('/teachers/my-payment-qr', form);
      setSavedMsg('Your salary payment QR & UPI details have been saved! Admin can now pay you via your QR.');
    } catch (err) {
      window.__erpToast?.error(err.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-6 text-sm font-semibold text-slate-500">Loading your payment QR profile...</div>;
  }

  if (!teacher) {
    return (
      <Card className="p-6 text-center text-sm font-semibold text-slate-600">
        No linked Teacher profile found for your account. Ask Admin to link your profile in Teachers / Users.
      </Card>
    );
  }

  const sampleUpiUri = buildTeacherUpiUri({
    upiId: form.upiId,
    qrPayload: form.qrPayload,
    name: teacher.name,
    amount: 5000,
    note: 'Sample Salary Payout',
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Salary Payment QR & UPI Setup"
        subtitle="Upload your UPI QR code or UPI ID beforehand so Admin can pay partial or full salary directly to your QR"
      />

      {savedMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-bold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {savedMsg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <form onSubmit={handleSave} className="space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">{teacher.name}</h3>
                <p className="text-xs font-semibold text-slate-500">
                  Employee ID: {teacher.employeeId} • {teacher.email}
                </p>
              </div>
              <Badge variant={form.upiId || form.qrCodeUrl ? 'success' : 'warning'}>
                {form.upiId || form.qrCodeUrl ? 'QR Configured' : 'Not Configured'}
              </Badge>
            </div>

            <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 space-y-3">
              <div className="text-xs font-extrabold uppercase text-indigo-900">
                1. Upload Your UPI QR Code Image (PhonePe / GPay / Paytm / BHIM)
              </div>
              <div className="flex flex-wrap items-center gap-4">
                {form.qrCodeUrl && (
                  <img
                    src={resolveMediaUrl(form.qrCodeUrl)}
                    alt="Uploaded QR"
                    className="h-24 w-24 rounded-xl border bg-white object-contain p-1.5"
                  />
                )}
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#122659] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#1C387D]">
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  {uploading ? 'Scanning & Uploading...' : 'Upload My QR Image'}
                  <input type="file" accept="image/*" onChange={handleQrUpload} className="hidden" />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="2. Your UPI ID (Required for Exact-Amount QR)"
                placeholder="yourname@okicici"
                required={!form.qrCodeUrl}
                value={form.upiId}
                onChange={(e) => setForm({ ...form, upiId: e.target.value })}
              />
              <Input
                label="Account Holder Name"
                value={form.accountHolderName}
                onChange={(e) => setForm({ ...form, accountHolderName: e.target.value })}
              />
              <Input
                label="Bank Name (Optional)"
                value={form.bankName}
                onChange={(e) => setForm({ ...form, bankName: e.target.value })}
              />
              <Input
                label="Account Number (Optional)"
                value={form.accountNumber}
                onChange={(e) => setForm({ ...form, accountNumber: e.target.value })}
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-700"
            >
              <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save My Payment QR'}
            </button>
          </form>
        </Card>

        <Card className="flex flex-col items-center justify-center p-6 text-center">
          <div className="mb-2 inline-flex items-center gap-1.5 text-xs font-extrabold uppercase text-indigo-800">
            <QrCode className="h-4 w-4" /> Live Dynamic QR Preview
          </div>
          <p className="mb-4 text-xs font-medium text-slate-500">
            When Admin selects any rupee amount (e.g. ₹5,000), a QR locked to your UPI for that exact amount is generated:
          </p>
          {sampleUpiUri ? (
            <>
              <QRCodeImage value={sampleUpiUri} size={190} />
              <div className="mt-3 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800">
                Sample: ₹5,000 → {form.upiId}
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 p-8 text-xs font-semibold text-slate-400">
              Enter your UPI ID or upload a UPI QR to see preview
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
