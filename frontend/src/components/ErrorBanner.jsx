import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

export default function ErrorBanner({ message, fields, onDismiss }) {
  if (!message && (!fields || Object.keys(fields).length === 0)) return null;

  return (
    <div
      role="alert"
      className="rounded-2xl border border-[#DC2626]/40 bg-[#FEE2E2] p-4 text-[#1F1F1F] animate-fade-up"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-[#DC2626] shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-[#DC2626]">
            {message || 'Please fix the following errors and try again.'}
          </p>
          {fields && Object.keys(fields).length > 0 && (
            <ul className="mt-2 list-disc list-inside space-y-1 text-xs text-[#1F1F1F]">
              {Object.entries(fields).map(([key, msg]) => (
                <li key={key}>
                  <span className="font-semibold capitalize">{key}:</span> {msg}
                </li>
              ))}
            </ul>
          )}
        </div>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-lg p-1 text-[#DC2626] hover:bg-[#DC2626]/10"
            aria-label="Dismiss error"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
