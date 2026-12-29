/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Volume por aba, parte que roda dentro da pagina.
// O Firefox nao tem volume por aba. Passar o som por WebAudio estragaria sites com audio protegido (DRM) ou de outro
// dominio, entao aqui o volume do proprio <audio>/<video> e multiplicado pelo volume da aba. A pagina continua lendo e
// gravando o volume dela: o valor multiplicado fica escondido. Sons feitos com WebAudio (jogos) passam por um GainNode.
// Com a aba em 100% nada muda: so se anota (sem segurar na memoria) quem toca fora da pagina, porque depois nao da para achar.

const igual = (a, b) => Math.abs(a - b) < 0.0005;

export class LizVolumeChild extends JSWindowActorChild {
  fator = 1;
  logico = new WeakMap(); // elemento -> volume que a pagina acha que tem
  soltos = []; // referencias fracas: <audio> fora do documento e nos ligados direto na saida
  saida = new WeakMap(); // AudioContext -> GainNode
  limite = 64;

  handleEvent(e) {
    if (e.type === "DOMDocElementInserted") {
      this.instalar();
      let f = Services.cpmm.sharedData.get("liz:volume")?.get(this.browsingContext.browserId);
      if (f !== undefined && f !== this.fator) {
        this.mudar(f);
      }
    } else if (e.type === "volumechange") {
      this.volumeMudou(e.composedTarget || e.target);
    } else {
      this.ajustar(e.composedTarget || e.target);
    }
  }

  receiveMessage(m) {
    if (m.name === "volume") {
      this.instalar();
      return { achou: this.mudar(m.data) };
    }
    if (m.name === "fim") {
      this.mudar(1);
      this.desinstalar();
    }
    return null;
  }

  didDestroy() {
    this.ouvir(false);
  }

  // ---- ganchos na pagina
  trocar(proto, nome, desc) {
    let p = Cu.waiveXrays(proto);
    let orig = Object.getOwnPropertyDescriptor(p, nome);
    if (!orig?.configurable) {
      return null;
    }
    this.trocas.push({ p, nome, orig, novo: desc(orig) });
    let t = this.trocas.at(-1);
    let d = { configurable: true, enumerable: orig.enumerable };
    for (let k of ["get", "set", "value"]) {
      if (t.novo[k]) {
        t.novo[k] = d[k] = Cu.exportFunction(t.novo[k], this.win);
        // mesmo nome e mesmo numero de parametros da funcao original
        for (let q of ["name", "length"]) {
          Object.defineProperty(Cu.waiveXrays(d[k]), q, { value: orig[k][q], configurable: true });
        }
      }
    }
    if ("value" in d) {
      d.writable = orig.writable;
    }
    Object.defineProperty(p, nome, d);
    return orig;
  }

  instalar() {
    let win = this.contentWindow;
    if (!win || this.win === win || !win.HTMLMediaElement) {
      return;
    }
    this.win = win;
    this.trocas = [];
    this.completo = false;
    const eu = this;
    try {
      this.trocar(win.HTMLMediaElement.prototype, "play", orig => ({
        value: function play() {
          try {
            eu.tocou(this);
          } catch (e) {}
          return Reflect.apply(orig.value, Cu.waiveXrays(this), []);
        },
      }));
      if (win.AudioNode) {
        this.trocar(win.AudioNode.prototype, "connect", orig => ({
          value: function connect(...args) {
            let alvo = args[0], g = null;
            try {
              if (eu.ehSaida(alvo)) {
                eu.anotar(this);
                g = eu.fator !== 1 || eu.saida.has(alvo.context) ? eu.ganho(alvo) : null;
              }
            } catch (e) {}
            if (g) {
              args[0] = g;
            }
            let r = Reflect.apply(orig.value, Cu.waiveXrays(this), args.map(a => Cu.waiveXrays(a)));
            if (g) {
              win.setTimeout(() => eu.todas().forEach(el => eu.ajustar(el)), 0);
            }
            return g ? Cu.waiveXrays(alvo) : r;
          },
        }));
      }
    } catch (e) {
      console.error("Liz: volume por aba", e);
    }
  }

  // so quando a aba sai de 100%
  completar() {
    if (this.completo) {
      return;
    }
    this.completo = true;
    const eu = this, win = this.win;
    this.trocar(win.HTMLMediaElement.prototype, "volume", orig => ({
      get: function volume() {
        return eu.logico.get(this) ?? Reflect.apply(orig.get, Cu.waiveXrays(this), []);
      },
      set: function volume(v) {
        let n = +v;
        if (!(n >= 0 && n <= 1)) {
          Reflect.apply(orig.set, Cu.waiveXrays(this), [v]); // a pagina recebe o erro de sempre
          return;
        }
        let antes = eu.logico.get(this);
        eu.logico.set(this, n);
        if (antes === n) {
          return;
        }
        this.volume = n * eu.fatorDe(this);
        if (!eu.fatorDe(this)) {
          // em 0% o valor real nao muda, mas o controle da pagina espera o aviso
          let el = this;
          win.setTimeout(() => el.dispatchEvent(new win.Event("volumechange")), 0);
        }
      },
    }));
    if (win.AudioNode) {
      this.trocar(win.AudioNode.prototype, "disconnect", orig => ({
        value: function disconnect(...args) {
          try {
            let g = eu.ehSaida(args[0]) && eu.saida.get(args[0].context);
            if (g) {
              args[0] = g;
            }
          } catch (e) {}
          return Reflect.apply(orig.value, Cu.waiveXrays(this), args.map(a => Cu.waiveXrays(a)));
        },
      }));
    }
    this.ouvir(true);
  }

  desinstalar() {
    this.ouvir(false);
    for (let t of (this.trocas || []).reverse()) {
      try {
        // se outro programa ja trocou por cima, deixa como esta: os nossos ganchos em 100% so repassam
        let agora = Object.getOwnPropertyDescriptor(t.p, t.nome);
        if (["get", "set", "value"].every(k => !t.novo[k] || agora[k] === t.novo[k])) {
          Object.defineProperty(t.p, t.nome, t.orig);
        }
      } catch (e) {}
    }
    this.trocas = [];
    this.soltos = [];
    this.win = null;
  }

  ouvir(sim) {
    let alvo = sim ? this.docShell?.chromeEventHandler : this.alvo;
    if (!alvo || sim === !!this.alvo) {
      return;
    }
    this.alvo = sim ? alvo : null;
    this.ouvinte ||= e => {
      let el = e.composedTarget || e.target;
      if (el?.ownerDocument?.defaultView === this.win) {
        this.handleEvent(e);
      }
    };
    for (let t of ["loadstart", "play", "playing", "volumechange"]) {
      alvo[sim ? "addEventListener" : "removeEventListener"](t, this.ouvinte, true);
    }
  }

  // ---- <audio> e <video>
  anotar(x) {
    if (this.soltos.length >= this.limite) {
      this.soltos = this.soltos.filter(r => r.get());
      this.limite = Math.max(64, this.soltos.length * 2);
    }
    if (!this.soltos.some(r => r.get() === x)) {
      this.soltos.push(Cu.getWeakReference(x));
    }
  }

  tocou(el) {
    if (!el.isConnected || el.getRootNode() !== el.ownerDocument) {
      this.anotar(el);
    }
    this.ajustar(el);
  }

  ajustar(el) {
    if (!this.completo || !this.win.HTMLMediaElement.isInstance(el)) {
      return false;
    }
    if (!this.logico.has(el)) {
      this.logico.set(el, el.volume);
    }
    // som que a pagina passou para o WebAudio ja e abaixado na saida: aqui seria abaixar duas vezes
    let v = this.logico.get(el) * this.fatorDe(el);
    if (!igual(el.volume, v)) {
      el.volume = v;
    }
    return true;
  }

  fatorDe(el) {
    return el.mozAudioCaptured && this.contextos?.length ? 1 : this.fator;
  }

  // o controle de volume do proprio Firefox (<video controls>) mexe no valor real: vira o volume da pagina, sem passar do da aba
  volumeMudou(el) {
    if (!this.completo || !this.win.HTMLMediaElement.isInstance(el)) {
      return;
    }
    if (!this.logico.has(el)) {
      this.ajustar(el);
      return;
    }
    let f = this.fatorDe(el);
    if (f && !igual(el.volume, this.logico.get(el) * f)) {
      this.logico.set(el, Math.min(1, el.volume / f));
    }
    this.ajustar(el);
  }

  midias() {
    let lista = [];
    let olhar = raiz => {
      for (let el of raiz.querySelectorAll("*")) {
        if (this.win.HTMLMediaElement.isInstance(el)) {
          lista.push(el);
        }
        let sombra = el.openOrClosedShadowRoot;
        if (sombra) {
          olhar(sombra);
        }
      }
    };
    olhar(this.document);
    return lista;
  }

  todas() {
    return new Set([...this.midias(), ...this.soltos.map(r => r.get()).filter(Boolean)]);
  }

  // ---- WebAudio
  ehSaida(no) {
    let w = this.win;
    return !!no && w.AudioDestinationNode.isInstance(no) && !w.OfflineAudioContext.isInstance(no.context);
  }

  ganho(saida) {
    let ctx = saida.context, g = this.saida.get(ctx);
    if (!g) {
      g = new this.win.GainNode(ctx);
      g.gain.value = this.fator;
      // connect original: o gancho nao pode mandar o ganho para ele mesmo
      let liga = this.trocas.find(t => t.nome === "connect")?.orig.value;
      Reflect.apply(liga, Cu.waiveXrays(g), [Cu.waiveXrays(saida)]);
      this.saida.set(ctx, g);
      this.contextos ||= [];
      this.contextos.push(Cu.getWeakReference(g));
    }
    return g;
  }

  // muda o volume da aba nesta pagina; devolve quantas fontes de som achou tocando
  mudar(f) {
    if (!this.win || f === 1 && !this.completo) {
      this.fator = f;
      return 0;
    }
    this.fator = f;
    this.completar();
    let achou = 0, fontes = this.todas();
    // primeiro o WebAudio: ajustar() precisa saber se a pagina usa
    for (let el of fontes) {
      if (this.win.AudioNode?.isInstance(el)) {
        // no ja ligado na saida: passa pelo ganho
        let saida = el.context.destination;
        if (el.context.state !== "closed") {
          achou++;
          this.saida.has(el.context) || this.ganho(saida);
          for (let i = 0; i < el.numberOfOutputs; i++) {
            try {
              el.disconnect(saida, i);
              el.connect(this.saida.get(el.context), i);
            } catch (e) {
              // esta saida do no nao estava ligada no destino
            }
          }
        }
      }
    }
    for (let el of fontes) {
      if (this.ajustar(el)) {
        achou += !el.paused;
      }
    }
    for (let r of this.contextos || []) {
      let g = r.get();
      if (g) {
        g.gain.setTargetAtTime(f, g.context.currentTime, 0.015); // sem estalo
      }
    }
    return achou;
  }
}
