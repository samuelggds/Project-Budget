import { createClient } from "@supabase/supabase-js";
import { recoveryMode } from "./passwordRecovery";

export const recovery = recoveryMode(new URL(window.location.href));

const url = import.meta.env.VITE_SUPABASE_URL || "";
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "";

export const isAuthConfigured = Boolean(url && publishableKey);

export const supabase = createClient(
  url || "https://configuracao-ausente.supabase.co",
  publishableKey || "configuracao-ausente",
  {
    // Password recovery must never use or overwrite a saved administrator session.
    auth: recovery
      ? {
          storageKey: "mg-password-recovery",
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: recovery === "callback",
        }
      : { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
  },
);

