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
const objeto = v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const mesValido = m=>typeof m==="string"&&/^\d{4}-(0[1-9]|1[0-2])$/.test(m);
const anoValido = a=>/^\d{4}$/.test(String(a));
const diaValido = d=>typeof d==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&somaDias(d,0)===d;
function numeroLegado(v){
 if(typeof v==="number")return Number.isFinite(v)?v:null;
 if(typeof v!=="string")return null;
 const t=v.trim();
 if(!/^[+-]?\d+(?:[.,]\d+)?$/.test(t))return null;
 const n=Number(t.replace(",","."));
 return Number.isFinite(n)?n:null;
}
class EstadoIlegivel extends Error {}
function normalizar(obj) {
 if(!objeto(obj))throw new EstadoIlegivel("A cópia não contém um estado legível.");
 const vazio=estadoVazio();
 const s={...vazio,...obj,settings:{...vazio.settings}};
 // Não estimar dinheiro nem datas. Dados sem representação segura ficam
 // no próprio JSON, fora do índice, inclusive após exportar e reimportar.
 const revisao=Array.isArray(obj.revisaoLegado)?[...obj.revisaoLegado]:[];
 const vistos=new Set(revisao.map(canon));
 function separar(campo,original){
  const parte={campo,original};
  const chave=canon(parte);
  if(!vistos.has(chave)){revisao.push(parte);vistos.add(chave)}
 }
 function mapa(valor,campo){
  if(objeto(valor))return valor;
  if(valor!=null)separar(campo,valor);
  return {};
 }
 function lista(k){
  if(Array.isArray(obj[k]))return obj[k];
  if(obj[k]!=null)separar(k,obj[k]);
  return [];
 }
 function medir(v,campo,padrao,aceita=()=>true){
  if(v==null||v==="")return padrao;
  const n=numeroLegado(v);
  if(n!==null&&aceita(n))return n;
  separar(campo,v);return padrao;
 }
 const st=mapa(obj.settings,"settings");
 const cfg=s.settings={...vazio.settings,...st};
 for(const k of ["metaMes","precoBolo","custoBolo","diasPlanejados","folgasPorSemana"]){
  const valido=n=>k==="diasPlanejados"?Number.isInteger(n)&&n>=1&&n<=31:
   k==="folgasPorSemana"?Number.isInteger(n)&&n>=0&&n<=6:k==="precoBolo"?n>0:n>=0;
  cfg[k]=medir(st[k],"settings."+k,vazio.settings[k],valido);
 }
 for(const k of ["produtoNome","bancoBolo"])if(typeof cfg[k]!=="string"){
  separar("settings."+k,cfg[k]);cfg[k]=vazio.settings[k];
 }
 for(const k of ["produtoAtivo","testeExtraFolga"]){
  if([true,1,"true","1"].includes(cfg[k]))cfg[k]=true;
  else if([false,0,"false","0"].includes(cfg[k]))cfg[k]=false;
  else {separar("settings."+k,cfg[k]);cfg[k]=vazio.settings[k]}
 }
 if(!["semana","mes"].includes(cfg.modoPlano)){
  separar("settings.modoPlano",cfg.modoPlano);cfg.modoPlano="mes";
 }
 if(!Array.isArray(cfg.folgasSemana)){separar("settings.folgasSemana",cfg.folgasSemana);cfg.folgasSemana=[]}
 cfg.folgasSemana=[...new Set(cfg.folgasSemana.map(v=>medir(v,"settings.folgasSemana",null,n=>Number.isInteger(n)&&n>=0&&n<=6)).filter(n=>n!==null))];
 function filtrarMapa(entrada,campo,valida,converter){
  const saida={};
  for(const [k,v] of Object.entries(mapa(entrada,campo))){
   if(!valida(k,v)){separar(campo+"."+k,v);continue}
   const valor=converter(v,campo+"."+k);
   if(valor!=null)saida[k]=valor;
  }
  return saida;
 }
 cfg.diasPorMes=filtrarMapa(st.diasPorMes,"settings.diasPorMes",mesValido,(v,k)=>medir(v,k,null,n=>Number.isInteger(n)&&n>=0&&n<=31));
 if(st.fontes!=null)cfg.fontes=filtrarMapa(st.fontes,"settings.fontes",(k,v)=>fonteValida(k)&&typeof v?.nome==="string",v=>v);
 if(st.ativas!=null)cfg.ativas=filtrarMapa(st.ativas,"settings.ativas",(k,v)=>fonteValida(k)&&typeof v==="boolean",v=>v);
 for(const k of ["kmMes","horasMes"])s[k]=filtrarMapa(obj[k],k,mesValido,(v,c)=>medir(v,c,null,n=>n>=0));
 s.dias=filtrarMapa(obj.dias,"dias",(d,v)=>diaValido(d)&&objeto(v),(v,c)=>({...v,km:medir(v.km,c+".km",0),horas:medir(v.horas,c+".horas",0)}));
 function agregado(v,c){
  const total=numeroLegado(v.total);
  if(total===null){separar(c,v);return null}
  return {...v,total,km:medir(v.km,c+".km",0),dias:medir(v.dias,c+".dias",0)};
 }
 s.anos=filtrarMapa(obj.anos,"anos",(k,v)=>anoValido(k)&&objeto(v),agregado);
 for(const k of ["historico","anoExtra","recordesBase"]){
  s[k]=[];
  for(const v of lista(k)){
   if(!objeto(v)){separar(k,v);continue}
   if(k==="recordesBase"){
    const valor=numeroLegado(v.valor),escopo=String(v.escopo??"geral");
    if(valor===null||!fonteValida(v.tipo)||(!anoValido(escopo)&&escopo!=="geral"))separar(k,v);
    else s[k].push({...v,valor,escopo});
   }else if(k==="historico"?!mesValido(v.mes):!anoValido(v.ano))separar(k,v);
   else {
    const item=agregado(v,k);
    if(item){if(k==="anoExtra")item.ano=String(v.ano);s[k].push(item)}
   }
  }
 }
 const idValido=v=>["number","string"].includes(typeof v)&&v!==""&&!/["<>&]/.test(v);
 s.apagados=[...new Set(lista("apagados").filter(idValido).map(String))];
 const apagados=new Set(s.apagados);
 for(const k of listas){
  s[k]=[];
  const ids=new Set();
  for(const raw of lista(k)){
   if(!objeto(raw)||!idValido(raw.id)||ids.has(String(raw.id))){separar(k,raw);continue}
   const v={...raw,id:String(raw.id)};
   if(apagados.has(v.id))continue;
   const datado=["pix","vendasBolo","lancamentos"].includes(k);
   const dinheiro=k==="contas"?"saldo":k==="cartoes"?"fatura":"valor";
   const valor=numeroLegado(v[dinheiro]);
   if(valor===null||(datado&&!diaValido(v.data))||
     (k==="lancamentos"&&(!fonteValida(v.fonte)||v.deFonte&&!fonteValida(v.deFonte)))||
     (k==="pix"&&numeroLegado(v.restante)===null)||
     (k==="vendasBolo"&&numeroLegado(v.qtd)===null)){
     separar(k,raw);continue
   }
   v[dinheiro]=valor;
   if(k==="pix")v.restante=numeroLegado(v.restante);
   if(k==="vendasBolo")v.qtd=numeroLegado(v.qtd);
   if(datado&&typeof v.hora!=="string")v.hora="";
   if(k==="cartoes"||k==="compromissos"){
    v.vencDia=numeroLegado(v.vencDia);
    if(!Number.isInteger(v.vencDia)||v.vencDia<1||v.vencDia>31){separar(k,raw);continue}
    if(v.parcelasTotal!=null)v.parcelasTotal=medir(v.parcelasTotal,k+"."+v.id+".parcelasTotal",null,n=>Number.isInteger(n)&&n>0);
    if(v.inicioCiclo&&!mesValido(v.inicioCiclo)){separar(k,raw);continue}
   }
   ids.add(v.id);s[k].push(v);
  }
 }
 if(revisao.length)s.revisaoLegado=revisao;else delete s.revisaoLegado;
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
        migrando39,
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
// O build 39 gravava as duas chaves sem ID. Vincule-as uma única vez,
// antes de abrir uma nova sessão OAuth. Nunca as reivindique na demonstração.
const MARCA39 = LEGADO + ".migracao39";
function vincularLegado(usuario) {
 if (DEMO || localStorage.getItem(MARCA39) || !(localStorage.getItem(LEGADO)||localStorage.getItem("financas-lugar"))) return;
 const callback = /(?:[?#&])(access_token|code)=/.test(location.hash+location.search);
 localStorage.setItem(MARCA39,JSON.stringify({usuario:callback?null:usuario, concluida:false}));
}
let migrando39=false;
function migrarLegado(remoto) {
 if(DEMO)return;
 const marca=JSON.parse(localStorage.getItem(MARCA39)||"null");
 if(!marca||marca.concluida||marca.usuario&&marca.usuario!==sessao.user.id)return;
 const raw=localStorage.getItem(LEGADO);
 const original=raw?JSON.parse(raw):null;
 const antigo=original?normalizar(original):null;
 // Sessão encerrada ao atualizar: aguardar a primeira leitura autenticada
 // que reconheça IDs da cópia antiga. Não entregar finanças a outra conta.
 if(!marca.usuario){
   if(!remoto||!antigo)return;
   const ids=new Set([...remoto.apagados,...listas.flatMap(k=>remoto[k].map(x=>x.id))]);
   if(!listas.some(k=>antigo[k].some(x=>ids.has(x.id))))return;
   marca.usuario=sessao.user.id;
   localStorage.setItem(MARCA39,JSON.stringify(marca));
 }
 const destino=CHAVE+".lugar";
 const lugar=localStorage.getItem("financas-lugar");
 if(lugar&&!localStorage.getItem(destino))localStorage.setItem(destino,lugar);
 if(antigo) {
   const st=original.settings||{};
   if((st.pluggyId||st.pluggySecret)&&!localStorage.getItem(CHAVE+".pluggy"))
     localStorage.setItem(CHAVE+".pluggy", JSON.stringify({pluggyId:st.pluggyId,pluggySecret:st.pluggySecret}));
   // A cópia por conta pode já conter alterações do build 40 em teste.
   if(localStorage.getItem(CHAVE)){
     S=fundirEstados(antigo,S,estadoVazio(),"nuvem");
   }else{
     S=antigo;
     baseSync=estadoVazio();
     migrando39=true;
   }
   cacheDados=null;
   pendente=true;
   persistir();
   if(!estadoPersistido)return;
 }
 localStorage.setItem(MARCA39,JSON.stringify({...marca,concluida:true}));
 if(remoto)restaurarLugar();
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
  migrando39=!!d.migrando39;
  baseSync = d.base?normalizar(d.base):structuredClone(S);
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
      migrarLegado(remoto);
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
        throw new EstadoIlegivel("A cópia esperada não foi encontrada na nuvem.");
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
      migrando39=false;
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
    if(e instanceof EstadoIlegivel){mostrarAvisoNuvem(e.message+" O envio foi suspenso para proteger a cópia.");return false}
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
  if (pendente || enviando || Object.keys(filaBanco()).length)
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
// Só a ausência explícita da função autoriza o protocolo anterior.
// Em caso de timeout ou acesso negado não podemos presumir que a RPC não gravou.
function rpcAusente(erro){return ["PGRST202","42883"].includes(erro?.code)}
async function dadosDesenvolvedor(){
 if(DEMO)return resumoDemo();
 const args={mes_ref:mesDe(hojeISO())};
 const r=await sb.rpc("dono_resumo_v40",args);
 if(!rpcAusente(r.error))return r;
 return {...await sb.rpc("dono_resumo",args),legado:true};
}
function filaBanco(){return JSON.parse(localStorage.getItem(CHAVE+".banco39")||"{}")}
function anotarBanco(id,l){
 const fila=filaBanco();
 if(l)fila["tx:"+id]=l;else delete fila["tx:"+id];
 localStorage.setItem(CHAVE+".banco39",JSON.stringify(fila));
}
function concluirBanco(l){
 if(!S.apagados.includes(l.id)&&!S.lancamentos.some(x=>x.id===l.id||x.bancoTxId===l.bancoTxId)){
   S.lancamentos.push(l);
   guardar();
 }
 if(estadoPersistido)anotarBanco(l.bancoTxId,null);
}
async function confirmarBanco39(tx,fonte,data){
 const l={id:uid(),data,hora:"",fonte,valor:Math.abs(Number(tx.valor)),nota:String(tx.descricao||"").slice(0,80),estado:"confirmado",bancoTxId:tx.id};
 if(!diaValido(data)||!(l.valor>0))throw Error("Dados bancários inválidos");
 // O vínculo sobrevive a um fechamento depois do UPDATE e antes do guardar.
 if(filaBanco()["tx:"+tx.id])await retomarBanco39();
 if(filaBanco()["tx:"+tx.id])throw Error("Confirmação em andamento");
 anotarBanco(tx.id,l);
 const {data:gravada,error}=await sb.from("transacoes_banco")
 .update({estado:"confirmada",lancamento_id:l.id}).eq("id",tx.id)
 .eq("estado","pendente").select("lancamento_id").maybeSingle();
 if(error)throw error;
 if(gravada?.lancamento_id!==l.id){anotarBanco(tx.id,null);throw Error("Movimentação já processada")}
 concluirBanco(l);
}
async function retomarBanco39(){
 if(!sb||DEMO)return;
 for(const l of Object.values(filaBanco())){
  const {data,error}=await sb.from("transacoes_banco").select("estado,lancamento_id")
   .eq("id",l.bancoTxId).maybeSingle();
  if(error)throw error;
  if(data?.estado==="confirmada"&&data.lancamento_id===l.id)concluirBanco(l);
  else if(data&&!bancoEmCurso.has(l.bancoTxId))anotarBanco(l.bancoTxId,null);
 }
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
      if (rpcAusente(error))await confirmarBanco39(tx,fonte,data);
      else if(error)throw error;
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
