"use client";

import { GitHubBrandLogo, GitLabBrandLogo } from "@/components/BrandLogos";
import { ToolMarquee } from "@/components/ToolMarquee";
import styles from "./LoginView.module.css";

interface LoginViewProps {
  oauthConfigured: boolean;
  authNotice?: string | null;
  onConnectGitHub: () => void;
}

export function LoginView({
  oauthConfigured,
  authNotice,
  onConnectGitHub,
}: LoginViewProps) {
  return (
    <div className={styles.page}>
      <header className={styles.brandHeader}>
        <img src="/bimo-logo.png" alt="Bimo Code" className={styles.brandLogo} />
        <span className={styles.brandName}>Bimo Code</span>
      </header>

      <main className={styles.grid}>
        <section className={styles.leftCol}>
          <div className={styles.content}>
            <div className={styles.hero}>
              <h1 className={styles.title}>Code, debug, test, and ship.</h1>
              <p className={styles.subtitle}>
                Connect your repositories and developer tools. Bimo Code reviews code, runs
                security and sandbox tests, diagnoses CI pipelines, and stages verified changes.
              </p>
            </div>

            <div className={styles.authBox}>
              {authNotice && (
                <div className={styles.notice} role="status">
                  {authNotice}
                </div>
              )}

              <button
                type="button"
                onClick={onConnectGitHub}
                disabled={!oauthConfigured}
                className={styles.githubBtn}
              >
                <GitHubBrandLogo width={18} height={18} />
                <span>Continue with GitHub</span>
              </button>

              <button
                type="button"
                disabled
                aria-disabled="true"
                className={styles.gitlabBtn}
                title="GitLab sign-in is coming soon"
              >
                <span className={styles.gitlabBtnInner}>
                  <GitLabBrandLogo width={18} height={18} />
                  <span>Continue with GitLab</span>
                </span>
                <span className={styles.soonBadge}>Soon</span>
              </button>

              <p className={styles.hint}>
                {oauthConfigured
                  ? "Authorizes your GitHub account and keeps your threads and tokens isolated."
                  : "GitHub OAuth credentials are not configured on the orchestrator."}
              </p>
            </div>

            <div className={styles.toolsWrap}>
              <ToolMarquee />
            </div>
          </div>
        </section>

        <aside className={styles.rightCol} aria-hidden="true">
          <div className={styles.photoFrame}>
            <img
              src="/login-hero.jpg"
              alt="Developer coding alongside Bimo"
              className={styles.photo}
            />
          </div>
        </aside>
      </main>
    </div>
  );
}
