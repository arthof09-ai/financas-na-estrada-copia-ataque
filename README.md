# Finanças na Estrada · Build 40 para avaliação

O repositório de trabalho é `financas-na-estrada-novo`. A versão em uso pelos motoristas continua no endereço oficial. Esta proposta parte do commit `75d602b`, build 39. Leia o [diagnóstico e as propostas](DIAGNOSTICO.md).

## Como avaliar

Fora do endereço oficial, a versão abre em modo de teste. Há três perfis fictícios em **Perfil**. No celular use **Mais → Perfil** ou toque em **Modo de teste**. Cada perfil tem seu próprio armazenamento neste navegador. O perfil Completo simula o dono, o Semanal folga na segunda e usa o extra, e o Só Uber permite testar uma fonte única. O botão de restauração repõe os exemplos do perfil. Não use dados financeiros reais no teste.

1. Em Hoje, toque no + de uma fonte. Adicione centavos ou use os valores rápidos. Depois use Várias fontes para adicionar os totais de dois aplicativos de uma vez.
2. Crie uma fonte em Novo lançamento ou em Perfil. Lance, ajuste, renomeie e oculte. Confira a mesma origem na semana expandida, no resumo, no calendário e nos recordes. Ocultar preserva os lançamentos passados.
3. Abra um dia pelo calendário. Confira o dia no lançamento e use Fechar o dia para km e horas. O contador do mês pode ser informado em Metas ou no mês do calendário.
4. No perfil Completo, confira uma pendência de banco em Lançamentos. Altere a data e a fonte antes de confirmar. A confirmação da demonstração é local.
5. Registre uma venda no Pix às 23h50 e um Pix maior às 00h10 na mesma jornada. Divida o saldo. O valor pendente só conta para o recorde do produto até a confirmação.
6. Alterne os perfis, recarregue a página e confira o retorno ao lugar anterior. Teste a instalação em um navegador com suporte a PWA.

## Conferência de funcionalidades

| Antes | Agora |
|---|---|
| Menu no alto | Barra lateral em telas grandes. No celular, Hoje, Extrato, +, Contas e Mais. Extrato abre Lançamentos. O sino abre os avisos. |
| Sua diária | Hoje mostra ganhos, gastos, sobra, fontes, ações rápidas e histórico editável. As setas mudam a data. Tocar na data abre o mês. Tocar em Hoje volta à jornada atual. |
| Botão de fechar | Fechar o dia no painel e no menu +. Mantém km e horas do dia, sem inventar um valor por km. |
| Novo lançamento | +, atalho por fonte e entrada conjunta. Permanecem somas rápidas, dinheiro, Pix, data, nota, alerta de duplicata, gastos, retirada com ou sem fonte e conta fixa. Toque no lançamento para trocar valor, dia ou fonte e apagar. |
| Produto | Perfil → Produto e custo unitário. Nome, preço, custo, banco e ativação. No +, quantidade, acréscimo, data, hora, dinheiro ou Pix. Quantidade e livre permanecem nos resumos. |
| Pix e banco | Extrato e avisos. Classificação, divisão parcial, janela de duas horas e confirmação manual da venda. A lista bancária permite confirmar, corrigir a fonte e o dia ou ignorar. A ponte usa a data da transação ajustada às 04h. Quando a instituição informa só o repasse, a data da corrida depende da correção manual. |
| Avisos | Hoje, sino e Contas. Já paguei ou Já recebi continua disponível. Contas mantém carteira, saldos, investimentos, cartões, despesas fixas, recebimentos, totais atuais e futuros, parcelas e quitação. |
| Metas | Hoje mostra o progresso do plano atual. Toque para uma explicação e para ver a distribuição pelos dias restantes. Metas mantém dias gerais e do mês, folgas da semana, quantidade de folgas e teste do extra. |
| Semana | Gráfico diário navegável, com tabela em Detalhes da semana. Mostra ganhos por fonte, horas, km e extra. A antiga taxa semanal calculada somando km diários foi substituída pela taxa do mês do painel, conforme a regra de exatidão. Na visão anual consulte o mês para a mesma taxa. |
| Calendário | Anos, meses, grade de dias, lançamentos e dados antigos. Há entrada em dias vazios. Agregados importados aparecem como referência se também houver lançamentos detalhados, sem duplicar totais. Meses fechados permanece em Lançamentos. |
| Resumo e recordes | Resumo em Metas, com origem, horas, médias e ganho por hora. Recordes ganhou seção própria com atalho em Metas, gerais, por ano e ajuste da base. Uber/99 legado continua separado. |
| Perfil | Fontes, produto, dados, exportação e importação do backup ou formato antigo, link de configuração, limpeza do aparelho. Na versão conectada também há Google, sair, chaves locais, estado de sincronização, notificações e reparo de inscrição. |
| Desenvolvedor | Só o dono. Dias, último lançamento, total mensal, composição e total geral dos lançamentos confirmados. O teste exibe um exemplo fictício. |

## Compatibilidade e limites

O JSON por usuário continua em `public.estados`. As fontes personalizadas usam IDs estáveis em `settings.fontes`, com visibilidade em `settings.ativas`. O build preserva campos desconhecidos, recordes, IDs apagados e referências importadas. A unidade de lançamento é a jornada local iniciada às 04h. Ponte e rotinas do servidor usam Recife. A meta semanal usa a proporção de sete dias do mês. No plano semanal, o número de folgas determina os dias planejados. Para o extra, os dias marcados e as compensações contam. No plano mensal, valem os menores ganhos além da cota.

A sessão Google usa a chave do SDK no mesmo domínio. O cache financeiro e a navegação agora incluem o ID da conta. Na primeira abertura, a sessão existente recebe automaticamente os dados de `financasNaEstrada.v1` e a navegação de `financas-lugar`. O aplicativo registra a migração uma vez por aparelho, conserva a origem e reenvia pendências após uma leitura válida. Se a atualização ocorrer sem sessão, a cópia sem identificação espera a correspondência de IDs com a conta na nuvem. Uma conta sem vínculo não recebe esses dados.

A fusão compara a última versão confirmada, as mudanças deste aparelho e a leitura atual. A escrita exige a revisão lida. Um conflito no mesmo campo mantém a cópia pendente e pede revisão. Uma exclusão explícita por ID prevalece. O guardião continua obrigatório. Clientes antigos ainda podem sobrescrever campos de um ID já existente. O cache local continua sujeito à cota do navegador, especialmente ao guardar a base e a edição offline. O histórico do custo do produto usa o custo atual como na versão 39. O banco traz até 200 pendências por consulta.

## Homologação e publicação futura

A demonstração publicada contém uma configuração separada, sem URL, e-mail do dono ou chaves do Supabase oficial. A cópia do repositório só conecta o SDK automaticamente no caminho oficial previsto em `sync.js`. Para homologação integrada, configure em outra cópia o domínio, projeto Supabase, e-mail autorizado, chave pública e VAPID de teste, incluindo o redirecionamento Google. Use um banco isolado. Não replique os vínculos reais de `ponte_itens`.

- Confira os esquemas de estado, ponte e guardião do build 39. Aplique `supabase/build40.sql` depois deles. O arquivo acrescenta a revisão de escrita e as duas funções da nova interface. Mantém RLS e a função do cliente antigo.
- Publique a correção de `avisos-diarios` no ambiente de validação. Verifique inscrições, desativação, permissões e parcelas quitadas. Confira a agenda das 8h de Recife, a ponte e os itens por usuário. Nunca dispare a função de teste em produção.
- Verifique se houve chaves Pluggy antigas dentro de settings. O novo cliente não as reenvia, mas o guardião pode reter valores antigos. Revise e rotacione os segredos existentes de forma controlada.
- Valide contas Google reais de homologação, dois dispositivos, atualização desde o build 39, importação com cópia autorizada, notificações e reconexão em celular. O teste local não comprova esses serviços.
- Somente após aprovação do dono e backup, promover banco e aplicação no endereço atual. Publicar HTML, JS, CSS, assets, ícones, manifesto e worker juntos, com `versao-app.json` por último. Para reverter a interface, usar o pacote anterior com número de build e cache superiores. Não restaurar uma cópia velha do estado por cima de lançamentos novos.

## Execução e testes

Aplicação estática sem etapa de compilação. Sirva a raiz em localhost, por exemplo com `python -m http.server 3000 --bind 127.0.0.1`. Navegadores precisam de HTTPS ou localhost para o service worker. A fonte DM Sans, os ícones Lucide e o SDK Supabase estão em assets, com licenças. Para cada novo build, atualize a lista de recursos do worker, seu cache e os dois identificadores de versão.

- `python tests/app.py` usa Playwright e Chromium. Verifica larguras de 320 a 1.400 px, lançamentos, fonte, lote, banco simulado, Pix, planos, calendário, parcelas, PWA offline, isolamento, fusão e virada do dia.
- `python tests/sync.py` simula a interface Supabase com estado legado, erros de leitura e escrita, concorrência, revisão de conflito e troca de conta.
- `node tests/banco.mjs` usa @electric-sql/pglite em memória. Verifica as políticas de acesso com identidades simuladas, repetição da confirmação, data, guardião e resumo. Não conecta o banco real.

Na mesma máquina do diagnóstico, uma execução final do calendário registrou 3, 9 e 11 ms para 500, 5.000 e 20.000 lançamentos simulados. A medição inclui a montagem síncrona do índice e da interface. A pintura, a transferência de dados e o tempo em aparelhos reais precisam de medição própria.
