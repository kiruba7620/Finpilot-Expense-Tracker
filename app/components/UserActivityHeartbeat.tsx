"use client";

import { useEffect } from "react";

export default function UserActivityHeartbeat() {
  useEffect(() => {
    const ping = () => {
      void fetch("/api/auth/me", { cache: "no-store" });
    };
    ping();
    const interval = window.setInterval(ping, 60_000);
    window.addEventListener("focus", ping);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", ping);
    };
  }, []);

  return null;
}
