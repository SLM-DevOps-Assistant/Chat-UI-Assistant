"use client";

import type { Conversation, GatewayStatus } from "@/lib/types";
import { cx } from "@/lib/utils";
import { LogoMark, PlusIcon, TrashIcon } from "@/components/icons";
import styles from "./Sidebar.module.css";

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  gatewayStatus: GatewayStatus;
  agentCount: number;
  open: boolean;
  onSelect: (id: string) => void;
  onNewChat: () => void;
  onDelete: (id: string) => void;
  onCloseMobile: () => void;
}

export function Sidebar({
  conversations,
  activeId,
  gatewayStatus,
  agentCount,
  open,
  onSelect,
  onNewChat,
  onDelete,
  onCloseMobile,
}: SidebarProps) {
  return (
    <>
      {open && <div className={styles.backdrop} onClick={onCloseMobile} aria-hidden />}
      <aside className={cx(styles.sidebar, open && styles.open)} aria-label="Chat history">
        <div className={styles.header}>
          <div className={styles.brand}>
            <span className={styles.logo}>
              <LogoMark width={24} height={24} />
            </span>
            <div className={styles.brandText}>
              <span className={styles.brandName}>DevOps Studio</span>
              <span className={styles.brandSub}>SLM Gateway</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onNewChat();
              onCloseMobile();
            }}
            className={styles.newButton}
          >
            <PlusIcon width={15} height={15} />
            <span>New review</span>
          </button>
        </div>

        <div className={styles.sectionLabel}>Threads</div>
        <nav className={styles.list}>
          {conversations.length === 0 ? (
            <p className={styles.empty}>No conversations yet. Paste a GitHub URL to begin.</p>
          ) : (
            conversations.map((conv) => {
              const isActive = conv.id === activeId;
              return (
                <div
                  key={conv.id}
                  className={cx(styles.item, isActive && styles.active)}
                >
                  <button
                    type="button"
                    className={styles.itemSelect}
                    onClick={() => {
                      onSelect(conv.id);
                      onCloseMobile();
                    }}
                    title={conv.title}
                  >
                    <span className={styles.itemTitle}>{conv.title}</span>
                  </button>
                  <button
                    type="button"
                    className={styles.itemDelete}
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(conv.id);
                    }}
                    aria-label={`Delete ${conv.title}`}
                    title="Delete thread"
                  >
                    <TrashIcon width={14} height={14} />
                  </button>
                </div>
              );
            })
          )}
        </nav>

        <div className={styles.footer}>
          <span
            className={cx(
              styles.statusDot,
              gatewayStatus === "online" && styles.online,
              gatewayStatus === "offline" && styles.offline,
            )}
          />
          <span className={styles.statusText}>
            {gatewayStatus === "loading" && "Connecting to gateway…"}
            {gatewayStatus === "online" &&
              `Gateway online · ${agentCount} ${agentCount === 1 ? "agent" : "agents"}`}
            {gatewayStatus === "offline" && "Gateway offline"}
          </span>
        </div>
      </aside>
    </>
  );
}
