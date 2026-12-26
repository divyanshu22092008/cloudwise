export function formatInr(amount, options = {}) {
  const num = Number(amount || 0);
  const maxDigits = options.decimals ?? (Math.abs(num % 1) < 0.005 ? 0 : 2);
  return `₹${num.toLocaleString('en-IN', {
    minimumFractionDigits: maxDigits,
    maximumFractionDigits: maxDigits,
  })}`;
}

export function formatNumber(value, decimals = 0) {
  const num = Number(value || 0);
  return num.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatDate(isoString) {
  if (!isoString) return '-';
  try {
    return new Date(isoString).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return isoString;
  }
}

export function formatHour(hour) {
  return `${String(hour).padStart(2, '0')}:00`;
}
