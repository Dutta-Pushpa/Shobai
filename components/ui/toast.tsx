"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icons";

/**
 * Short, polite confirmation ("Saved on this device"). The live region is
 * always mounted so screen readers announce changes; the visual chip fades
 * after a few seconds.
 */
export function useToast(durationMs = 3000) {
  const [message, setMessage] = useState("");
  const timer = useRef<number | undefined>(undefined);

  const show = useCallback(
    (text: string) => {
      window.clearTimeout(timer.current);
      setMessage(text);
      timer.current = window.setTimeout(() => setMessage(""), durationMs);
    },
    [durationMs],
  );

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return { message, show };
}

export function Toast({ message }: { message: string }) {
  return (
    <div className="toast-region" role="status" aria-live="polite">
      {message ? (
        <p className="toast">
          <Icon name="check" size={18} /> {message}
        </p>
      ) : null}
    </div>
  );
}
