import { h } from "preact";
import { useEffect } from "preact/hooks";
import { dismissToast, useToast } from "../components/toast";

const AUTO_DISMISS_MS = 4000;

export default function Toast() {
  const toast = useToast();
  const current = toast.value;
  const toastId = current?.id;

  useEffect(() => {
    if (toastId === undefined) return;
    const timer = setTimeout(() => dismissToast(toastId), AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [toastId]);

  if (!current) return null;

  return (
    <div class="toast" role="alert">
      <span class="toast-message">{current.message}</span>
      <button
        type="button"
        class="toast-close"
        aria-label="Dismiss notification"
        onClick={() => dismissToast(current.id)}
      >
        ×
      </button>
    </div>
  );
}
