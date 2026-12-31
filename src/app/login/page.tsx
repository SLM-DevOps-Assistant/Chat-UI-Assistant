"use client";

import { useGitHubAuth } from "@/hooks/useGitHubAuth";
import { LoginView } from "@/components/chat/LoginView";

export default function LoginPage() {
  const { sessionOAuthConfigured, notice, connect } = useGitHubAuth();

  return (
    <LoginView
      oauthConfigured={sessionOAuthConfigured}
      authNotice={notice}
      onConnectGitHub={connect}
    />
  );
}
