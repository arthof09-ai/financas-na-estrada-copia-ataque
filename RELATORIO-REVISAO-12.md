# Build 40 · revisão 12 · cartões só com o essencial (item 18)

**Aprovada na auditoria interna para conferência do coordenador.** Ramo `codex/build40-revisao-12` de `financas-na-estrada-novo`, a partir da `main` com a revisão 11 (`737bd35`). Executado pelo Cláudio. Só o aplicativo muda; o servidor não.

[Saída dos testes](TESTES-REVISAO-12.txt) · [Teste](tests/revisao12.py) · [Captura](docs/revisao12/cartoes.png)

## O que mudou

- **Cara do cartão.** Mostra só o essencial: a instituição, a **fatura do mês** (o rótulo antes era só "Fatura"), o vencimento e a situação (a vencer, vencida, paga a aguardar o próximo ciclo, sem valor a pagar).
- **Detalhes do cartão.** Um botão logo abaixo do cartão abre os detalhes, com cada número explicado:
  - **Fatura do mês:** o valor desta fatura, cobrado no vencimento, sem as parcelas que caem nos meses seguintes;
  - **Vencimento;**
  - **Limite;**
  - **Disponível:** o banco já desconta dele tudo o que está comprometido, isto é, a fatura do mês e as parcelas futuras;
  - **Comprometido:** limite menos disponível. Quando passa da fatura, diz quanto são parcelas e compras dos meses seguintes. No Inter, por exemplo: R$ 1.948,07 comprometido, dos quais R$ 650,07 em meses seguintes;
  - **Pagamento mínimo:** com zero, diz que o banco não pede mínimo nesta fatura;
  - **Atualizado em.**
- **Cartão à mão.** Num cartão cadastrado à mão sem limites, os detalhes explicam onde informá-los.
- **Detalhes abertos continuam abertos** quando a tela se redesenha.
- **Tocar no cartão** continua a abrir a fatura item a item (revisão 11). Lá, os mesmos detalhes aparecem abertos no topo.
- **Nada saiu.** Limite, disponível, mínimo e a data de atualização mudaram de lugar. "Ver gastos", "Editar" e "Marcar como paga" continuam no cartão. O cálculo do comprometido é só de exibição; nenhum valor gravado muda.

## Testes

- `tests/revisao12.py`, em fontes e minificado, com a forma real dos cartões do dono e os números conferidos pela coordenação:
  - Inter: fatura 1.298,00, limite 2.700, disponível 751,93, comprometido 1.948,07 (650,07 em meses seguintes), mínimo zero;
  - Caixa: vencida, comprometido 5.245,02;
  - Itaú: paga a aguardar ciclo, comprometido 9,20, igual à fatura;
  - Digio: sem fatura;
  - um cartão manual sem limites.
- O mesmo teste confere ainda:
  - cara sem limite, disponível, mínimo, comprometido nem data de atualização;
  - detalhes fechados por omissão;
  - estado igual;
  - de 320 a 1.400 px sem rolagem lateral.
- O teste falha na revisão 11, que não tem os detalhes.
- Duas verificações antigas passaram a abrir os detalhes antes de ler os limites, porque é ali que eles estão agora. As afirmações não mudaram.
  - `tests/revisao7.py`: "Disponível".
  - `tests/revisao8.py`: limites com mínimo zero.
- `npm test` terminou com código 0. Versão 40 · revisão 12, cache `40.12`.
- SHA-256 do `app.min.js` entregue e testado por HTTP: `a0a8fdd2013b3713fd1b272518e9555b133e814d5084322408429f2bc95b7de4`.

## Auditoria

Fiz quatro críticas, uma por ângulo, e um julgamento final. Régua de 0 a 1.000, com corte de 700. As notas são minhas avaliações técnicas, não uma revisão independente.

| Crítica | Nota | Evidências e limites |
| --- | ---: | --- |
| Fidelidade ao pedido | 890 | Essencial na cara, resto nos detalhes, "fatura do mês" rotulada e o disponível explicado com os números dele. Limite: o pedido dizia "ao tocar". Tocar no cartão já abre a gestão (revisão 11), por isso os detalhes ficam num botão próprio logo abaixo, e também no topo da gestão do cartão. |
| Clareza e visual | 880 | Hierarquia clara (captura) e explicações curtas. Toque mínimo de 44 px, seta que indica aberto ou fechado, sem rolagem lateral. Limite: sem teste em telefone físico. |
| Preservação | 900 | Toda a informação continua acessível, mesmas ações e estado intacto. Duas verificações antigas foram ajustadas só para abrir os detalhes. |
| Regressão | 900 | Suíte inteira passando em fontes e minificado, incluindo as revisões 6 a 11 e a demonstração. |
| **Juiz** | **893** | **Aprovada para conferência.** |
