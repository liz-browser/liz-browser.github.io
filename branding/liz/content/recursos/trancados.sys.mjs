/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Espacos trancados, para "texto" e "ondevi": cada pagina ou texto guarda de que espaco veio, e o que veio de espaco
// trancado so aparece com ele aberto. Quem decide se esta aberto e a janela (LizBrowser.spaceLockedNow).
// Se um espaco trancado e excluido, o que veio dele e apagado: senao, excluir o espaco seria um jeito de ver tudo sem a senha.
const PREF = "liz.recursos.trancados"; // ids dos espacos trancados na ultima vez que olhamos
const ouvintes = new Set();

const espacos = () => {
  try {
    return JSON.parse(Services.prefs.getStringPref("liz.spaces", "") || "[]").filter(s => s?.id);
  } catch (e) {
    return null; // lista ilegivel: nao mexe em nada
  }
};
const conferir = () => {
  let lista = espacos();
  if (!lista) {
    return;
  }
  let antes = Services.prefs.getStringPref(PREF, "").split(",").filter(Boolean);
  let sumidos = antes.filter(id => !lista.some(s => s.id === id));
  // os sumidos so saem da lista depois de apagados
  Promise.all(sumidos.length ? [...ouvintes].map(f => f(sumidos)) : []).catch(e => console.error("Liz: espaco trancado excluido", e));
  let agora = lista.filter(s => s.lock).map(s => s.id).join(",");
  if (agora !== antes.join(",")) {
    if (agora) {
      Services.prefs.setStringPref(PREF, agora);
    } else {
      Services.prefs.clearUserPref(PREF);
    }
  }
};

export const LizTrancados = {
  // apagar(ids): chamada quando espacos trancados foram excluidos
  ouvir(apagar) {
    if (!ouvintes.size) {
      Services.prefs.addObserver("liz.spaces", conferir);
    }
    ouvintes.add(apagar);
    conferir();
  },
  parar(apagar) {
    if (ouvintes.delete(apagar) && !ouvintes.size) {
      Services.prefs.removeObserver("liz.spaces", conferir);
      Services.prefs.clearUserPref(PREF);
    }
  },
  // ids que estao fechados agora nesta janela
  fechados(L) {
    return (espacos() || []).filter(s => s.lock && (!L?.spaceLockedNow || L.spaceLockedNow(s.id))).map(s => s.id);
  },
  // de que espaco e a aba; "" para as essenciais, que aparecem em todos
  de(L, tab) {
    return tab ? L?.spaceOf?.(tab) || "" : L?.activeSpaceId || "";
  },
};
