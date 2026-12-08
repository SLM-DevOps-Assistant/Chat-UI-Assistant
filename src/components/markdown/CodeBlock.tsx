"use client";

import { Children, isValidElement, useRef, type ReactNode } from "react";
import { CopyButton } from "@/components/CopyButton";
import styles from "./CodeBlock.module.css";

function languageOf(children: ReactNode): string | null {
  const child = Children.toArray(children)[0];
  if (!isValidElement<{ className?: string }>(child)) return null;
  return /language-([\w-]+)/.exec(child.props.className ?? "")?.[1] ?? null;
}

export function CodeBlock({ children }: { children: ReactNode }) {
  const preRef = useRef<HTMLPreElement>(null);

  return (
    <div className={styles.block}>
      <div className={styles.bar}>
        <span className={styles.language}>{languageOf(children) ?? "text"}</span>
        <CopyButton tone="dark" text={() => preRef.current?.textContent ?? ""} />
      </div>
      <pre ref={preRef} className={styles.pre}>
        {children}
      </pre>
    </div>
  );
}
