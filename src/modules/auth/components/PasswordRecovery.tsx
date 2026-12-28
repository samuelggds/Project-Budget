import { useEffect, useState, type FormEvent } from "react";
import { recoveryPath, recoveryUrl } from "../services/passwordRecovery";
import { isAuthConfigured, recovery, supabase } from "../services/supabase";
import "./passwordRecovery.css";

type Step = "checking" | "request" | "sent" | "change" | "done";
const invalidLink = "Este link expirou, já foi usado ou é inválido. Solicite um novo link abaixo.";

export function PasswordRecovery({ onBack }: { onBack?: () => void }) {
  const [step, setStep] = useState<Step>(recovery === "callback" ? "checking" : "request");
  const [error, setError] = useState(recovery === "invalid" ? invalidLink : "");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (recovery === "invalid") window.history.replaceState(null, "", recoveryPath);
    if (recovery !== "callback") return;
    let active = true;
    // In this mode the client starts empty and only accepts the email callback.
    const check = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (!active) return;
        if (error || !data.session) throw new Error();
        setStep("change");
      } catch {
        if (!active) return;
        setError(invalidLink);
        setStep("request");
      } finally {
        if (active) window.history.replaceState(null, "", recoveryPath);
      }
    };
    void check();
    return () => { active = false; };
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    setError("");
    setBusy(true);
    try {
      if (step === "request") {
        const email = String(form.get("email") || "").trim();
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: recoveryUrl });
        if (error) {
          setError(error.status === 429
            ? "Muitas solicitações. Aguarde um pouco antes de tentar novamente."
            : "Não foi possível solicitar o link. Tente novamente.");
          return;
        }
        setStep("sent");
      } else if (step === "change") {
        const password = String(form.get("password") || "");
        if (password !== form.get("confirmation")) {
          setError("As senhas não coincidem.");
          return;
        }
        const { error } = await supabase.auth.updateUser({ password });
        if (error) {
          if (error.status === 401 || error.status === 403 || error.name === "AuthSessionMissingError") {
            setStep("request");
            setError(invalidLink);
          } else if (error.code === "same_password") {
            setError("Escolha uma senha diferente da anterior.");
          } else {
            setError("Não foi possível salvar. Use uma senha mais forte e tente novamente.");
          }
          return;
        }
        setStep("done");
        // Do not turn a successful password change into an error if logout is offline.
        await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
      }
    } catch {
      setError("Verifique sua conexão e tente novamente.");
    } finally {
      setBusy(false);
    }
  };

  const titles = {
    checking: "Conferindo o link…",
    request: "Recuperar acesso",
    sent: "Confira seu e-mail",
    change: "Crie uma nova senha",
    done: "Senha atualizada",
  };

  return (
    <main className="login-page">
      <section className="login-card recovery-card">
        <div className="login-brand">
          <img src="/MG.jpg" alt="MG Refrigeração" />
          <div><strong>MG Orçamentos</strong><span>Acesso administrativo</span></div>
        </div>
        <div className="login-heading" aria-live="polite">
          <p>REDEFINIÇÃO DE SENHA</p>
          <h1>{titles[step]}</h1>
          {step === "request" && <span>Informe o e-mail da conta de administrador para receber o link.</span>}
          {step === "sent" && <span>Se o e-mail estiver cadastrado, você receberá um link. Abra apenas o mais recente e confira também a pasta de spam.</span>}
          {step === "change" && <span>Use pelo menos 8 caracteres e uma senha exclusiva.</span>}
          {step === "done" && <span>Volte ao login e entre com a nova senha.</span>}
        </div>
        {!isAuthConfigured ? <div className="login-warning">Autenticação indisponível.</div> :
          (step === "request" || step === "change") && (
            <form key={step} onSubmit={submit}>
              {error && <div role="alert" className="login-error">{error}</div>}
              {step === "request" ? (
                <label>E-mail<input name="email" type="email" autoComplete="email" required /></label>
              ) : (
                <>
                  <label>Nova senha<input type="password" name="password" minLength={8} autoComplete="new-password" required /></label>
                  <label>Confirme a nova senha<input type="password" name="confirmation" minLength={8} autoComplete="new-password" required /></label>
                </>
              )}
              <button className="button primary" disabled={busy}>
                {busy ? "Aguarde…" : step === "change" ? "Salvar nova senha" : "Enviar link"}
              </button>
            </form>
          )}
        {onBack ? (
          <button type="button" className="login-link" onClick={onBack}>Voltar ao login</button>
        ) : <a className="login-link" href="/admin">Voltar ao login</a>}
      </section>
    </main>
  );
}
