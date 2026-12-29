/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Recurso "Arquivo aberto fora de Downloads": quando a pessoa escolhe so abrir um arquivo (e nao salvar),
// ele vai para a pasta temporaria do Windows em vez de encher a pasta Downloads.
// Usa a opcao do proprio Firefox browser.download.start_downloads_in_tmp_dir (escondida no about:config).
"use strict";
LizRecursos.modulos.abertos = {
  start() {
    Services.prefs.setBoolPref("browser.download.start_downloads_in_tmp_dir", true);
    return motivo => {
      if (motivo === "desligou") {
        Services.prefs.clearUserPref("browser.download.start_downloads_in_tmp_dir");
      }
    };
  },
};