import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import jsQR from 'jsqr';

/**
 * Generates a scannable QR code data URL from any string (such as a UPI intent URI).
 */
export function QRCodeImage({ value, size = 190, className = '' }) {
  const [dataUrl, setDataUrl] = useState('');

  useEffect(() => {
    let active = true;
    if (!value) {
      setDataUrl('');
      return;
    }
    QRCode.toDataURL(value, {
      width: size,
      margin: 2,
      color: { dark: '#0B1B3B', light: '#FFFFFF' },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`flex items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-xs font-semibold text-slate-400 ${className}`}
      >
        Generating QR...
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      alt="Payment QR Code"
      width={size}
      height={size}
      className={`rounded-xl border border-slate-200 bg-white p-2 shadow-sm ${className}`}
    />
  );
}

/**
 * Decodes a QR code from an uploaded File/Blob image in the browser using jsQR.
 * Returns the decoded string (e.g. "upi://pay?pa=...&pn=...") or null.
 */
export async function decodeQRFromFile(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(null);
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height);
        resolve(code ? code.data : null);
      };
      img.onerror = () => resolve(null);
      img.src = reader.result;
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

/**
 * Extracts UPI ID (pa) and builds a dynamic amount-locked UPI payment URL
 * targeting the teacher's saved UPI ID / QR payload for the exact selected amount.
 */
export function buildTeacherUpiUri({ upiId, qrPayload, name, amount, note }) {
  const numAmount = Number(amount || 0);
  if (qrPayload && qrPayload.toLowerCase().startsWith('upi://pay')) {
    try {
      const [prefix, query] = qrPayload.split('?');
      const params = new URLSearchParams(query || '');
      if (upiId && !params.get('pa')) params.set('pa', upiId);
      if (name && !params.get('pn')) params.set('pn', name);
      if (numAmount > 0) params.set('am', numAmount.toFixed(2));
      params.set('cu', 'INR');
      if (note) params.set('tn', note);
      return `${prefix}?${params.toString()}`;
    } catch {
      // fall through
    }
  }
  if (!upiId) return '';
  const params = new URLSearchParams({
    pa: upiId.trim(),
    pn: (name || 'Teacher').trim(),
    am: numAmount > 0 ? numAmount.toFixed(2) : '0.00',
    cu: 'INR',
    tn: note || 'Teacher Salary Payment',
  });
  return `upi://pay?${params.toString()}`;
}

export function extractUpiIdFromPayload(payload) {
  if (!payload) return '';
  try {
    if (payload.toLowerCase().startsWith('upi://')) {
      const [, query] = payload.split('?');
      const params = new URLSearchParams(query || '');
      return params.get('pa') || '';
    }
  } catch {
    return '';
  }
  return '';
}
