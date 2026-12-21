import { useEffect, useState } from "react";

/**
 * Tracks a live countdown synchronized with the backend server clock offset.
 * Purely for display; the backend always enforces authoritative UTC deadlines.
 */
export function useCountdown(targetIso, serverTimeIso, triggerWindowMinutes = 0, status = "") {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [offsetMs, setOffsetMs] = useState(0);

  useEffect(() => {
    if (serverTimeIso) {
      const serverMs = new Date(serverTimeIso).getTime();
      if (!Number.isNaN(serverMs)) {
        setOffsetMs(serverMs - Date.now());
      }
    }
  }, [serverTimeIso]);

  useEffect(() => {
    const id = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const targetMs = targetIso ? new Date(targetIso).getTime() : 0;
  const currentServerNow = nowMs + offsetMs;
  const remainingMs = Math.max(0, targetMs - currentServerNow);
  const triggerWindowMs = triggerWindowMinutes * 60 * 1000;
  const isInTriggerWindow =
    status === "Active" && triggerWindowMs > 0 && remainingMs > 0 && remainingMs <= triggerWindowMs;

  return { remainingMs, isInTriggerWindow, isExpired: remainingMs <= 0 };
}
