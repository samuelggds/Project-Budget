import { test } from "node:test";
import assert from "node:assert/strict";
import { recoveryMode, recoveryUrl } from "../src/modules/auth/services/passwordRecovery.ts";

const origin = "https://mgrefrigeracoes.com.br";
const mode = (url) => recoveryMode(new URL(url, origin));
const callback = "#access_token=example&refresh_token=example&token_type=bearer&expires_in=3600&type=recovery";

test("uses the production reset route without taking over the landing page or the admin login", () => {
  assert.equal(recoveryUrl, origin + "/admin/redefinir-senha");
  assert.equal(mode(recoveryUrl), "request");
  assert.equal(mode(recoveryUrl + "/"), "request");
  for (const path of ["/", "/#contato", "/admin", "/admin/", "/admin/clientes"]) {
    assert.equal(mode(path), null);
  }
});

test("routes recovery fragments to the isolated session even on the fallback site URL", () => {
  for (const path of ["/", "/admin", recoveryUrl]) {
    assert.equal(mode(path + callback), "callback");
    assert.equal(mode(path + "#error=access_denied&error_code=otp_expired&error_description=Expired"), "invalid");
    assert.equal(mode(path + "?error_code=otp_expired"), "invalid");
  }
});

test("does not treat incomplete, failed or unrelated redirects as recovery sessions", () => {
  assert.equal(mode(recoveryUrl + "#type=recovery&access_token=example"), "invalid");
  assert.equal(mode(recoveryUrl + callback + "&error=access_denied"), "invalid");
  assert.equal(mode(recoveryUrl + "#type=signup&access_token=example"), "invalid");
  assert.equal(mode("/admin#type=signup&access_token=example"), null);
  assert.equal(mode(recoveryUrl + "?code=unsupported"), "invalid");
});
