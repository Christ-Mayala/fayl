export function signalerErreurClient(details: {
  message: string;
  stack?: string;
  url?: string;
  fatal?: boolean;
}) {
  try {
    const apiBase = (import.meta.env.VITE_API_URL || '/api/v1/fayl').replace(/\/$/, '');
    fetch(`${apiBase}/erreurs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: details.message,
        stack: details.stack,
        url: details.url || (typeof window !== 'undefined' ? window.location.href : ''),
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
        fatal: !!details.fatal,
      }),
    }).catch(() => {});
  } catch {
    // ignore
  }
}