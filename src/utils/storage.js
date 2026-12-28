import { useState, useEffect } from 'react';

export function useLocalStorageState(key, defaultValue) {
  const [state, setState] = useState(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved ? JSON.parse(saved) : defaultValue;
    } catch {
      return defaultValue;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state));
      window.dispatchEvent(new CustomEvent('dentacare:storage', { detail: { key } }));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }, [key, state]);

  return [state, setState];
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidPhone(phone) {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

export function readStoredData(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function getNextPrefixedId(items = [], prefix, startNum = 101, field = 'id') {
  let max = startNum - 1;
  const re = new RegExp(`^${prefix}-(\\d+)$`, 'i');
  items.forEach((item) => {
    const val = String(item?.[field] || '');
    const m = val.match(re);
    if (m) {
      const n = Number(m[1]);
      if (Number.isFinite(n) && n > max) max = n;
    }
  });
  return `${prefix}-${max + 1}`;
}

export function printHtmlDocument(title, bodyHtml) {
  const win = window.open('', '_blank', 'width=840,height=900');
  if (!win) {
    window.print();
    return;
  }
  win.document.write(`
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>${title}</title>
        <style>
          body { font-family: Inter, system-ui, -apple-system, sans-serif; color: #14241E; margin: 32px; font-size: 13px; }
          .sheet-header { display: flex; justify-content: space-between; border-bottom: 2px solid #0F2920; padding-bottom: 14px; margin-bottom: 18px; }
          .clinic { font-size: 20px; font-weight: 700; color: #0F2920; }
          .muted { color: #64748B; font-size: 12px; }
          .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 18px; }
          table { width: 100%; border-collapse: collapse; margin: 16px 0; }
          th { text-align: left; padding: 8px 10px; background: #F5F7F6; border-bottom: 1px solid #E4EAE7; font-size: 11px; text-transform: uppercase; color: #4B5E57; }
          td { padding: 10px; border-bottom: 1px solid #EFF3F1; }
          .totals { max-width: 280px; margin-left: auto; margin-top: 12px; }
          .total-row { display: flex; justify-content: space-between; padding: 4px 0; }
          .total-final { font-weight: 700; font-size: 15px; border-top: 1px solid #CBD5E1; padding-top: 8px; margin-top: 6px; }
          .badge { display: inline-block; padding: 3px 10px; border-radius: 99px; font-size: 11px; font-weight: 600; background: #ECFDF5; color: #1B6B50; }
        </style>
      </head>
      <body>${bodyHtml}</body>
    </html>
  `);
  win.document.close();
  win.focus();
  win.print();
}
