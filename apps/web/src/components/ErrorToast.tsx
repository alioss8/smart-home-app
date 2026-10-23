import { useEffect } from 'react';
import { useHome, useHomeStore } from '@smart-home/core/react';

export function ErrorToast() {
  const store = useHomeStore();
  const error = useHome((s) => s.error);

  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => store.dismissError(), 4000);
    return () => clearTimeout(timer);
  }, [error, store]);

  if (!error) return null;
  return (
    <div className="toast" role="alert">
      {error}
      <button type="button" onClick={() => store.dismissError()} aria-label="Kapat">
        ×
      </button>
    </div>
  );
}
