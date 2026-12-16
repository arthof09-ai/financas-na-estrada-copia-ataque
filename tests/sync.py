"""Executa o cliente de produção contra uma simulação local sem tráfego externo."""
from pathlib import Path
from urllib.parse import urlsplit
from shutil import which
from playwright.sync_api import sync_playwright

def route(request):
    path = Path(urlsplit(request.request.url).path[1:] or 'index.html')
    if str(path) == 'assets/supabase.js':
        return request.fulfill(content_type="application/javascript",body="""
        let writes=0, leituraOk=true, gravacaoOk=true, corrida=false;
        const registro={estado:{settings:{metaMes:12000},lancamentos:[{id:"a",data:"2025-08-12",valor:8,fonte:"uber99",estado:"confirmado"}],anos:{"2024":{total:120}}},atualizado_em:"v1"};
        window.supabase={createClient:()=>({
          auth:{getSession:async()=>({data:{session:{user:{id:localStorage.teste||"a",email:"a@example.org"}}}}),onAuthStateChange(){}},
          from(tabela){
            let campos,rev,id;
            return {
              select(){return this},eq(k,v){if(k==="atualizado_em")rev=v;if(k==="user_id")id=v;return this},
              update(v){campos=v;return this},order(){return this},limit(){return {data:[]}},
              maybeSingle(){
               if(id!=="a")return {data:null};
               if(!campos)return leituraOk?{data:structuredClone(registro)}:{error:"offline"};
               writes++;
               if(!gravacaoOk)return {error:"escrita recusada"};
               if(corrida){corrida=false;registro.atualizado_em="v2";registro.estado.lancamentos.push({id:"b",valor:7,data:"2025-08-12",fonte:"f99",estado:"confirmado"})}
               if(rev!==registro.atualizado_em)return {data:null};
               Object.assign(registro,campos);
               return {data:structuredClone(registro)};
              }
            }
          }
        })};
        """)
    if str(path)=="app.min.js":
        body="\n".join(Path(k+".js").read_text() for k in ["app","sync","painel","demo","inicio"])
        body=body[:body.index("const DEMO =")]+"const DEMO = false;\n"+body[body.index("const FASE2"):]
        return request.fulfill(body=body,content_type="application/javascript")
    if path.is_file():
        return request.fulfill(path=path)
    request.abort()

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=which("chromium"))
    page=browser.new_page(service_workers="block")
    page.route('**/*',route)
    errors=[]
    page.on("pageerror",lambda e:errors.append(e.stack))
    page.goto('http://localhost:3000/')
    page.wait_for_function("ultimaSyncOk!==null",timeout=4000)
    ev=page.evaluate
    ev(Path("tests/legado.js").read_text())
    print("OK · normalização de três perfis legados e isolamento de registros inválidos")
    assert ev("writes===0&&S.anos['2024'].total===120&&S.lancamentos.length===1")
    ev("leituraOk=false;S.lancamentos[0].valor=10;guardar();sincronizarEntrada()")
    assert ev("!writes&&pendente")
    ev("leituraOk=true;gravacaoOk=false;sincronizarEntrada()")
    assert ev("writes===1&&pendente&&S.lancamentos[0].valor===10")
    ev("gravacaoOk=true;corrida=true;sincronizarEntrada()")
    assert ev("!pendente&&registro.estado.lancamentos.length===2&&registro.estado.lancamentos.find(l=>l.id==='a').valor===10")
    ev("""()=>{
        S.settings.metaMes=8900;S.settings.diasPlanejados=19;
        S.lancamentos.find(l=>l.id==='a').valor=34;
        S.lancamentos.push({id:'novo',data:'2025-09-08',valor:38,fonte:'uber',estado:'confirmado'});
        guardar();
        Object.assign(registro.estado.settings,{metaMes:9500,diasPlanejados:20});
        registro.estado.lancamentos.find(l=>l.id==='a').valor=41;
        return sincronizarEntrada()
    }""")
    assert ev("conflitos.length===3&&pendente&&registro.estado.settings.metaMes===9500")
    assert ev("registro.estado.lancamentos.some(x=>x.id==='novo')&&S.settings.metaMes===8900")
    ev("carregar();S.lancamentos.push({id:'depois',data:'2025-09-10',valor:12,fonte:'uber',estado:'confirmado'});guardar();sincronizarEntrada()")
    assert ev("conflitos.length===3&&registro.estado.lancamentos.some(x=>x.id==='depois')")
    ev("sincronizarEntrada({...conflitos.find(c=>c.caminho.at(-1)==='metaMes'),usar:'local'})")
    assert ev("registro.estado.settings.metaMes===8900&&conflitos.length===2")
    ev("sincronizarEntrada({...conflitos.find(c=>c.caminho.at(-1)==='diasPlanejados'),usar:'nuvem'})")
    assert ev("S.settings.diasPlanejados===20&&conflitos.length===1")
    ev("revisarConflito()")
    page.click('[data-resolver=local]')
    page.wait_for_function("!pendente",timeout=3000)
    assert ev("registro.estado.lancamentos.find(l=>l.id==='a').valor===34")
    ev("localStorage.teste='b'")
    page.reload()
    page.wait_for_function("ultimaSyncOk!==null",timeout=4000)
    assert ev("!S.lancamentos.length&&!S.settings.metaMes")
    ev("""()=>{
      localStorage.clear();
      localStorage.setItem("financasNaEstrada.v1",JSON.stringify({
        settings:{metaMes:12000},lancamentos:[{id:"offline",data:"2025-08-11",valor:30.15,fonte:"uber99",estado:"confirmado"}]
      }));
      localStorage.setItem("financas-lugar",JSON.stringify({secao:"calendario",dia:"2025-08-11",cal:{nivel:"mes",ano:"2025",mes:"2025-08"}}));
    }""")
    page.reload()
    page.wait_for_function("ultimaSyncOk!==null",timeout=4000)
    assert ev("UI.secao==='calendario'&&UI.dia==='2025-08-11'&&UI.cal.mes==='2025-08'")
    assert ev("registro.estado.lancamentos.length===2&&somaDia('2025-08-11').entrou===30.15")
    ev("localStorage.teste='b'")
    page.reload()
    page.wait_for_function("ultimaSyncOk!==null",timeout=4000)
    assert ev("!S.lancamentos.length&&UI.secao==='hoje'")
    ev(Path("tests/compat.js").read_text())
    print("OK · RPC ausente, erro de permissão e retomada de confirmação")
    print("OK · migração automática de lançamento pendente e lugar, sem compartilhamento")
    ev("""()=>{
        localStorage.clear();
        localStorage.setItem(LEGADO, "{");
    }""")
    page.reload()
    page.wait_for_function("ultimaSyncOk!==null",timeout=4000)
    assert ev("S.lancamentos.length===1 && !writes && localStorage.getItem(LEGADO)==='{' && !$('#avisoLegado').hidden")
    ev("""()=>{
        localStorage.clear();
        localStorage.teste="b";
        localStorage.setItem(LEGADO,JSON.stringify({lancamentos:[registro.estado.lancamentos[0],{id:"fora",data:"2025-08-12",valor:5,fonte:"uber",estado:"confirmado"}]}));
        vincularLegado(null);
    }""")
    page.reload()
    page.wait_for_function("ultimaSyncOk!==null",timeout=4000)
    assert ev("!S.lancamentos.length && !writes && !$('#avisoLegado').hidden")
    ev("localStorage.teste='a'")
    page.reload()
    page.wait_for_function("ultimaSyncOk!==null",timeout=4000)
    assert ev("registro.estado.lancamentos.length===2 && writes===1 && $('#avisoLegado').hidden")
    print("OK · cópia ilegível preservada e migração sem sessão após identificar a conta")
    assert not errors,errors
    print("OK · entrada do build 39, leitura e escrita recusadas, corrida, conflito e segunda conta")
    browser.close()
