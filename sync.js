"use strict";
// A cópia de teste nunca usa a conta nem o projeto oficial.
const DEMO =
  location.origin + location.pathname.replace(/index\.html$/, "") !==
  "https://arthof09-ai.github.io/financas-na-estrada/";
const FASE2 = !DEMO;
const listas = [
  "lancamentos",
  "pix",
  "vendasBolo",
  "contas",
  "cartoes",
  "compromissos",
  "investimentos",
];
const chaveLista = {
  historico: (x) => x.mes,
  anoExtra: (x) => x.ano,
  recordesBase: (x) => x.escopo + "|" + x.tipo,
  ...Object.fromEntries(listas.map((k) => [k, (x) => x.id])),
};
function semSegredos(s) {
  const { pluggyId, pluggySecret, ...settings } = s.settings;
  return { ...s, settings };
}
function chavesLocais() {
  return JSON.parse(localStorage.getItem(CHAVE + ".pluggy") || "{}");
}
function normalizar(obj) {
  const vazio = estadoVazio();
  if (!obj || !Array.isArray(obj.lancamentos) || !obj.settings)
    throw Error("Formato desconhecido");
  const s = {
    ...vazio,
    ...obj,
    settings: { ...vazio.settings, ...obj.settings },
  };
  const numero = (v) =>
    v == null || (typeof v === "number" && Number.isFinite(v));
  const mes = (m) => /^\d{4}-(0[1-9]|1[0-2])$/.test(m);
  const ano = (a) => /^\d{4}$/.test(a);
  const data = (d) =>
    typeof d === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(d) &&
    somaDias(d, 0) === d;
  const medidas = [
    "metaMes",
    "diasPlanejados",
    "precoBolo",
    "custoBolo",
    "folgasPorSemana",
  ];
  if (medidas.some((k) => !numero(s.settings[k])))
    throw Error("Configurações inválidas");
  for (const f of Object.keys(s.settings.fontes || {}))
    if (!fonteValida(f) || typeof s.settings.fontes[f]?.nome !== "string")
      throw Error("Fonte inválida");
  if (
    typeof s.settings.produtoNome !== "string" ||
    !Array.isArray(s.settings.folgasSemana)
  )
    throw Error("Perfil inválido");
  for (const [k, v] of Object.entries(s.settings.diasPorMes || {}))
    if (!mes(k) || !numero(v)) throw Error("Plano inválido");
  for (const [k, v] of Object.entries(s.dias))
    if (!data(k) || !numero(v.km) || !numero(v.horas))
      throw Error("Dia inválido");
  for (const obj of [s.kmMes, s.horasMes])
    for (const [k, v] of Object.entries(obj))
      if (!mes(k) || !numero(v)) throw Error("Contador inválido");
  for (const k of Object.keys(s.anos))
    if (!ano(k) || !numero(s.anos[k].total) || !numero(s.anos[k].dias))
      throw Error("Ano inválido");
  for (const h of s.historico)
    if (!mes(h.mes) || !numero(h.total) || !numero(h.km) || !numero(h.dias))
      throw Error("Histórico inválido");
  for (const a of s.anoExtra)
    if (!ano(a.ano) || !numero(a.total) || !numero(a.km) || !numero(a.dias))
      throw Error("Ano extra inválido");
  for (const b of s.recordesBase)
    if (!numero(b.valor) || (!ano(b.escopo) && b.escopo !== "geral"))
      throw Error("Recorde inválido");
  for (const k of [...Object.keys(chaveLista), "apagados"])
    if (!Array.isArray(s[k])) throw Error(k);
  for (const k of listas)
    for (const v of s[k]) {
      if (
        [
          "valor",
          "qtd",
          "vencDia",
          "fatura",
          "saldo",
          "parcelasTotal",
          "restante",
        ].some((key) => !numero(v[key]))
      )
        throw Error("Valor inválido");
      if (["lancamentos", "vendasBolo", "pix"].includes(k) && !data(v.data))
        throw Error("Data inválida");
      if (v.inicioCiclo && !mes(v.inicioCiclo)) throw Error("Início inválido");
      if (!v.id || /["<>&]/.test(v.id)) throw Error("Identificador inválido");
    }
  for (const l of s.lancamentos) {
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(l.data) ||
      !Number.isFinite(l.valor) ||
      !fonteValida(l.fonte) ||
      (l.deFonte && !fonteValida(l.deFonte))
    )
      throw Error("Lançamento inválido");
  }
  for (const k of ["dias", "kmMes", "horasMes", "anos", "settings"])
    if (!s[k] || typeof s[k] !== "object" || Array.isArray(s[k]))
      throw Error(k);
  return semSegredos(s);
}
function registarApagado(id) {
  if (id && !S.apagados.includes(id)) S.apagados.push(id);
}
// Diferenças por campo contra o último estado confirmado. Ausência não é exclusão.
const canon = (v) =>
  JSON.stringify(v, (_, x) =>
    x && typeof x === "object" && !Array.isArray(x)
      ? Object.fromEntries(
          Object.keys(x)
            .sort()
            .map((k) => [k, x[k]]),
        )
      : x,
  );
const iguais = (a, b) => a === b || canon(a) === canon(b);
function fundirEstados(local, nuvem, base = estadoVazio(), preferencia) {
  const apag = new Set([...local.apagados, ...nuvem.apagados]);
  function unir(l, n, b, caminho) {
    if (l === undefined) return n;
    if (n !== undefined && iguais(l, b)) return n;
    if (n === undefined || iguais(n, b) || iguais(l, n)) return l;
    if ([l, n].every((v) => v && typeof v === "object" && !Array.isArray(v))) {
      const out = { ...n };
      for (const k of Object.keys(l)) {
        if (["__proto__", "prototype", "constructor"].includes(k)) continue;
        const r = unir(l[k], n[k], b?.[k], caminho + "." + k);
        if (r !== undefined) out[k] = r;
      }
      return out;
    }
    if (preferencia) return preferencia === "local" ? l : n;
    throw new Conflito(caminho, l, n);
  }
  const out = { ...nuvem, apagados: [...apag] };
  for (const [k, key] of Object.entries(chaveLista)) {
    const mapa = (s) => new Map(s[k].map((v) => [key(v), v]));
    const m = mapa(nuvem),
      b = mapa(base);
    for (const item of local[k]) {
      const id = key(item);
      if (listas.includes(k) && apag.has(id)) continue;
      const v = unir(item, m.get(id), b.get(id), k + "." + id);
      if (v) m.set(id, v);
    }
    out[k] = [...m.values()].filter(
      (v) => !listas.includes(k) || !apag.has(v.id),
    );
  }
  for (const k of Object.keys(local))
    if (!Object.hasOwn(chaveLista, k) && k !== "apagados") {
      out[k] = unir(local[k], nuvem[k], base[k], k);
    }
  return out;
}
class Conflito extends Error {
  constructor(campo, local, nuvem) {
    super(campo);
    this.local = local;
    this.nuvem = nuvem;
  }
}
let baseSync = estadoVazio(),
  pendente = false,
  revisaoLocal = 0,
  enviando = null,
  conflito = null,
  bancoErro = false;
let estadoPersistido = true,
  limpando = false;
function persistir() {
  try {
    localStorage.setItem(
      CHAVE,
      JSON.stringify({
        estado: S,
        base: pendente ? baseSync : null,
        pendente,
        banco: DEMO ? bancoPendentes : undefined,
      }),
    );
    estadoPersistido = true;
  } catch {
    estadoPersistido = false;
    mostrarAvisoNuvem(
      "Sem espaço no aparelho. Exporte um backup antes de sair.",
    );
  }
}
function guardar() {
  cacheDados = null;
  revisaoLocal++;
  pendente = !DEMO;
  persistir();
  if (!DEMO) {
    clearTimeout(timerUpload);
    timerUpload = setTimeout(() => sincronizarEntrada(), 900);
  }
}
function carregar() {
  const raw = localStorage.getItem(CHAVE);
  if (!raw) {
    if (DEMO) criarDemo();
    return;
  }
  const d = JSON.parse(raw);
  S = normalizar(d.estado);
  pendente = !!d.pendente;
  baseSync = structuredClone(d.base || S);
  if (DEMO) bancoPendentes = d.banco || [];
}
function mostrarAvisoNuvem(
  msg = "Sem conexão. Suas alterações ficam neste aparelho até sincronizar.",
) {
  $("#avisoNuvem span").textContent = msg;
  $("#avisoNuvem").hidden = false;
  $("#btnRetentarNuvem").textContent = conflito ? "Revisar" : "Tentar de novo";
}
function revisarConflito() {
  if (!conflito) return atualizar();
  const c = conflito;
  abrirModal(`<h3>Alterações em dois aparelhos</h3><p>Primeira diferença em ${esc(c.message)}.</p>
 <p>Aqui · ${esc(canon(c.local))}</p><p>Na nuvem · ${esc(canon(c.nuvem))}</p>
 <p>Salve uma cópia antes de escolher qual versão usar nos campos em conflito. Os demais dados serão combinados.</p>
 <button class="btn sec" id="salvarCopia">Exportar backup</button><div class="modal-botoes"><button class="btn" data-resolver="local">Usar este aparelho</button><button class="btn" data-resolver="nuvem">Usar nuvem</button></div>`);
  $("#salvarCopia").onclick = exportarBackup;
  $$("[data-resolver]").forEach(
    (b) =>
      (b.onclick = () => {
        fecharModal();
        sincronizarEntrada(b.dataset.resolver);
      }),
  );
}
function sincronizarEntrada(preferencia) {
  if (!sb || !sessao) return Promise.resolve(false);
  if (enviando) return enviando;
  enviando = sincronizar(preferencia).finally(() => {
    enviando = null;
  });
  return enviando;
}
async function sincronizar(preferencia) {
  const usuario = sessao.user.id;
  try {
    for (let tentativa = 0; tentativa < 4; tentativa++) {
      const { data, error } = await sb
        .from("estados")
        .select("estado,atualizado_em")
        .eq("user_id", usuario)
        .maybeSingle();
      if (error) throw error;
      if (sessao?.user.id !== usuario) return false;
      const remoto = data ? normalizar(data.estado) : estadoVazio();
      // A única origem identificada das antigas chaves é a própria linha sob RLS.
      const st = data?.estado?.settings;
      if (
        st &&
        (st.pluggyId || st.pluggySecret) &&
        !localStorage.getItem(CHAVE + ".pluggy")
      ) {
        localStorage.setItem(
          CHAVE + ".pluggy",
          JSON.stringify({
            pluggyId: st.pluggyId,
            pluggySecret: st.pluggySecret,
          }),
        );
      }
      if (!data && !iguais(baseSync, estadoVazio()))
        throw Error("Estado ausente");
      if (emEdicao()) return false;
      const seq = revisaoLocal;
      const combinado = pendente
        ? fundirEstados(S, remoto, baseSync, preferencia)
        : remoto;
      let confirmado = remoto;
      if (pendente && !iguais(combinado, remoto)) {
        const valores = {
          estado: semSegredos(combinado),
          atualizado_em: new Date().toISOString(),
        };
        const tabela = sb.from("estados");
        const query = data
          ? tabela
              .update(valores)
              .eq("user_id", usuario)
              .eq("atualizado_em", data.atualizado_em)
          : tabela.insert({ ...valores, user_id: usuario });
        const res = await query.select("estado").maybeSingle();
        if (res.error?.code === "23505") continue;
        if (res.error) throw res.error;
        if (!res.data) continue;
        confirmado = normalizar(res.data.estado);
      }
      if (sessao?.user.id !== usuario) return false;
      conflito = null;
      if (seq !== revisaoLocal || emEdicao()) {
        // O formulário ainda referencia objetos de S. Não substituí-los enquanto estiver aberto.
        if (seq !== revisaoLocal) continue;
        return false;
      }
      const mudou = !iguais(confirmado, S);
      S = confirmado;
      cacheDados = null;
      baseSync = structuredClone(S);
      pendente = false;
      ultimaSyncOk = new Date();
      $("#avisoNuvem").hidden = true;
      persistir();
      if (mudou || UI.secao === "perfil") render();
      else if ($("#sideFooter .flex"))
        $("#sideFooter .flex").innerHTML = ic("cloud-check") + "Sincronizado";
      return true;
    }
    throw Error("Revisão mudou");
  } catch (e) {
    conflito = e instanceof Conflito ? e : null;
    mostrarAvisoNuvem(
      conflito
        ? "Há edições diferentes no mesmo campo. Revise antes de enviar."
        : "Nuvem indisponível. Confira a conexão. Alterações locais aguardam sincronização.",
    );
    return false;
  }
}
async function sairDaConta() {
  if (pendente && !(await sincronizarEntrada()))
    return toast("Sincronize as alterações antes de sair.");
  try {
    const { sub } = await estadoPush();
    if (sub) await sub.unsubscribe();
    const { error } = await sb.auth.signOut({ scope: "local" });
    if (error) throw error;
    location.reload();
  } catch {
    toast("Não foi possível sair. Tente novamente.");
  }
}
async function limparAparelho() {
  if (pendente || enviando)
    return toast("Aguarde a sincronização antes de apagar a cópia local.");
  limpando = true;
  localStorage.removeItem(CHAVE);
  localStorage.removeItem(CHAVE + ".lugar");
  localStorage.removeItem(CHAVE + ".pluggy");
  if (DEMO) {
    limpando = false;
    S = estadoVazio();
    bancoPendentes = [];
    guardar();
    UI.dia = hojeISO();
    irPara("hoje");
  } else await sairDaConta();
}
function fontesBanco(tx) {
  const sugestao = fontePadraoTx(tx);
  return [
    ...new Set([...fontesVisiveis(), "uber99", sugestao, "outros", "gasto"]),
  ];
}
function fontePadraoTx(tx) {
  let f = tx.fonte_sugerida;
  if (f === "uber99" && tx.banco === "Digio") return "uber";
  if (
    (catalogo().includes(f) && f !== "bolo") ||
    (f === "bolo" && S.settings.produtoAtivo)
  )
    return f;
  return tx.tipo === "DEBIT" ? "gasto" : "outros";
}
const bancoEmCurso = new Set();
async function confirmarTxBanco(id, btn, auto = false) {
  const tx = bancoPendentes.find((t) => t.id === id);
  if (!tx || bancoEmCurso.has(id)) return;
  const linha = btn?.closest(".linha");
  const fonte = linha?.querySelector("select").value || fontePadraoTx(tx);
  const data = linha?.querySelector("input").value || tx.data;
  if (data > hojeISO()) return toast("Confira a data da corrida.");
  bancoEmCurso.add(id);
  if (btn) btn.disabled = true;
  try {
    if (DEMO) {
      if (!S.lancamentos.some((l) => l.bancoTxId === id))
        S.lancamentos.push({
          id: uid(),
          bancoTxId: id,
          data,
          hora: "",
          fonte,
          estado: "confirmado",
          valor: Math.abs(tx.valor),
          nota: tx.descricao,
        });
    } else {
      if (pendente && !(await sincronizarEntrada()))
        throw Error("Sincronização pendente");
      const { error } = await sb.rpc("confirmar_banco_v40", {
        transacao: id,
        origem: fonte,
        dia: data,
      });
      if (error) throw error;
      await sincronizarEntrada();
    }
    bancoPendentes = bancoPendentes.filter((t) => t.id !== id);
    if (DEMO) guardar();
    if (!auto) {
      render();
      toast("Movimentação confirmada");
    }
  } catch {
    toast("Não foi possível confirmar. Atualize a lista e tente novamente.");
  } finally {
    bancoEmCurso.delete(id);
    if (btn) btn.disabled = false;
  }
}
async function ignorarTxBanco(id, btn) {
  if (bancoEmCurso.has(id)) return;
  bancoEmCurso.add(id);
  btn.disabled = true;
  try {
    if (!DEMO) {
      const { error } = await sb
        .from("transacoes_banco")
        .update({ estado: "ignorada" })
        .eq("id", id)
        .eq("estado", "pendente")
        .select("id")
        .single();
      if (error) throw error;
    }
    bancoPendentes = bancoPendentes.filter((t) => t.id !== id);
    if (DEMO) guardar();
    render();
    toast("Movimentação ignorada");
  } catch {
    toast("Atualize a lista e tente novamente.");
  } finally {
    bancoEmCurso.delete(id);
    btn.disabled = false;
  }
}
