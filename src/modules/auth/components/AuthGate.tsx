import { useEffect, useState, type ReactNode } from "react";
import { isAuthConfigured, supabase } from "../services/supabase";
import { LoginPage } from "./LoginPage";

const apiBase = "__TAURI_INTERNALS__" in window
  ? String(import.meta.env.VITE_API_URL || "").replace(/\/+$/, "")
  : "";

type Access = "checking" | "signedOut" | "allowed" | "denied" | "unavailable";

export function AuthGate({ children }: { children: ReactNode }) {
  const [access, setAccess] = useState<Access>(isAuthConfigured ? "checking" : "signedOut");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!isAuthConfigured) return;
    let pending: AbortController | undefined;
    let authorizedUser: string | undefined;

    // INITIAL_SESSION covers reopening the app. Never trust a cached profile on its own.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      pending?.abort();
      if (!session?.access_token) {
        authorizedUser = undefined;
        setAccess("signedOut");
        return;
      }

      // Keep an open budget mounted during token refresh for the same account.
      if (authorizedUser !== session.user.id) setAccess("checking");
      const controller = new AbortController();
      pending = controller;
      void fetch(apiBase + "/api/auth/admin-session", {
        headers: { Authorization: "Bearer " + session.access_token },
        cache: "no-store",
        signal: controller.signal,
      }).then(async (response) => {
        if (response.status === 401 || response.status === 403) {
          if (controller.signal.aborted) return;
          authorizedUser = undefined;
          setAccess("denied");
          return;
        }
        if (!response.ok || (await response.json()).authorized !== true) {
          throw new Error("Sessão não confirmada.");
        }
        if (controller.signal.aborted) return;
        authorizedUser = session.user.id;
        setAccess("allowed");
      }).catch(() => {
        if (controller.signal.aborted) return;
        authorizedUser = undefined;
        setAccess("unavailable");
      });
    });

    return () => {
      pending?.abort();
      data.subscription.unsubscribe();
    };
  }, [retry]);

  if (access === "checking") return <div className="auth-loading"><img src="/MG.jpg" alt="MG" /><span>Verificando acesso...</span></div>;
  if (access === "signedOut") return <LoginPage />;
  if (access === "allowed") return <>{children}</>;

  return (
    <main className="login-page">
      <section className="login-card">
        <div className="login-error" role="alert">
          {access === "denied" ? "Sessão expirada ou conta sem permissão." : "Não foi possível confirmar o acesso."}
        </div>
        {access === "unavailable" && (
          <button className="button primary" onClick={() => { setAccess("checking"); setRetry((value) => value + 1); }}>
            Tentar novamente
          </button>
        )}
        <button className="button" onClick={() => void supabase.auth.signOut({ scope: "local" })}>Voltar ao login</button>
      </section>
    </main>
  );
}
