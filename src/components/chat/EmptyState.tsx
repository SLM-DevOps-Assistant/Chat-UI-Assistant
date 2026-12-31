"use client";

import type { ComponentType, SVGProps } from "react";
import {
  ActionlintBrandLogo,
  DockerBrandLogo,
  GitHubActionsLogo,
  GitHubBrandLogo,
  GitLabBrandLogo,
  GitLabCILogo,
  GradleBrandLogo,
  HadolintBrandLogo,
  LizardBrandLogo,
  MavenBrandLogo,
  PytestBrandLogo,
  RuffBrandLogo,
  SemgrepBrandLogo,
} from "@/components/BrandLogos";
import styles from "./EmptyState.module.css";

interface ToolLogo {
  name: string;
  Logo: ComponentType<SVGProps<SVGSVGElement>>;
}

const TOOLS: ToolLogo[] = [
  { name: "GitHub", Logo: GitHubBrandLogo },
  { name: "GitHub Actions", Logo: GitHubActionsLogo },
  { name: "GitLab", Logo: GitLabBrandLogo },
  { name: "GitLab CI/CD", Logo: GitLabCILogo },
  { name: "Docker Hub", Logo: DockerBrandLogo },
  { name: "Semgrep", Logo: SemgrepBrandLogo },
  { name: "Ruff", Logo: RuffBrandLogo },
  { name: "Pytest", Logo: PytestBrandLogo },
  { name: "Maven", Logo: MavenBrandLogo },
  { name: "Gradle", Logo: GradleBrandLogo },
  { name: "Hadolint", Logo: HadolintBrandLogo },
  { name: "Lizard", Logo: LizardBrandLogo },
  { name: "Actionlint", Logo: ActionlintBrandLogo },
];

export function EmptyState() {
  return (
    <div className={styles.wrap}>
      <div className={styles.hero}>
        <h1 className={styles.title}>Code, debug, test, and ship.</h1>
        <p className={styles.quote}>
          Connect your tools to one workspace and let specialist agents handle the heavy lifting.
        </p>
      </div>

      <div className={styles.marqueeWrap} aria-label="Supported tools and platforms">
        <div className={styles.marqueeTrack}>
          {[0, 1].map((dup) => (
            <ul key={dup} className={styles.logoList} aria-hidden={dup === 1}>
              {TOOLS.map(({ name, Logo }) => (
                <li key={`${dup}-${name}`} className={styles.logoItem}>
                  <Logo width={20} height={20} className={styles.logoSvg} />
                  <span className={styles.logoName}>{name}</span>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </div>
  );
}
