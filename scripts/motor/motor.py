#!/usr/bin/env python3
# This Source Code Form is subject to the terms of the Mozilla Public
# License, v. 2.0. If a copy of the MPL was not distributed with this
# file, You can obtain one at http://mozilla.org/MPL/2.0/.
"""Robo do motor: mantem o Liz no Firefox mais novo (usado por .github/workflows/motor.yml).

    motor.py procurar   ve se a Mozilla lancou um Firefox novo e decide a versao do Liz
    motor.py aplicar    troca o motor no codigo da ultima versao publicada
    motor.py registrar  depois de publicar: anota no main (versao do motor, CHANGELOG, novidades e site)
    motor.py retirar    tira do site uma versao que foi parada
    motor.py avisar     abre (ou comenta) um aviso nas Issues quando algo da errado

A versao so do motor ganha um quarto numero: 1.4.9 -> 1.4.9.1 -> 1.4.9.2. Assim ela nunca bate com
a proxima versao com novidades (1.4.10, 1.5.0...), e o atualizador do Liz ja entende.
"""
import argparse
import datetime
import json
import os
import re
import subprocess
import sys
import time
import urllib.request

DETALHES = "https://product-details.mozilla.org/1.0/firefox_versions.json"
FONTE = "https://raw.githubusercontent.com/mozilla-firefox/firefox/FIREFOX_{t}_RELEASE/browser/locales/l10n-changesets.json"
TENTATIVAS = 3
MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"]


# ------------------------------------------------------------------ utilidades
def baixar_json(url):
    for i in range(4):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "liz-gecko-build"})
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)
        except OSError:
            if i == 3:
                raise
            time.sleep(5 * 2 ** i)


def gh(*args, entrada=None):
    r = subprocess.run(["gh", *args], input=entrada, capture_output=True, text=True, encoding="utf-8")
    if r.returncode:
        sys.exit(f"ERRO: gh {' '.join(args[:3])}: {r.stderr.strip()}")
    return r.stdout


def api(caminho):
    return json.loads(gh("api", caminho))


def num(v):
    v = re.sub(r"esr$", "", v)
    if not re.fullmatch(r"\d+(\.\d+)*", v):
        sys.exit(f"ERRO: versao estranha: {v!r}")
    n = [int(x) for x in v.split(".")]
    while len(n) > 1 and n[-1] == 0:
        n.pop()
    return n


def ler(*p):
    with open(os.path.join(*p), encoding="utf-8", newline="") as f:
        return f.read()


def gravar(texto, *p):
    with open(os.path.join(*p), "w", encoding="utf-8", newline="") as f:
        f.write(texto)


def saida(**kv):
    linhas = [f"{k}={v}" for k, v in kv.items()]
    print("\n".join(linhas))
    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as f:
            f.write("\n".join(linhas) + "\n")


def trocar(texto, padrao, novo, oque):
    texto, n = re.subn(padrao, lambda m: novo, texto, count=1, flags=re.S | re.M)
    if n != 1:
        sys.exit(f"ERRO: nao achei {oque}. O arquivo mudou de formato?")
    return texto


# ------------------------------------------------------------------ procurar
def escolher(detalhes, canal, atual):
    """A versao da Mozilla que o Liz deve usar. canal "esr": so quando o ESR ja alcancou o motor de hoje,
    porque o perfil das pessoas nao abre num motor mais velho."""
    esr = [e for e in (detalhes.get("FIREFOX_ESR_NEXT"), detalhes.get("FIREFOX_ESR")) if e]
    if canal == "esr":
        for e in esr:
            if num(e) >= num(atual):
                return e
        print("O ESR ainda e mais velho que o motor do Liz: por enquanto segue o Firefox normal.")
    return detalhes["LATEST_FIREFOX_VERSION"]


def proxima_versao(base, usadas):
    raiz = ".".join(base.split(".")[:3])
    n = [int(v.split(".")[3]) for v in [base, *usadas] if re.fullmatch(re.escape(raiz) + r"\.\d+", v)]
    return f"{raiz}.{max(n, default=0) + 1}"


def procurar(a):
    def nada(motivo):
        print("Nada a fazer: " + motivo)
        saida(novo="false")

    repo = os.environ["GITHUB_REPOSITORY"]
    if a.versao and not re.fullmatch(r"\d+(\.\d+){1,2}(esr)?", a.versao):
        sys.exit("ERRO: versao do Firefox invalida")
    ultima = api(f"repos/{repo}/releases/latest")
    base_tag = ultima["tag_name"]
    if not re.fullmatch(r"v\d+(\.\d+){2,3}", base_tag):
        sys.exit(f"ERRO: a ultima Release tem uma tag estranha: {base_tag}")
    nomes = [x["name"] for x in ultima["assets"]]
    if not any(n.endswith("-windows-x64-setup.exe") for n in nomes) or not any(n.endswith("-linux-x86_64.tar.xz") for n in nomes):
        return nada(f"a {base_tag} ainda nao tem Windows e Linux; espero ela ficar completa")
    atual = subprocess.run(["git", "show", f"{base_tag}:FIREFOX_VERSION"], capture_output=True, text=True, check=True).stdout.strip()

    det = baixar_json(DETALHES)
    ff = a.versao or escolher(det, a.canal, atual)
    if num(ff) < num(atual):
        return nada(f"o Firefox {ff} e mais velho que o {atual} do Liz (voltar estragaria o perfil das pessoas)")
    if num(ff) == num(atual) and not a.forcar:
        return nada(f"o Liz {base_tag} ja usa o Firefox {atual}, o mais novo")
    if not a.versao and not a.forcar and len(num(ff)) == 1:
        # versao grande: espera uns dias, porque a Mozilla costuma soltar uma correcao logo depois
        dias = (datetime.date.today() - datetime.date.fromisoformat(det["LAST_RELEASE_DATE"])).days
        if dias < a.espera_dias:
            return nada(f"o Firefox {ff} saiu ha {dias} dia(s); espero {a.espera_dias}")

    todas = [r for p in range(1, 4) for r in api(f"repos/{repo}/releases?per_page=100&page={p}")]
    marca = f"<!-- motor:{ff} -->"
    if not a.forcar and any(marca in (r["body"] or "") for r in todas):
        return nada(f"ja houve uma versao com o Firefox {ff} (ela foi parada); espero o proximo Firefox")
    if not a.forcar:
        for i in api(f"repos/{repo}/issues?state=open&per_page=100"):
            if marca in (i["body"] or "") and i["comments"] + 1 >= TENTATIVAS:
                return nada(f"o Firefox {ff} ja falhou {TENTATIVAS} vezes (issue #{i['number']}). Feche a issue para tentar de novo")

    try:
        l10n = baixar_json(FONTE.format(t=ff.replace(".", "_")))["pt-BR"]["revision"]
    except (OSError, KeyError) as e:
        sys.exit(f"ERRO: nao achei a traducao do Firefox {ff}: {e}")
    if not re.fullmatch(r"[0-9a-f]{40}", l10n):
        sys.exit("ERRO: revisao da traducao invalida")
    # num ensaio nada e publicado, mas o numero e o mesmo que sairia
    versao = proxima_versao(base_tag[1:], [r["tag_name"][1:] for r in todas if r["tag_name"].startswith("v")])
    print(f"Firefox {atual} -> {ff}; Liz {base_tag} -> v{versao}")
    saida(novo="true", firefox=ff, antes=atual, l10n=l10n, base=base_tag, versao=versao)


# ------------------------------------------------------------------ aplicar e registrar
def frase(ff, antes):
    esr = ff.endswith("esr")
    ff_, antes_ = re.sub("esr$", "", ff), re.sub("esr$", "", antes)
    t = f"motor atualizado do Firefox {antes_} para o {ff_}" if num(ff) != num(antes) else f"motor Firefox {ff_} compilado de novo"
    return t + (" (ESR, a versão de suporte longo)" if esr else "") + ", com as correções de segurança da Mozilla."


def por_changelog(texto, base, versao, ff, antes):
    if f"## {versao}\n" in texto:
        return texto
    secao = f"## {versao}\n- Mudou: {frase(ff, antes)}\n\n"
    m = re.search(rf"^## {re.escape(base)}\s*$", texto, re.M)
    if not m:
        sys.exit(f"ERRO: nao achei a secao {base} no CHANGELOG.md")
    return texto[:m.start()] + secao + texto[m.start():]


def por_novidades(texto, base, versao, ff, antes):
    if f"v: '{versao}'" in texto:
        return texto
    h = datetime.date.today()
    f = frase(ff, antes)
    F = f[0].upper() + f[1:]
    m = re.search(rf"\{{\s*v: '{re.escape(base)}',", texto)
    if not m:
        sys.exit(f"ERRO: nao achei a versao {base} em liz-notes.js")
    item = (f"{{\n    v: '{versao}', date: '{MESES[h.month - 1]} de {h.year}',\n    summary: '{F}',\n"
            f"    new: [],\n    better: ['{F}'],\n    fix: [],\n  }}, ")
    return texto[:m.start()] + item + texto[m.start():]


def aplicar(a):
    r = a.raiz
    gravar(a.firefox + "\n", r, "FIREFOX_VERSION")
    gravar(a.l10n + "\n", r, "L10N_REVISION")
    base = a.base.lstrip("v")
    p = (r, "branding", "liz", "content", "liz.js")
    gravar(trocar(ler(*p), r'VERSION: "[0-9.]+"', f'VERSION: "{a.versao}"', "VERSION no liz.js"), *p)
    p = (r, "branding", "liz", "content", "liz-notes.js")
    gravar(por_novidades(ler(*p), base, a.versao, a.firefox, a.antes), *p)
    gravar(por_changelog(ler(r, "CHANGELOG.md"), base, a.versao, a.firefox, a.antes), r, "CHANGELOG.md")
    print(f"motor {a.firefox} aplicado na {a.versao}")


def registrar(a):
    """No main: nao mexe em VERSION (quem lanca versao com novidades e gente), so no motor e nas notas."""
    r, base = a.raiz, a.base.lstrip("v")
    if num(ler(r, "FIREFOX_VERSION").strip()) < num(a.firefox):
        gravar(a.firefox + "\n", r, "FIREFOX_VERSION")
        gravar(a.l10n + "\n", r, "L10N_REVISION")
    gravar(por_changelog(ler(r, "CHANGELOG.md"), base, a.versao, a.firefox, a.antes), r, "CHANGELOG.md")
    p = (r, "branding", "liz", "content", "liz-notes.js")
    gravar(por_novidades(ler(*p), base, a.versao, a.firefox, a.antes), *p)
    grande = str(num(a.firefox)[0])
    for nome in ("README.md", "README.pt-BR.md"):
        t = ler(r, nome)
        gravar(re.sub(r"(badge/(?:engine|motor)-Gecko%20)\d+", rf"\g<1>{grande}", t), r, nome)
    # site: a pagina ja le a Release mais nova sozinha; aqui muda o que aparece antes disso (e sem JavaScript)
    p = (r, "docs", "index.html")
    t = trocar(ler(*p), r'const VERSION = "[0-9.]+";', f'const VERSION = "{a.versao}";', "VERSION no site")
    t = re.sub(r'<span class="js-ver">[0-9.]+</span>', f'<span class="js-ver">{a.versao}</span>', t)
    if f'["{a.versao}", ' not in t:
        h = datetime.date.today()
        novo = json.dumps(["Mudou: " + frase(a.firefox, a.antes)], ensure_ascii=False)
        t = trocar(t, r"const news = \[\n", f'const news = [\n  ["{a.versao}", "{MESES[h.month - 1][:3]} {h.year}", {novo}],\n', "as novidades do site")
    gravar(t, *p)
    p = (r, "docs", "patchnotes.html")
    t = ler(*p)
    m = re.search(r'(<script type="text/markdown" id="changelog">\n)(.*?)(\n</script>)', t, re.S)
    if not m:
        sys.exit("ERRO: nao achei o changelog dentro de patchnotes.html")
    t = t[:m.start(2)] + por_changelog(m[2], base, a.versao, a.firefox, a.antes) + t[m.end(2):]
    t = re.sub(r'<span id="cur">[0-9.]+</span>', f'<span id="cur">{a.versao}</span>', t)
    if f'"{a.versao}": {{' not in t:
        t = trocar(t, r"const KNOWN = \{", f'const KNOWN = {{"{a.versao}": {{win: 1, lin: 1}}, ', "KNOWN em patchnotes.html")
    gravar(t, *p)
    print(f"main e site anotados: {a.versao}")


def retirar(a):
    """Tira do site e do CHANGELOG uma versao que foi parada (motor-parar.yml)."""
    r, v = a.raiz, a.versao
    sem = lambda t: re.sub(rf"^## {re.escape(v)}[ \t]*\n.*?(?=^## |\Z)", "", t, count=1, flags=re.S | re.M)
    gravar(sem(ler(r, "CHANGELOG.md")), r, "CHANGELOG.md")
    p = (r, "docs", "index.html")
    t = ler(*p).replace(f'const VERSION = "{v}";', f'const VERSION = "{a.volta}";')
    t = t.replace(f'<span class="js-ver">{v}</span>', f'<span class="js-ver">{a.volta}</span>')
    gravar(re.sub(rf'^[ \t]*\["{re.escape(v)}", .*\n', "", t, count=1, flags=re.M), *p)
    p = (r, "docs", "patchnotes.html")
    t = ler(*p)
    m = re.search(r'(<script type="text/markdown" id="changelog">\n)(.*?)(\n</script>)', t, re.S)
    if m:
        t = t[:m.start(2)] + sem(m[2]) + t[m.end(2):]
    t = t.replace(f'<span id="cur">{v}</span>', f'<span id="cur">{a.volta}</span>')
    gravar(re.sub(rf'"{re.escape(v)}": \{{[^}}]*\}}(, )?', "", t, count=1), *p)
    print(f"{v} saiu do site; volta a aparecer a {a.volta}")


# ------------------------------------------------------------------ avisar
def avisar(a):
    repo = os.environ["GITHUB_REPOSITORY"]
    marca = f"<!-- motor:{a.firefox or 'geral'} -->"
    resumo = ""
    for base, _, arqs in sorted(os.walk(a.relatorios or "/nao-existe")):
        if "resumo.md" in arqs:
            linhas = ler(base, "resumo.md").splitlines()
            resumo += "\n".join([linhas[0], ""] + [x for x in linhas if "❌" in x]) + "\n\n"
    link = f"{os.environ.get('GITHUB_SERVER_URL', 'https://github.com')}/{repo}/actions/runs/{os.environ.get('GITHUB_RUN_ID', '')}"
    if a.publicada:
        oque = (f"O Liz {a.versao} (Firefox {a.firefox}) **foi publicado**, mas uma etapa depois disso falhou: **{a.etapas}**. "
                "Quem usa o Liz recebe a atualização normalmente. Pode faltar atualizar as notas no site ou o main.")
    else:
        alvo = f"o Firefox {a.firefox}" if a.firefox else "a procura por Firefox novo"
        oque = (f"O robô não conseguiu terminar: {alvo}. Parou em: **{a.etapas}**.\n\n"
                "**Nada foi publicado.** A versão atual do Liz continua no ar e funcionando para todo mundo.")
    corpo = (f"{oque}\n\n{resumo}[Ver o que aconteceu]({link}) (os relatórios e as fotos ficam no fim da página, em *Artifacts*).\n\n"
             f"O robô tenta sozinho até {TENTATIVAS} vezes. Se continuar falhando, alguém precisa ajustar o Liz a este Firefox "
             "(veja `scripts/motor/LEIA-ME.md`). Fechar esta issue libera novas tentativas.")
    if a.dono:
        corpo = f"@{a.dono} " + corpo
    abertas = [i for i in api(f"repos/{repo}/issues?state=open&per_page=100") if marca in (i["body"] or "")]
    if abertas:
        gh("api", f"repos/{repo}/issues/{abertas[0]['number']}/comments", "--input", "-", entrada=json.dumps({"body": corpo}))
        print(f"comentario na issue #{abertas[0]['number']}")
    else:
        titulo = f"Motor: o Firefox {a.firefox} não entrou no Liz" if a.firefox and not a.publicada else "Motor: o robô precisa de atenção"
        gh("api", f"repos/{repo}/issues", "--input", "-", entrada=json.dumps({"title": titulo, "body": corpo + "\n\n" + marca}))
        print("issue aberta")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest="cmd", required=True)
    p = sp.add_parser("procurar")
    p.add_argument("--versao", default="", help="forcar uma versao do Firefox (ex.: 163.0.1)")
    p.add_argument("--canal", choices=["normal", "esr"], default="normal")
    p.add_argument("--espera-dias", type=int, default=2)
    p.add_argument("--forcar", action="store_true", help="compila mesmo que o Liz ja use esta versao")
    for nome in ("aplicar", "registrar"):
        p = sp.add_parser(nome)
        p.add_argument("--raiz", default=".")
        for x in ("firefox", "antes", "l10n", "base", "versao"):
            p.add_argument("--" + x, required=True)
    p = sp.add_parser("retirar")
    p.add_argument("--raiz", default=".")
    p.add_argument("--versao", required=True)
    p.add_argument("--volta", required=True, help="versao que volta a ser a atual")
    p = sp.add_parser("avisar")
    p.add_argument("--firefox", default="")
    p.add_argument("--versao", default="")
    p.add_argument("--etapas", required=True)
    p.add_argument("--relatorios", default="")
    p.add_argument("--dono", default="")
    p.add_argument("--publicada", action="store_true")
    a = ap.parse_args()
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    globals()[a.cmd](a)


if __name__ == "__main__":
    main()
