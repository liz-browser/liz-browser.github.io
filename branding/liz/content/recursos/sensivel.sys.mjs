/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Filtro usado por "texto" e "ondevi": sites e enderecos de banco, pagamento e login, que nenhum dos dois guarda.
// Na duvida o filtro prefere deixar de guardar.

const BANCOS = [
  "bb.com.br", "caixa.gov.br", "itau.com.br", "bradesco.com.br", "santander.com.br", "nubank.com.br", "inter.co", "c6bank.com.br",
  "btgpactual.com", "picpay.com", "mercadopago.com.br", "mercadopago.com", "pagseguro.uol.com.br", "pagseguro.com.br", "pagbank.com.br", "sicoob.com.br",
  "sicredi.com.br", "banrisul.com.br", "neon.com.br", "next.me", "safra.com.br", "xpi.com.br", "rico.com.vc", "clear.com.br", "stone.com.br",
  "serasa.com.br", "acesso.gov.br", "paypal.com", "wise.com", "revolut.com", "stripe.com", "chase.com", "wellsfargo.com", "citi.com", "capitalone.com",
  "americanexpress.com", "hsbc.com", "hsbc.co.uk", "barclays.co.uk", "monzo.com", "n26.com", "ing.com", "bbva.com", "bbva.es", "bbva.mx", "santander.com",
  "caixabank.es", "coinbase.com", "binance.com", "kraken.com", "metamask.io", "bitwarden.com", "1password.com", "lastpass.com", "dashlane.com",
];
const LOGIN_HOSTS = /^(login|logon|signin|auth|sso|id|idp|accounts?|contas?|passport|oauth|secure|seguro|checkout|pay|payments?)\./;
// um pedaco inteiro do caminho: /login, /sign-in.php, /recuperar-senha, /users/password/new
const LOGIN_PEDACO = /^(log-?in|log-?on|log_in|sign-?in|sign_in|sign-?up|sign_up|entrar|acesso|iniciar-sesion|auth|oauth2?|sso|saml2?|2fa|mfa|otp|two-factor|passwords?|senhas?|password_reset|contrasena|checkout|payments?|pagamentos?|pagos?|billing|wallet|carteira)(\.\w{2,5})?$|(senha|password|contrasena)/;

export const LizSensivel = {
  banco(host) {
    host = (host || "").toLowerCase().replace(/\.$/, "");
    return host.endsWith(".b.br") || host.endsWith(".bank") || BANCOS.some(b => host === b || host.endsWith("." + b)) ||
      host.split(".").slice(0, -1).some(p => /^(banco|bank|banking|ibank)|(bank|banking|banco)$/.test(p));
  },
  // endereco (texto) de banco, pagamento ou login
  endereco(spec) {
    let u;
    try {
      u = new URL(spec);
    } catch (e) {
      return true;
    }
    if (!/^https?:$/.test(u.protocol)) {
      return true;
    }
    return this.banco(u.hostname) || LOGIN_HOSTS.test(u.hostname) || u.pathname.toLowerCase().split("/").some(p => LOGIN_PEDACO.test(p));
  },
  // numero de cartao dentro de um texto (13 a 19 digitos que passam na conta de Luhn)
  temCartao(texto) {
    for (let m of String(texto).matchAll(/(?:\d[ .-]?){12,18}\d/g)) {
      let d = m[0].replace(/\D/g, "");
      for (let n = Math.min(19, d.length); n >= 13; n--) {
        for (let i = 0; i + n <= d.length; i++) {
          let s = 0, p = d.slice(i, i + n);
          for (let k = 0; k < n; k++) {
            let v = +p[n - 1 - k];
            s += k % 2 ? (v > 4 ? v * 2 - 9 : v * 2) : v;
          }
          if (s % 10 === 0 && /^[2-6]/.test(p)) {
            return true;
          }
        }
      }
    }
    return false;
  },
  // endereco sem o #pedaco (menos em sites que usam #/rota como pagina)
  chave(spec) {
    let i = spec.indexOf("#");
    if (i < 0) {
      return spec;
    }
    let h = spec.slice(i).replace(/:~:.*$/, "");
    return /^#[/!]./.test(h) ? spec.slice(0, i) + h : spec.slice(0, i);
  },
};
