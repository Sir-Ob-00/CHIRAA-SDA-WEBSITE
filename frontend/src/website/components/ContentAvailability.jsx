import { useState } from 'react';
import { refreshWebsiteContent, useWebsiteContentStatus } from '../../content/useWebsiteContent';

export function ContentUnavailable({ loading = false }) {
  const [retrying, setRetrying] = useState(false);
  const reload = async () => {
    setRetrying(true);
    try { await refreshWebsiteContent(true); } catch { /* Keep the reload control available. */ }
    finally { setRetrying(false); }
  };
  return (
    <div role="status" className="mx-auto my-8 max-w-3xl rounded-xl border border-church-beige-dark bg-church-beige-light px-6 py-10 text-center">
      <p className="font-subtitle text-xl font-semibold text-church-blue">{loading ? 'Loading content…' : 'Content Unavailable'}</p>
      <button type="button" onClick={reload} disabled={loading || retrying} className="mt-5 rounded-lg bg-church-blue px-6 py-2 font-button text-white disabled:opacity-50">{retrying ? 'Reloading…' : 'Reload'}</button>
    </div>
  );
}

function hasContent(value) {
  if (typeof value === 'string') return !!value.trim();
  if (Array.isArray(value)) return value.some(hasContent);
  if (value && typeof value === 'object') return Object.values(value).some(hasContent);
  return false;
}

export default function ContentAvailability({ section, field, children }) {
  const { status, published } = useWebsiteContentStatus();
  const value = field ? published?.[section]?.[field] : published?.[section];
  if (!hasContent(value)) return <ContentUnavailable loading={status === 'loading'} />;
  return children;
}
