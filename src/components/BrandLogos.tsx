import type { SVGProps } from "react";

type LogoProps = SVGProps<SVGSVGElement>;

/** Official GitHub Octocat mark (adapts cleanly to light/dark theme). */
export function GitHubBrandLogo(props: LogoProps) {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="currentColor" aria-hidden {...props}>
      <path d="M12 2C6.48 2 2 6.58 2 12.26c0 4.54 2.87 8.39 6.84 9.75.5.09.68-.22.68-.49 0-.24-.01-.88-.01-1.72-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.05 1.53 1.05.9 1.57 2.35 1.12 2.92.85.09-.66.35-1.12.63-1.38-2.22-.26-4.56-1.14-4.56-5.08 0-1.12.39-2.04 1.03-2.76-.1-.26-.45-1.3.1-2.71 0 0 .84-.27 2.75 1.05a9.3 9.3 0 0 1 5 0c1.91-1.32 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.64 1.03 2.76 0 3.95-2.34 4.82-4.57 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.49A10.02 10.02 0 0 0 22 12.26C22 6.58 17.52 2 12 2Z" />
    </svg>
  );
}

/** GitHub Actions blue play-circle mark (#2088FF). */
export function GitHubActionsLogo(props: LogoProps) {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden {...props}>
      <circle cx="12" cy="12" r="10" fill="#2088FF" />
      <path d="M10 8.2L16.2 12L10 15.8V8.2Z" fill="#FFFFFF" />
    </svg>
  );
}

/** Official GitLab multicolor Tanuki mark. */
export function GitLabBrandLogo(props: LogoProps) {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden {...props}>
      <path d="M12 21.4L15.68 10.08H8.32L12 21.4Z" fill="#E24329" />
      <path d="M12 21.4L8.32 10.08H3.16L12 21.4Z" fill="#FC6D26" />
      <path d="M3.16 10.08L2.04 13.52C1.94 13.84 2.05 14.19 2.32 14.39L12 21.4L3.16 10.08Z" fill="#FCA326" />
      <path d="M3.16 10.08H8.32L6.1 3.25C5.99 2.9 5.49 2.9 5.38 3.25L3.16 10.08Z" fill="#E24329" />
      <path d="M12 21.4L15.68 10.08H20.84L12 21.4Z" fill="#FC6D26" />
      <path d="M20.84 10.08L21.96 13.52C22.06 13.84 21.95 14.19 21.68 14.39L12 21.4L20.84 10.08Z" fill="#FCA326" />
      <path d="M20.84 10.08H15.68L17.9 3.25C18.01 2.9 18.51 2.9 18.62 3.25L20.84 10.08Z" fill="#E24329" />
    </svg>
  );
}

/** GitLab CI/CD pipeline mark (#FC6D26 / #FCA326). */
export function GitLabCILogo(props: LogoProps) {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden {...props}>
      <rect x="2" y="2" width="20" height="20" rx="5" fill="#FC6D26" />
      <circle cx="7.5" cy="12" r="2.1" fill="#FFFFFF" />
      <circle cx="16.5" cy="8.5" r="2.1" fill="#FCA326" />
      <circle cx="16.5" cy="15.5" r="2.1" fill="#FFFFFF" />
      <path d="M9.6 11.4L14.4 9.2M9.6 12.6L14.4 14.8" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/** Official Docker whale mark (#2496ED). */
export function DockerBrandLogo(props: LogoProps) {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden {...props}>
      <path
        d="M13.98 11.08h2.12v-1.9h-2.12v1.9Zm-2.55 0h2.12v-1.9h-2.12v1.9Zm-2.54 0h2.12v-1.9H8.89v1.9Zm-2.54 0h2.12v-1.9H6.35v1.9Zm2.54-2.32h2.12v-1.9H8.89v1.9Zm2.54 0h2.12v-1.9h-2.12v1.9Zm2.55 0h2.12v-1.9h-2.12v1.9Zm-2.55-2.32h2.12v-1.9h-2.12v1.9ZM21.8 11.63c-.45-.3-1.48-.41-2.28-.26-.15-.97-.69-1.82-1.44-2.4l-.3-.22-.24.3c-.48.62-.63 1.65-.56 2.44.04.46.17.93.4 1.32-.6.35-1.57.48-2.32.48H2.24l-.06.35c-.16 1.07-.03 2.15.36 3.16.45 1.15 1.18 2 2.17 2.53 1.12.6 2.47.88 3.92.88 1.56 0 3.06-.35 4.46-1.05 1.44-.72 2.68-1.78 3.63-3.11.79-1.1 1.33-2.35 1.68-3.68.82.06 1.85-.06 2.5-.62.35-.3.62-.7.78-1.13l.12-.33-.12-.07Z"
        fill="#2496ED"
      />
    </svg>
  );
}

/** Semgrep teal triple-bracket / wave mark (#00A67D / #2CCBA8). */
export function SemgrepBrandLogo(props: LogoProps) {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden {...props}>
      <circle cx="7.5" cy="12" r="4.5" stroke="#2CCBA8" strokeWidth="2.4" />
      <circle cx="12" cy="12" r="4.5" stroke="#00A67D" strokeWidth="2.4" />
      <circle cx="16.5" cy="12" r="4.5" stroke="#0B7A5C" strokeWidth="2.4" />
    </svg>
  );
}

/** Astral Ruff neon-lime & deep-plum mark (#261230 / #D7FF64). */
export function RuffBrandLogo(props: LogoProps) {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden {...props}>
      <rect x="2" y="2" width="20" height="20" rx="5" fill="#261230" />
      <path
        d="M7.5 17V7H13.2C15.1 7 16.4 8.1 16.4 9.8C16.4 11.2 15.5 12.2 14.1 12.5L16.8 17H14.1L11.7 12.8H9.8V17H7.5ZM9.8 10.9H13C13.7 10.9 14.1 10.5 14.1 9.8C14.1 9.2 13.7 8.8 13 8.8H9.8V10.9Z"
        fill="#D7FF64"
      />
    </svg>
  );
}

/** Pytest official 4-color vertical bar emblem. */
export function PytestBrandLogo(props: LogoProps) {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden {...props}>
      <rect x="3" y="4" width="3.5" height="16" rx="1" fill="#009FE3" />
      <rect x="8.1" y="4" width="3.5" height="13" rx="1" fill="#7AB51D" />
      <rect x="13.2" y="4" width="3.5" height="10" rx="1" fill="#F39200" />
      <rect x="18.3" y="4" width="3.5" height="7" rx="1" fill="#E52329" />
      <rect x="3" y="4" width="18.8" height="2.4" rx="1" fill="#009FE3" />
    </svg>
  );
}

/** Apache Maven crimson/amber emblem (#C71A36 / #F26522). */
export function MavenBrandLogo(props: LogoProps) {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden {...props}>
      <rect x="2" y="2" width="20" height="20" rx="5" fill="#C71A36" />
      <path d="M6.5 16.5V7.5H9.1L12 12.6L14.9 7.5H17.5V16.5H15.2V11.3L12.7 15.6H11.3L8.8 11.3V16.5H6.5Z" fill="#FFFFFF" />
      <path d="M16.5 4.2L19.8 7.5H16.5V4.2Z" fill="#F26522" />
    </svg>
  );
}

/** Gradle teal ring emblem (#02303A / #1BA8CB). */
export function GradleBrandLogo(props: LogoProps) {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden {...props}>
      <circle cx="12" cy="12" r="10" fill="#02303A" />
      <path
        d="M16.6 9.5C15.7 7.9 14 6.9 12 6.9C9.1 6.9 6.8 9.2 6.8 12C6.8 14.8 9.1 17.1 12 17.1C14.6 17.1 16.7 15.2 17 12.7H12.4V10.8H19.1V12C19.1 16 15.9 19.1 12 19.1C8.1 19.1 4.9 15.9 4.9 12C4.9 8.1 8.1 4.9 12 4.9C14.8 4.9 17.2 6.5 18.3 8.8L16.6 9.5Z"
        fill="#1BA8CB"
      />
    </svg>
  );
}

/** Hadolint Dockerfile blue + check emerald emblem. */
export function HadolintBrandLogo(props: LogoProps) {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden {...props}>
      <rect x="2.5" y="3.5" width="19" height="17" rx="4" fill="#0DB7ED" />
      <path d="M7.5 12.3L10.6 15.3L16.8 8.8" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Lizard code complexity emerald emblem. */
export function LizardBrandLogo(props: LogoProps) {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden {...props}>
      <rect x="2" y="2" width="20" height="20" rx="5" fill="#16A34A" />
      <path d="M6.5 15.5A5.5 5.5 0 1 1 17.5 15.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
      <path d="M12 14.5L15.2 10.2" stroke="#DCFCE7" strokeWidth="2" strokeLinecap="round" />
      <circle cx="12" cy="14.5" r="1.4" fill="#FFFFFF" />
    </svg>
  );
}

/** Actionlint workflow validation indigo/violet emblem. */
export function ActionlintBrandLogo(props: LogoProps) {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden {...props}>
      <rect x="2" y="2" width="20" height="20" rx="5" fill="#6366F1" />
      <path d="M7 9.5L10.5 12L7 14.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12.5 14.5H17" stroke="#C7D2FE" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
