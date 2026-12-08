"use client";

import { useEffect, useState } from "react";
import { fetchAgents } from "@/lib/api";
import type { AgentInfo, GatewayStatus } from "@/lib/types";

/** Loads the agent catalog once; doubles as a gateway health signal. */
export function useAgents() {
  const [agents, setAgents] = useState<AgentInfo[]>([]);
  const [status, setStatus] = useState<GatewayStatus>("loading");

  useEffect(() => {
    const controller = new AbortController();

    fetchAgents(controller.signal)
      .then((list) => {
        setAgents(list);
        setStatus("online");
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setStatus("offline");
      });

    return () => controller.abort();
  }, []);

  return { agents, status };
}
