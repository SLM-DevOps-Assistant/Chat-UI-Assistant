"use client";

import { useEffect, useState } from "react";
import { cx } from "@/lib/utils";
import { CheckIcon, CopyIcon } from "./icons";
import styles from "./CopyButton.module.css";

interface CopyButtonProps {
  /** Static text, or a getter evaluated at click time (e.g. rendered DOM text). */
  text: string | (() => string);
  label?: string;
  tone?: "light" | "dark";
}

export function CopyButton({ text, label = "Copy", tone = "light" }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function handleCopy() {
    const value = typeof text === "function" ? text() : text;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      try {
        const ta = document.createElement("textarea");
        ta.value = value;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        setCopied(true);
      } catch {
        // Clipboard unavailable
      }
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={cx(styles.button, tone === "dark" && styles.dark, copied && styles.copied)}
      aria-label={copied ? "Copied" : label}
    >
      {copied ? <CheckIcon width={14} height={14} /> : <CopyIcon width={14} height={14} />}
      <span>{copied ? "Copied" : label}</span>
    </button>
  );
}
