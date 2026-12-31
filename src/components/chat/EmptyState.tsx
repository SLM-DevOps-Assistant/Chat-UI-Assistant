"use client";

import { ToolMarquee } from "@/components/ToolMarquee";
import styles from "./EmptyState.module.css";

export function EmptyState() {
  return (
    <div className={styles.wrap}>
      <div className={styles.hero}>
        <h1 className={styles.title}>Code, debug, test, and ship.</h1>
        <p className={styles.quote}>
          Connect your tools to one workspace and let specialist agents handle the heavy lifting.
        </p>
      </div>

      <ToolMarquee />
    </div>
  );
}
