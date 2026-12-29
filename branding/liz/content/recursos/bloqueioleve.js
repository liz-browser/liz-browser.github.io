/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Recurso "Bloqueio leve": liga a protecao rigorosa contra rastreadores que ja vem no Firefox (lista da
// Disconnect, sem extensao e sem memoria a mais). Nao tira todos os anuncios como o uBlock Origin, mas corta os
// que seguem voce de site em site. Testado no terra.com.br: de 214 para 165 pedidos e de 44 para 27 sites de fora.
// O bloqueador em Rust que o Firefox 161/162 traz (content-classifier) ainda e experimental e nao bloqueou nada a
// mais no mesmo teste, por isso nao e usado.
"use strict";
LizRecursos.modulos.bloqueioleve = {
  start() {
    if (Services.prefs.getStringPref("browser.contentblocking.category", "standard") !== "strict") {
      Services.prefs.setStringPref("browser.contentblocking.category", "strict");
    }
    return motivo => {
      if (motivo === "desligou" && Services.prefs.getStringPref("browser.contentblocking.category", "") === "strict") {
        Services.prefs.setStringPref("browser.contentblocking.category", "standard");
      }
    };
  },
};