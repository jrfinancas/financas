# HANDOFF — relatório do Duet

Mais recente em cima. Repositório público: nada de valores, contas, contratos ou dados financeiros aqui.

## 2026-12-26 (manhã) — Duet: Conciliação v2026.12.26-a: saldo fechado, selo da fatura e bloco dos já conferidos

Pedido do Roberto (fila de 26/dez, bloco 1, itens 1 a 3; spec `claude/conciliacao-conferido-antes-25-dez.md`, seções 3.1, 3.2 e 4). Ajuste de tela: nenhum dos três gatilhos. Sim do Roberto: "Publicar" (26/12, 09h20 SP).

**Feito** (só `conciliacao.html`, só tela; nada gravado de forma diferente)
- Extrato de conta: com o saldo final do extrato preenchido e a diferença abaixo de meio centavo, linha verde no topo das listas: "✓ O saldo fecha com o extrato." e, se sobrou algo, "O que está abaixo é pareamento pendente, não dinheiro faltando."
- Extrato de conta: lançamento sem par que já tem a marca de conciliado sai de "Só no app" e vai para o bloco "Já conferidos antes, sem par nesta leitura", recolhido por padrão, com a explicação dentro. Contagem e soma de "Só no app" passam a ser só dos novos. O "Casar…" de cada linha continua apontando para o mesmo item (índice original).
- Fatura do cartão: selo "conferido antes" vira "marcado na tela de Faturas"; a legenda acima das listas perde a frase que explicava o selo. Na fatura NÃO separo os marcados: lá um sem par pode ser compra que o banco não mandou, e a linha de situação conta com eles.
- Não mexidos: motor de casamento, linha de situação da fatura, registro da conciliação (as sobras registradas continuam contando todos), "Marcar … como conciliados".

**Para o Claude (chat) revisar**
- `desenhar()`: `linA(x,i,semSelo)`, `bloco(..., intro)` com `fechado` para `conferidos`, `saldoFecha`/`linhaSaldo`, `SAres`/`SAconf`. Texto do banco segue por `esc()`.
- Escopo: separar só no extrato de conta (decisão do Duet, motivo acima).

**Testes** (dados fictícios): Node/jsdom 31/31 (saldo fecha, não fecha, vazio, tudo casado, fatura; índice do Casar…; escape). Chrome, aba example.com, página inteira, fonte real, 12 larguras 320–1200, extrato de conta (fechado e aberto) e fatura: rolagem lateral 0, botões dentro da tela, nada cortado, sem erro.

**Aberto**
- Guardar o par, não só a marca (dívida, seção 3.3 da spec).

## 2026-12-25 (noite) — Duet: fatura do cartão na Conciliação lê lançamentos com data fora do ciclo e diz se a fatura fechou (conciliacao.html v2026.12.25-e)

Pedido do Roberto (25/12, noite): no Unique Master, uma linha de estorno do banco não sumia depois de "Lançar" (ele lançou duas vezes); e, ao terminar o Unique Visa, a tela não dizia se a fatura tinha fechado. Ajuste de tela: nenhum dos três gatilhos. Sim do Roberto: "Publicar e apagar" (25/12, 20h19 SP).

**Causa** (leitura só de consulta no painel)
- O banco pôs na fatura de dezembro um estorno datado de outubro. A tela só lia os lançamentos do app do ciclo da fatura (com folga de 5 dias); o lançamento feito por "Lançar", com a data do banco, ficava de fora e a linha continuava em "Só no extrato".
- No modo cartão não havia linha de situação: nada dizia "fechou" ou "não fechou".

**Feito**
- A janela dos lançamentos do app passa a cobrir também a data mais antiga e a mais nova das linhas da fatura (com a mesma folga). "Só no app" continua limitado ao ciclo.
- Linha de situação no topo da nota: "✓ Fatura fechada…" (dizendo quantos lançamentos ainda faltam marcar, ou que todos já estão marcados) ou "Ainda não fecha: …" (linhas só no extrato, lançamentos só no app, diferença sem explicação). Depois de "Marcar … como conciliados", a tela redesenha.
- Dados (com o sim dele): apagado um dos dois lançamentos repetidos do estorno; ficou o primeiro. Cópia do apagado nas notas da tarefa, fora do repositório.

**Testes** (fora do repositório, nas notas da tarefa): aba de example.com no Chrome do Mac, dados fictícios, publicado × publicado + mudança (SHA conferido), 393 e 1200. Publicado reproduz o defeito; novo casa o estorno, mostra "Fatura fechada", muda para "todos marcados" depois de marcar; cenário com sobras mostra o que falta. Sem rolagem lateral, sem erro de script.

**Aberto**
- O Unique Visa está desligado do cartão do banco (algum "trocar"); na próxima abertura a tela pergunta e ele escolhe o cartão certo.

## 2026-12-25 (tarde) — Duet: fatura do cartão na Conciliação aponta o que está no total do banco e não veio na leitura (conciliacao.html v2026.12.25-d)

Pedido do Roberto (25/12): na fatura do Unique Visa sobravam duas compras parceladas que estão na fatura física. Ajuste de tela: nenhum dos três gatilhos. Sim do Roberto: "Pode publicar" (25/12, 15h15 SP).

**Causa** (leitura só de consulta no painel; nada gravado)
- A leitura do banco não traz nenhuma linha dessas duas compras parceladas. Nas três faturas lidas, a diferença entre o total que o banco informa e a soma da leitura é, no centavo, exatamente a parcela de uma delas (fatura mais recente) ou a das duas (as duas anteriores). As duas compras são de antes de dez/2025; a sondagem anual só mostrou compras do Unique Visa de dez/2025 em diante. Hipótese: o banco não manda pela leitura parcela de compra com mais de ~12 meses (a parcela entra no total da fatura).
- Os lançamentos do app estão certos (parcelas anteriores lançadas uma a uma; a 8/10 do app é a 16/18 do banco).

**Feito** (só tela, modo cartão)
- Se UMA combinação de até 4 despesas do "Só no app" explica no centavo a diferença (total do banco − soma lida), essas linhas ganham o selo "no total do banco" e uma linha verde; o "↔ parecido" delas some; nota verde no fechamento. Nenhuma ou mais de uma combinação: nada é dito. Não casa, não grava, não muda o botão de marcar.

**Testes** (fora do repositório, nas notas da tarefa): motor publicado rodado no navegador com os dados reais, sem gravar: aponta a parcela certa em cada uma das três faturas. Tela no Chrome do Mac (aba de example.com, dados fictícios, publicado × publicado + mudança, SHA conferido) em 320, 393, 560 e 1200: sem rolagem lateral, nada cortado, sem erro de script. Casos-limite (sem par, ambíguo, diferença zero ou negativa, crédito) não marcam nada.

**Aberto**
- Confirmar a hipótese dos 12 meses (ou de um final de cartão que não vem) com a fatura física: só ele vê o final ao lado da compra.

## 2026-12-25 (tarde) — Duet: casar à mão uma linha do extrato com vários lançamentos do app (conciliacao.html v2026.12.25-c)

Pedido do Roberto (25/12, conciliando a XP): dois lançamentos do app correspondem a uma só linha do extrato e a tela não deixava casar. Mudança de tela: nenhum dos três gatilhos. Sim do Roberto: "Pode publicar" (25/12, 14h46 SP).

**Causa**
- A mão só existia no sentido "um lançamento do app contra uma ou várias linhas do extrato" (botão "Casar…" em "Só no app"). O inverso só fechava sozinho, pelo motor, com a soma dentro da tolerância e as datas dentro da janela (padrão 5 dias). Fora disso, não havia saída.

**Feito**
- Botão "Casar…" também nas linhas de "Só no extrato — falta lançar". Abre a mesma janela, agora listando os lançamentos do app que sobraram (mesmo sinal primeiro, depois pela data mais perto; até 20), com seleção múltipla, soma e diferença ao vivo antes de confirmar.
- Grava um vínculo só (a linha do extrato) com os lançamentos escolhidos; a rodada seguinte refaz o par inteiro e o "Desfazer" devolve tudo, como nos casamentos à mão já existentes. Nenhuma estrutura nova no banco.
- Correção do valor pelo extrato só quando é um lançamento de uma linha só e do mesmo sinal (mesma regra do sentido antigo); com dois ou mais, casa com a diferença à vista, após confirmação.

**Testes** (fora do repositório, nas notas da tarefa): tela real em Node com DOM mínimo e banco simulado, dados fictícios: 30 conferências (abre, soma, fecha ao centavo, grava um vínculo com os dois, marca os dois, rodada nova mantém o par, Desfazer volta tudo, correção de valor com um só, sentido antigo inalterado, sem erro de script). A versão publicada falha na primeira conferência do botão novo.

**Aberto**
- Sem conferência visual no navegador; no celular o botão novo desce para a segunda linha junto com o valor e o "Lançar".

## 2026-12-25 (tarde) — Duet: fatura do cartão na Conciliação legível no celular (conciliacao.html v2026.12.25-b)

Pedido do Roberto (25/12, no iPhone): no modo cartão, o aviso amarelo aparecia cortado e as compras que ele já tinha marcado pareciam "fechadas com o banco". Ajuste de tela: nenhum dos três gatilhos. Sim do Roberto: "Publicar" (25/12, 12h41 SP).

**Causa** (conferida com leitura só de consulta no painel e o motor publicado rodado no navegador, nada gravado)
- O casamento funciona (na fatura mais recente do único cartão ligado, quase tudo casa). O selo "já conciliado" é a marca que o Roberto dá na tela de Faturas; lido ao lado da lista "Casaram", parecia baixa no banco.
- No celular, com dois selos (conciliado + parcela), a descrição ficava com largura zero, o botão "Casar…" saía da tela e o aviso amarelo "↔ parecido" (o motivo da sobra) era cortado em uma linha com reticências. Não veio do ajuste dos botões de 44px.

**Feito** (só tela; nada de lógica)
- Linha de aviso embaixo do lançamento quebra a linha em vez de cortar (vale também para o quadro das últimas conciliações); no celular, sem o recuo de 51px.
- Até 560px, nas listas: a descrição ocupa a primeira linha; selos, valor e botão descem.
- Selo "já conciliado" passa a "conferido antes". No modo cartão, nota acima das listas: nada é gravado até "Marcar … como conciliados", e "conferido antes" não quer dizer que bateu com o banco.

**Testes** (fora do repositório, nas notas da tarefa): Chrome do Mac, aba de example.com, página inteira em iframe, fonte real, dados fictícios, publicado × publicado + mudança (SHA conferido), 12 larguras de 320 a 1200. Antes: descrição com 0px até 440, todos os avisos cortados, botões fora da tela até 430. Depois: nada cortado, rolagem lateral 0, botões na tela. Em 800 e 1200 só muda o cabeçalho em 1px (letra da versão). Sem erro de script.

**Aberto**
- "Casar…", "Lançar" e "Desfazer" das listas seguem com 30px de altura no celular.
- Sobras reais da fatura (compra que não vem neste cartão do banco; parcela lançada com número ou total diferente do banco) continuam para casar à mão.

## 2026-12-25 (tarde) — Duet: demais alvos de toque de Lançamentos com 44px no celular (lancamentos.html v2026.12.25-b)

Pedido do Roberto (25/12, "Aumentar todos"), depois de ver que os botões fora da primeira lista continuavam pequenos. Ajuste de tela: nenhum dos três gatilhos. Sim do Roberto: "Publicar" (25/12, 12h09 SP).

**Feito**
- Só CSS, até 560px: links do menu do topo, "Moeda estrangeira", × de remover linha (Dividido, Holerite, divisão da recorrente), "+ Adicionar linha"/"+ Entrada"/"+ Desconto", Marcar OK e Não deduzir (IR), linhas do resumo do IR, Exportar CSV, Filtros, Limpar filtros, Carregar mais, editar e apagar do Histórico, botões das recorrentes (Lançar, Pular, Desligar, Editar, ✕), "Valor estimado", "Holerite de rescisão", IOF do câmbio, buscar cotação, aplicar câmbio, inserir referência do mês, × das janelas, botões de tipo: todos com pelo menos 44px. Coluna do × no Holerite passa de 32 para 44px (campo do valor 120→110).
- Nada de lógica mudou.

**Testes** (fora do repositório, nas notas da tarefa): Chrome do Mac, aba de example.com, página inteira em iframe, fonte real, dados fictícios (Histórico, recorrentes e pendentes do IR preenchidos), publicado × publicado + mudança (SHA conferido), 320, 360, 393, 430, 560, 561, 800 e 1200. Até 560 nenhum alvo abaixo de 44 nas 7 abas e na janela de edição (a caixinha de Moeda estrangeira fica dentro da faixa de 44px, que é toda clicável). Rolagem lateral igual a antes em todas as abas. Em 561, 800 e 1200, posição e tamanho de todos os elementos idênticos ao publicado (controle com só o número de versão trocado). Sem erro de script.

**Aberto** (já existiam, não mexidos)
- Holerite rola para o lado no celular (19px em 393): campo da data do pagamento na grade de 2 colunas.
- Histórico com os filtros abertos rola para o lado abaixo de 390 (66px em 320); Recorrentes 1px em 320.

## 2026-12-25 (tarde) — Duet: sondagem dos finais de cartão (open-finance-2-funcao.ts v2026.12.25-a)

Fila de 25/dez, item 1 (caminho decidido na revisão de 25/dez, seção 9). Sim do Roberto: "Publicar" (25/12, 11h54 SP). Só sondagem: nada gravado.

**Feito**
- Modo de sondagem `faturas` ganhou `estatFinais()`: por cartão do banco, os finais rotulados F1, F2... pelo volume (o número nunca sai), contagem por tipo de operação, meses em que cada final aparece, e por fatura fechada a razão compras ÷ total, débitos ÷ total e líquido ÷ total, mais quantos créditos "PAGAMENTO" têm o total da fatura anterior. `finaisDoCadastro()` lê `contas.cartao_finais` (só leitura) para dizer a qual cartão do app cada final pertence, pelo nome da conta. Sai numa linha própria do log: `SONDA FINAIS`.
- `sonda()` recebe o acesso ao banco de `trata()` só para essa leitura. A leitura diária não mudou (diff: cabeçalho, versão e a assinatura de `sonda`).
- Publicada no painel (SHA do texto conferido antes e depois), "Verify JWT" segue desligado. Rodada uma vez pelo workflow (entrada `faturas`, execução 19). Resultado sem valores nos documentos do Projeto do Claude.

**Testes** (fora do repositório, nas notas da tarefa): dados fictícios para `estatFinais` e `finaisDoCadastro` (rótulos, cadastro lido e não lido, crédito igual à fatura anterior, moeda estrangeira, nenhum final no log); chamada completa de `trata` com sondagem falsa; suítes anteriores da função (44, 21, 24 e faturas) passam iguais.

**Para o Claude (chat) revisar**
- `estatFinais()` e `finaisDoCadastro()`; o resultado da sondagem está no Projeto.

## 2026-12-25 — Duet: lançamento com data futura entra no Fluxo de Caixa (fluxo.html v2026.12.25-a)

Fila de 25/dez (rotina das 8h30), item 2. Spec: `claude/lancamento-futuro-no-fluxo-23-dez.md`. Camada 2 (lógica do número usado para decidir aplicação); nenhum dos três gatilhos (não toca IR, ano declarado nem segurança). Sim do Roberto: "Publicar" (25/12, 11h53 SP). Montado sobre o main 8035935 (botões de 44px), que não tocou em `fluxo.html`.

**Feito**
- Quarta fonte da projeção: `eventosLancados()` lê os lançamentos já gravados de amanhã (`date=gt.TODAY`) até o fim do período, e só os das contas do total (`window._opContas`), com o mesmo corte de data-base e o mesmo sinal do saldo de partida (`income` soma; `expense` e `transfer` subtraem). A janela começa onde o saldo para (`date=lte.TODAY`): nada conta duas vezes.
- Transferência com as duas pernas gravadas vira UM evento `transfer` (par pelas convenções de `pernaDaTransferencia()`: id + 99999 ou mesmo `group_id` com uma só perna do outro tipo; exige mesma data e valor). O `efeitoEv` existente decide o efeito: entre duas contas do total, zero e "não muda o saldo"; para a corretora, saída; da corretora, entrada. Perna sozinha conta pelo próprio sinal.
- Cartão e investimento ficam de fora (o cartão já vai pela fatura). Pagamento de fatura agendado entra como saída da conta que paga; a fatura daquele ciclo já saía da projeção por estar paga.
- Na lista, selo **LANÇADO** (fato, sem ≈); rodapé conta "já lançados". `CLABEL` ganhou `transferencia`. Comentário da recorrente única atualizado (a premissa "já está no saldo" só valia até hoje).
- Regra do saldo de hoje intocada. `TODAY` continua o do aparelho (revisão de 25/dez, 7.2: fora desta tarefa).

**Testes** (fora do repositório, nas notas da tarefa): o script real da tela rodado em Node com DOM mínimo e banco fictício, publicado × novo. Os 7 casos da spec e 9 extras (borda do período, 90 dias, data-base futura, mensal lançada adiantada, parcela paga adiantada, pagamento de fatura agendado, texto escapado, sem erro de script): novo 32/32; publicado falha exatamente nos casos de lançamento futuro. Sem lançamento futuro nas contas do total, gráfico, piso, lista, contador e saldos saem idênticos ao publicado em 30, 60 e 90 dias (24/24).

**Para o Claude (chat) revisar**
- `eventosLancados()` e o bloco novo em `loadFluxo()` (`fluxo.html`). Nada mais mudou na lógica.

**Aberto**
- Conferência na tela com o PIN não feita (tarefa aberta pela rotina, sem o Chrome dele).

## 2026-12-25 — Duet: botões com 44px no celular em Lançamentos e Conciliação (lancamentos.html e conciliacao.html v2026.12.25-a)

Fila de 25/dez (rotina das 8h30, item 3): alvos de toque abaixo de 44px. Ajuste de tela: nenhum dos três gatilhos. Sim do Roberto: "Publicar" (25/12, 11h53 SP).

**Feito**
- `lancamentos.html` v2026.12.25-a: até 560px, `.rbtn` (status do comprovante), `.bclear` (Limpar, Cancelar) e `.aibtn` (Ler com IA) ganham `min-height:44px`. Antes: 34, 42 e 42,5px em 393. Também até 560px, o cabeçalho recebe a mesma linha de quebra do menu de Contas, Investimentos, Financiamentos, Faturas e Fluxo (`header`/`nav` com `flex-wrap`), porque o número de versão novo deixava a página 1px mais larga que a tela em 393; com a linha, a rolagem do menu some também abaixo de 390 (73→0 em 320, 33→0 em 360).
- `conciliacao.html` v2026.12.25-a: até 560px, `.bclear` com `min-height:44px` ("Usar esta" do primeiro pareamento: 42→44; Cancelar das janelas).
- Nada de lógica mudou nas duas telas.

**Testes** (fora do repositório, nas notas da tarefa): Chrome do Mac, aba de example.com, página inteira em iframe, fonte real, dados fictícios, publicado × publicado + mudança (SHA conferido), 13 larguras de 320 a 1200. Lançamentos: abas Normal, Dividido, Câmbio, Holerite, Recorrentes e Histórico; menor botão 44 em todas até 560; rolagem lateral 0 de 320 a 560 em todas as abas, menos Holerite (ver Aberto). Conciliação: início, pareamento e fatura; zero rolagem; "Usar esta" com 44 de 320 a 560. Em 561, 800 e 1200, posição e tamanho de todos os elementos idênticos antes × depois nas duas telas (controle com só o número de versão trocado). Sem erro de script.

**Aberto**
- Lançamentos › Holerite rola para o lado no celular (19px em 393, 92 em 320), já antes desta mudança: a grade de duas colunas do cartão do holerite não encolhe o campo de data. Não mexido aqui.

## 2026-12-24 (tarde) — Duet: vírgula nos finais do cartão no iPhone (contas.html v2026.12.24-a)

Pedido do Roberto (24/12): em Contas > Editar, o iPhone não deixava digitar vírgula em "Finais do cartão". Ajuste de tela: nenhum dos três gatilhos. Sim do Roberto: "Pode publicar" (24/12, 13h20 SP).

**Feito**
- Causa: `#cFinais` tinha `inputmode="numeric"`, que no iOS abre o teclado só de dígitos (sem vírgula nem espaço).
- `#cFinais` passa a `inputmode="decimal"` (teclado numérico com a tecla de separador: vírgula em pt-BR, ponto em inglês) e ganha `class="no-mask"`; sem ela a máscara de valor do `focusout` transformaria "1234,5678" em valor monetário. Placeholder "Ex: 1234, 5678"; autocorrect e spellcheck desligados.
- `normFinais()` aceita também ponto como separador. O que se grava não muda: dígitos de 4 em 4, separados por vírgula, sem repetição. E-mails e Lançamentos leem o cadastro por vírgula, sem mudança. Nenhum cadastro existente foi alterado.

**Testes** (fora do repositório, nas notas da tarefa): no Chrome, publicado × publicado + mudança (SHA dos dois conferido), dados fictícios, 320, 393 e 1200px. Novo grava certo com vírgula, ponto, espaço, ponto e vírgula e vírgula sobrando no fim; recusa 5 dígitos e final já usado em outro cartão; o campo não é mascarado ao sair; o Limite continua mascarado; cartão com um final grava igual; zero rolagem com a janela aberta; sem erro de script. Antigo: única diferença de regra é recusar ponto.

**Aberto**
- Conferir no iPhone dele que o teclado mostra a vírgula (o Chrome do Mac não simula o teclado do iOS).

## 2026-12-24 (manhã) — Duet: Conciliação não rola mais para o lado no celular (modo cartão)

Fila de 24/dez, item 2; reparo da revisão de 24/dez, seção 3.1. Ajuste de tela: nenhum dos três gatilhos (IR, ano declarado, segurança). Sim do Roberto: "Pode publicar" (24/12, 9h03 SP).

**Feito**
- `conciliacao.html` v2026.12.24-a: o seletor de fatura (`#ofFat`) ganha `max-width:100%` e o `div` que o envolve, `min-width:0`. O seletor do primeiro pareamento (`#ofSel`) ganha `max-width:100%` (rolava 51px em 320 e 11px em 360). Nada mais mudou.
- O botão "Usar esta" (41px) não foi mexido: segue na fila (alvos de 44px).

**Testes** (fora do repositório, nas notas da tarefa): página inteira carregada no Chrome com a fonte real, publicado × publicado + reparo (SHA dos dois conferido), dados fictícios, 12 larguras de 320 a 1200, três estados (início, pareamento, fatura). Antes: a fatura rolava 121px em 320, 48 em 393, 1 em 440. Depois: zero rolagem em todas as larguras e estados; seletor de fatura com 250px em 320, 323 em 393, 370 em 440 e 407 de 560 para cima, altura igual em todas. Em 560, 800 e 1200, posição e tamanho de todos os elementos do cabeçalho, do bloco do banco e do resultado idênticos antes × depois. Sem erro de script.

**Aberto**
- Nada novo.

## 2026-12-24 (manhã) — Duet: menu com quebra de linha em Faturas e Fluxo (faturas.html e fluxo.html v2026.12.24-a)

Fila de 24/dez, item 3; revisão do Claude (chat) de 24/dez, seção 5. Camada 3, nenhum dos três gatilhos (só layout). Sim do Roberto: "Publicar" (24/12, 9h02 SP).

**Feito**
- `faturas.html` e `fluxo.html` ganharam a mesma linha de `contas`, `investimentos` e `financiamentos` (19/dez): `@media(max-width:560px){header{flex-wrap:wrap;...}nav{flex-wrap:wrap;gap:2px;min-width:0}nav a{padding:6px 8px}}`. Mais nada além do número de versão.
- Conferido no Chrome do Mac (página inteira, dados fictícios, fonte real carregada), antigo × novo: rolagem lateral de Faturas 139→0 em 320px, 66→0 em 393px, 19→0 em 440px; Fluxo 125→0, 52→0, 5→0. Zero na versão nova de 320 a 560px. Acima de 560px (561, 1200, 1440) o cabeçalho fica igual ao de antes. Nenhum erro de script.
- Montado sobre o main e8ba68e; nenhum outro arquivo tocado (Conciliação de fora).

**Aberto**
- Nada desta tarefa. Com isto, todas as telas com o menu padrão quebram a linha abaixo de 560px; Lançamentos e Dashboard seguem sem a regra (rolam 27 e 24px em 360px, fora do aparelho do Roberto).

## 2026-12-23 (manhã) — Duet: Open Finance FASE B PUBLICADA (faturas de cartão na Conciliação)

Gatilho 3 (segurança do Supabase). Revisão do Claude do chat de 23/12 (`claude/revisao-23-dez.md`, seção 4): ramo `fase-b-faturas` aprovado, com dois reparos. Sim do Roberto: "Pode publicar" (23/12, 8h57 SP). Ordem seguida: SQL, função, leitura real, tela.

**Os dois reparos pedidos na revisão**
- `open-finance-3-faturas.sql` v2026.12.23-a: PARTE 1 entre `begin`/`commit` (a tabela nova nunca existe, nem por um instante, com os privilégios padrão).
- `conciliacao.html` v2026.12.23-a: passa a carregar `reserva.js`; `ofHoje()` (que decide quais faturas já fecharam) e o `hoje()` sem uso usam `JRReserva.hojeSP()`. Era a última cópia do "hoje" com dia UTC.
- Montado sobre o main atual (fca1672): o main não tinha tocado nos três arquivos do ramo desde a base dele.

**Publicado**
1. SQL Editor: PARTE 1 (rodou sem o aviso do REVOKE, por causa da transação). Conferido pelo catálogo: `of_staging` e `of_faturas` com rls true, anon 0, PUBLIC 0, authenticated só SELECT, 1 política; 6 colunas novas; nenhum privilégio de coluna para anon ou PUBLIC. De fora, por XHR com a chave anon: 401 em `of_faturas` e em `of_staging`. Antes, rodado num Postgres 16 local com os mesmos papéis: mesmo resultado, e idempotente.
2. Função `sync-openfinance` v2026.12.22-e (a do ramo, SHA-256 conferido antes e depois do deploy; o que estava no ar era a do main, v2026.12.22-c). Verify JWT segue desligado.
3. Leitura disparada à mão (workflow openfinance #16): ok, v2026.12.22-e, 4 cartões, 37 faturas, 152 transações de cartão. Faturas lidas dos dois Unique e do Elite Visa; o SX Master não trouxe fatura.
4. `conciliacao.html` v2026.12.23-a no main (este commit), com `open-finance-2-funcao.ts` e `open-finance-3-faturas.sql`.

**Testes** (fora do repositório, nas notas da tarefa): cartao 12, tela-cartao 18, tela 20, multi-tela 8, motor idêntico ao main. O caso de `tela.test` que dependia da data (leitura de 18/12 envelhecendo) passou a usar a data do dia.

**Aberto**
- Na primeira vez em cada Unique, a Conciliação pergunta qual cartão do banco é ele (pelo nome); nenhum cartão está ligado ainda.
- Diferença entre o total da fatura do banco e a soma das linhas é informativa (revisão 23/12, seção 4.5): olhar esse número nas primeiras faturas conciliadas; se a leitura estiver incompleta, o efeito é lançamento do app aparecendo como "só no app".
- Ramo `fase-b-faturas` pode ser apagado (conteúdo no main).
- Menu sem quebra de linha em `faturas.html` e `fluxo.html` (revisão 23/12, seção 5): não feito aqui.

## 2026-12-22 (noite, 2) — Duet: achados da revisão de 22/dez (seções 2, 3, 6, 7, 8, 9 e o 44px da chave)

Tarefa pedida pelo Roberto (Tarefas). Nenhum dado mudou; só código. Nenhum dos três gatilhos (IR, ano declarado, segurança do Supabase).

**Feito**
- `lancamentos.html` v2026.12.22-a — **bloco da extensão apagado** (seção 6): as 18 linhas do fim (barra fixa "Claude is active in this tab group" e moldura laranja) e também o `<style id="claude-agent-animation-styles">` que vinha junto no `<head>`. Nenhum `claude-*` sobra no arquivo.
- **Aviso de débito em três mensagens** (seção 2): não é múltiplo × é múltiplo e está sem conta de débito × é múltiplo e a conta de débito do cadastro não existe mais. E, quando o cadastro de contas não carregou, a tela diz "Não consegui ler o cadastro de contas…" em vez de silêncio.
- **Um "hoje" só, o de São Paulo** (seção 3): `JRReserva.hojeSP()` em `reserva.js` v2026.12.22-a. Usado por `lancamentos` (`TODAY`, data da Wise, próxima data de recorrente), `investimentos` v2026.12.22-a (`TODAY`, que grava `data_preco` e `posicoes_hist.data`, e `hojeSP`), `contas` v2026.12.22-a (`HOJE_ISO`), `faturas` v2026.12.22-a (data padrão do pagamento) e `emails` v2026.12.22-a (data padrão e `last_used`). `faturas` e `emails` passaram a carregar `reserva.js` (só funções puras). `conciliacao.html` não foi tocado (seção 3 diz inócuo; e está no ramo da fase B).
- `emails.html` — **o mapa com os quatro dígitos dos cartões saiu** (seção 8). O final lido no e-mail é procurado no cadastro (Contas › Editar › Finais do cartão), como em Lançamentos; cartão vivo ganha do encerrado. Mensagens: final fora do cadastro, e cadastro que não carregou. O select de conta da sugestão sai do cadastro (contas vivas, na ordem de Contas); a lista fixa ficou só como recuo se o cadastro não carregar. Débito no e-mail continua **aberto**: quem lê o e-mail é o Worker, fora do repositório, e ele não devolve crédito/débito.
- `emails.html` — **queda do Gmail só com `invalid_grant` ou 401** (seção 7). Qualquer outra resposta da renovação (502 com página de erro, 500) conta como "sem resposta": a tela pede para tentar de novo e não exige reautorizar no Google.
- `contas.html` — `CONTAS_CARTAO` saiu; `isCartao` é `c.tipo==='cartao'` (seção 9). A chave "Tem função débito" tem 44px de altura (153x44 em 393px; era 153x37).

**Testes** (fora do repositório): comprovante 10 cenas, e-mails 13 (finais do cadastro + sete respostas da renovação), dia de SP 3 (02:30 UTC de 23/12 = 22/12 em SP). Páginas carregadas inteiras no Chrome, com dados fictícios, a partir do publicado + estes trechos (SHA conferido): sem erro de script em Lançamentos (393 e 1200), E-mails, Investimentos, Contas (320 e 393) e Faturas; nenhum elemento fixo com `z-index` no topo em Lançamentos; Lançamentos não rola para o lado em 393.

**Para o Claude (chat) revisar** — camada 2, pequeno: as três mensagens de débito (`contaDoComprovante`), `acctFromEmail`/`cartaoPorFinalEmail` e a condição `morreu` em `getValidToken` (`emails.html`).

**Aberto**
- Os quatro dígitos continuam nas versões antigas de `emails.html` e `lancamentos.html` no histórico do git (público). Reescrever o histórico é decisão do Roberto; não feito.
- E-mails: crédito/débito depende do Worker (fora do repositório).
- Contas, janela Editar no Chrome do Mac em 393px: o campo de data de Encerramento passa 4px da caixa (igual antes desta publicação; na medição da revisão, com outro navegador, deu 0).
- Alvos de 44px de Lançamentos (status do comprovante, Limpar, Ler com IA) e a rolagem lateral abaixo de 390px: sem mudança.
- Gmail: o bloco de 21/dez deixava a reconexão como passo do Roberto. Feito por ele em 21/12, depois de o aplicativo do Google passar a "Em produção".

## 2026-12-22 (noite) — Duet: Open Finance FASE B montada no ramo `fase-b-faturas` — PARA REVISÃO (gatilho 3), nada publicado

Decisão do Roberto (22/12, 18h17 SP): **cada cartão do Unique tem a sua fatura** ("Uma para cada cartão"). Então a conferência do total (seção 5) é **só informativa**, como a seção 5-bis prevê para esse caso. A sondagem conjunta (v2026.12.22-d, razão mês a mês e totais iguais entre cartões) ficou pronta e não foi publicada: a resposta dele tornou desnecessária.

**No ramo `fase-b-faturas` (commit e6379eb), nada no ar:**
- `open-finance-3-faturas.sql` (NÃO executado): 6.1 com as cinco colunas da especificação **mais `operacao`** (operationType: é o que separa PAGAMENTO_FATURA de ESTORNO, achado de 22/12); 6.2 `of_faturas` nascendo fechada na mesma execução (RLS, `jr_authenticated`, `revoke all` de anon/PUBLIC/authenticated, `select` para authenticated, escrita `service_role`). PARTE 2 confere pelo catálogo (aclexplode) e pelos privilégios de coluna.
- `open-finance-2-funcao.ts` v2026.12.22-e: lê as contas CREDIT (transações e faturas, `/bills` com página 2+ se houver). `linhaStaging(t, item, cartao)`: no cartão grava fatura, parcela/total (só se 1 ≤ nº ≤ total > 1), data da compra (corte do texto, como `date`), 4 últimos dígitos do cartão, operação, e o valor em reais quando vem `amountInAccountCurrency`; conta bancária sai igual à de antes (sem as chaves novas). `linhaFatura`: total, mínimo, soma de encargos e de pagamentos. **Regra 5 só para conta bancária**; erro de leitura no cartão derruba a conexão (é erro, não vazio). PENDING fora, como antes. `of_leituras.transacoes` passa a somar banco + cartão; `motivo` diz quantos cartões, transações e faturas.
- `conciliacao.html` v2026.12.22-a: o cartão entra na lista de contas; "Carregar do banco" pareia cartão do app só com cartão do banco; escolhe **a fatura** (só as fechadas, a partir da data de partida). Banco: as linhas daquele `billId`, menos PAGAMENTO_FATURA (contado na nota) e menos o crédito `PAGAMENTO` com valor igual a um pagamento da fatura (listado na nota, regra da 5-ter); linha com o final do cartão. App: à vista no ciclo (fechamento anterior +1 até este fechamento, pelas datas do banco, com a folga de dias do motor) e todas as parcelas do cartão desde a partida; sobra do app fora do ciclo não aparece (é de outra fatura).
  - `montaCandidatos(txs, compraDe)`: só no modo cartão, parcela (`installments > 1`) é candidato próprio com a chave (compra = data da parcela 1 do `group_id`; sem ela, recuo pela parcela). Sem `compraDe`, idêntico ao de antes.
  - `casar`: PASSE P antes do PASSE 1 — compra, nº, total e valor (tolerância de centavos). **Desvio da 3.1 para revisar:** depois da data da compra exata, uma segunda volta aceita até 3 dias de diferença na data da compra (o app pode ter o dia do e-mail), com nota "compra Nd"; o nº da parcela continua exato. Parcela (dos dois lados) fica fora dos passes 1 a 4.
  - Fechamento: "Total da fatura no banco · Soma das linhas lidas · Diferença (informativa)", sem bloquear. Registrar fica desligado na fatura (não há saldo a registrar; a marca de conciliado vem do botão de casados).
  - Lançamento com "(n/m)" só no texto: aviso na linha do "só no app" (5-ter).
  - Ciclo pelas datas de fechamento do banco, não pelo `dia_fechamento` da conta (desvio da seção 4 para revisar: o banco diz em que fatura a compra caiu; o `dia_fechamento` fica para a tela de Faturas).
- Testes (fora do repositório, em `/mnt/project-files/financas-jr/open-finance/faseB-teste/`): faseb 21, funcao 44, multi 24 (corrigido o teste que só passava no dia em que foi escrito), sonda 22, faturas, cartao 12 (critérios 1 e 2, à vista, estorno, folga de 3 dias, 8 dias não casa), tela-cartao 18 (pareamento, faturas fechadas, pagamento fora, ambíguo fora, sobras do ciclo, regra 7, Registrar desligado), motor main × ramo idêntico, multi-tela 8. `tela.test` falha no caso "sem aviso em 14/11/2027" também no main: teste dependente da data, não regressão.

**Para o Claude (chat) revisar** — o ramo inteiro, com os dois desvios acima (folga de 3 dias na data da compra; ciclo pelas datas do banco) e a coluna `operacao` a mais.

**Aberto — ordem para publicar, depois da revisão e do sim do Roberto**
1. SQL Editor: PARTE 1, conferir PARTE 2 e o 401 da chave anon em `of_faturas` por XHR.
2. Publicar a função v2026.12.22-e e disparar a leitura; conferir `of_faturas` e as linhas de cartão em `of_staging` com uma chamada real antes de publicar a tela.
3. Fundir `conciliacao.html` no main.

## 2026-12-22 (tarde) — Duet: lançamentos de 2026 sem categoria marcados como transferência (sim do Roberto, 9h29)

Camada 1 (dado em lote, 15 lançamentos, abaixo do limite de ~20). Nenhum código mudou.

**Feito**
- Levantados todos os lançamentos de 2026 com categoria vazia: 15 (9 despesas de mai e dez/2026, 6 receitas de jun a out/2026). Os mesmos 7 + 2 + 6 que ficaram fora do lote de 20/dez.
- Os 15 passaram para `transferencia` (só a categoria; valor, conta, data e tipo iguais). Palavras dele: "Pode marcar como transferência. Não devem ser consideradas receitas ou despesas."
- 13 deles têm a outra perna (mesmo valor, outra conta dele, tipo oposto, até 6 dias) já em `transferencia`: Carteira e Santander CC. Sem par: uma entrada vinda da Daycoval (conta já encerrada no app) e um resgate de LCA da Daycoval (o resgate da LCA BNDES de 15/dez já estava em `transferencia`).
- Desfazer e a lista de ids: notas da tarefa no canal (fora do repositório). Hoje: zero lançamentos de 2026 sem categoria.

**Efeito (conferido no banco pelo mesmo filtro do Dashboard)**
- Despesas e receitas de 2026 no Dashboard caem; maio e dezembro mudam, jun a nov não. Reserva em meses não muda (usa jun a nov).
- Painel de IR: as 6 receitas já estavam em "Entradas que não são rendimento"; continuam lá, agora como transferência. Rendimentos declaráveis não mudam.

**Para o Claude (chat) revisar**
- O ganho do resgate da LCA da Daycoval (isento) fica só no texto do lançamento; não aparece em nenhum quadro. Entra no quadro de Rendimentos Isentos que está na fila.

## 2026-12-22 (manhã, 2) — Duet: segunda sondagem das faturas PUBLICADA e rodada (sim do Roberto, 7h46)

**Publicado:** `sync-openfinance` v2026.12.22-c no ar (painel, SHA conferido; Verify JWT continua desligado). Só o modo de sondagem mudou desde a v2026.12.18-f; a leitura diária é a mesma. Commits a09eefa, 560c1b9, f1e5e71. Testes: funcao 44 ok, sonda 22 ok, faturas 13 ok.

**Resultado (só contagens; relatório completo para o Claude do chat em `sondagem-faturas-22-dez.md`, pasta do Open Finance do canal):**
- Pagamento × estorno: resolvido. Crédito no cartão vem com `operationType` PAGAMENTO_FATURA (o pagamento da fatura), ESTORNO, ou PAGAMENTO (ambíguo, poucos). Crédito com `amount` negativo; débito positivo.
- **O total da fatura não fecha com a soma das transações dela**: 22 de 24 faturas fechadas fora por mais de 5%, por `billId` e também por janela de datas entre fechamentos. O total quase sempre é maior.

**Para o Claude (chat) revisar**
- A seção 5 da especificação da fase B (conferência que recusa quando a soma não bate) recusaria quase todas as faturas. Não implementei. Decidir: seguir com o total só informativo, ou outra sondagem para achar a regra do total.

**Aberto**
- Fase B parada nessa decisão. Tabela de faturas (6.2) continua gatilho 3.

## 2026-12-22 — Duet: Open Finance, fase B começou — segunda sondagem (faturas) pronta, NÃO publicada

**Portão:** cumprido. Leituras agendadas de 19, 20 e 21/12 verdes nas três conexões (workflow `openfinance.yml` com sucesso nos três dias; o agendamento das 11h30 UTC tem rodado com horas de atraso, entre 16h e 20h UTC).

**Feito**
- `open-finance-2-funcao.ts` v2026.12.22-a no repositório (commit a09eefa): modo de sondagem `faturas`, só contagens (`estatFaturas`): quantas faturas fechadas batem com o total do banco por fórmula (compras − créditos; + encargos; só compras; − encargos; + encargos − pagamentos), se a diferença é um encargo, o pagamento ou o total da fatura anterior; e como vêm as transações CREDIT do cartão (paymentType, operationType, feeType, valor igual a um pagamento da fatura, palavras de pagamento/estorno na descrição — só contadas). Workflow aceita `sonda=faturas`. Testes: funcao 44 ok, sonda 22 ok, faturas 12 ok (sem valor, id ou descrição no log).
- **A função no ar continua v2026.12.18-f.** A publicação pelo painel foi barrada pela proteção automática da sessão (rodada sem o Roberto presente). O repositório está à frente do que roda: quem publicar a partir do repositório leva a sondagem nova junto; a leitura diária não muda. `sonda=faturas` no ar hoje responde 400.

**Para o Claude (chat) revisar — a especificação da fase B contra o código e o banco reais**
1. `montaCandidatos` (Conciliação) agrupa por `group_id`, e o Lançamentos grava o MESMO `group_id` em todas as parcelas de uma compra: sem mudança, as N parcelas virariam UM candidato com a soma. No cartão, parcela (`installments > 1`) tem de ser candidato próprio. Vou tratar na implementação; registro porque a seção 3.1 supõe um para um.
2. Pagamento × estorno: a seção 3.3 manda deixar o pagamento de fora "por paymentType/CREDIT", mas estorno também é CREDIT e no app é receita no cartão. A sondagem 18/12 não mostrou como separar. É o que a sondagem `faturas` mede.
3. A conferência da seção 5 (soma das compras = total da fatura) supõe uma fórmula. Total de fatura costuma carregar saldo anterior, encargos e pagamento parcial; se não fechar na maioria, a tela recusaria quase tudo. Também medido pela sondagem `faturas`.
4. Lado do app (conferido no banco, 22/12): três cartões no app — os dois Unique do Santander e o Porto. O Porto não vem pela Pluggy (não conectado). Parcelas desde a data de partida: todas com número e total de parcelas preenchidos; só 5 lançamentos com "n/m" no texto sem os campos de parcela.

**Aberto**
- Publicar a v2026.12.22-a (sim do Roberto) e disparar `sonda=faturas`; com o resultado, implementar a fase B. A tabela de faturas (6.2) segue sendo gatilho 3.
- `multi.test.mjs` (fora do repositório) falha no caso "renovação da XP 1 abre âncora nova" também com a versão antiga: dependência de data no teste, não regressão.

## 2026-12-21 (noite) — Duet: pedidos da revisão de 21/dez sobre a reserva (contas.html v2026.12.21-b)

Revisão do Claude (chat): `claude/revisao-21-dez.md`, seções 1.1, 1.2 e 8. Camada 2, nenhum dos três gatilhos. **Para o Claude (chat) revisar.**

**Feito**
- Seção 8: `contas.html` passa a tirar o saldo de cada conta de `JRReserva.saldoConta` (a regra da reserva); a linha de detalhe ("partida em … + movimento") continua igual. `HOJE_ISO` passa a ser o dia de São Paulo (`toLocaleDateString('en-CA',{timeZone:'America/Sao_Paulo'})`, com o dia UTC só se o navegador não souber o fuso), o mesmo `hojeSP` dos Investimentos.
- Seção 1.1: o Roberto confirmou que o CDB DI do Santander resgata a qualquer dia. Liquidez desse ativo agora `diaria` (ele marcou pelo ✎ como "a preço de mercado"; acertei para `diaria`, que é o que ele disse; a soma da reserva é a mesma, muda só a linha em que aparece). O ativo já tem vencimento preenchido.
- Seção 1.2: dos 29 lançamentos do lote de 20/dez, **4** têm memo `Aplicação - ` (2 de ago, 1 de set, 1 de out/2026). São esses que passaram a contar no "Aplicado no ano" depois da troca de categoria; os outros 25 não mexem na meta. Os 29 estão todos com `transferencia` (conferido hoje).

**Conferência (fora do repo)**
- 5000 sorteios: `saldoConta` dá exatamente o mesmo saldo que a conta escrita à mão que saiu (inclusive com partida, sem partida e campos vazios). `reserva.test.cjs` 23/23.

**Aberto (fila da revisão, não desta publicação)**
- Lançamentos: alvos abaixo de 44px (status do comprovante, Limpar, Ler com IA) e rolagem lateral abaixo de 390px.

## 2026-12-21 (tarde) — Duet: Investimentos no Mac mostra as sete colunas e usa a tela (investimentos.html v2026.12.21-a)

Spec do Claude (chat): `claude/investimentos-no-mac-20-dez.md`. Camada 3 (layout), nenhum dos três gatilhos. **Para o Claude (chat) revisar** — os cortes não são os da spec (abaixo o porquê).

**Feito**
- (b) da spec: teto do conteúdo desta tela de 1000px para 1400px (`.main`, só em `investimentos.html`; as outras telas não mudaram).
- (a) da spec, com outros números: sete colunas a partir de **1040px** de janela (antes 1180px, e presas em 1000px); de 900 a 1040, seis (sem "3 meses"); de 560 a 900, quatro; abaixo de 560, o bloco empilhado sem nenhuma mudança.
- (c) da spec: bloco do celular intocado.

**Por que não 720/680, como a spec pedia**
- Medido na página inteira (cabeçalho, `.main`, card, linha real), com os nomes **reais** da carteira lidos do banco (só os nomes e tipos, sem valores; ficaram fora do repositório) e valores fictícios de sete dígitos. Com as sete colunas forçadas: em 720px a coluna do nome fica com ~120px e **todos** os nomes cortam; em 800px, a maioria; em 1000px, ainda corta o nome mais longo. Todos inteiros só a partir de 1040px. Com seis colunas, só o nome mais longo corta entre 900 e 960 (já era assim hoje). A conta da spec (373px para o nome em 720px) não bate com as larguras fixas das seis colunas numéricas + espaçamentos + preenchimento do card (~600px somados).
- Descrições: com o teto novo, nenhuma corta a partir de 1180px (antes duas cortavam em qualquer tela grande, presas em 1000px).

**Conferência (fora do repo, dados fictícios + nomes reais só no navegador)**
- Arquivo publicado + trecho, SHA-256 conferido antes e depois; página inteira em iframes de largura fixa.
- 320, 393, 402, 430, 440, 500 e 560px: posição e tamanho de **cada** elemento da página idênticos ao publicado (com o número de versão neutralizado). Nada rola para o lado em nenhuma largura de 320 a 1680.
- 1100, 1180, 1280, 1440, 1512, 1680: sete colunas; conteúdo 1100/1180/1280/1400/1400/1400px (antes 1000); nenhum número de coluna cortado.

## 2026-12-21 (manhã, 2) — Duet: compra no débito lida no comprovante vai para a conta corrente (lancamentos.html v2026.12.21-a, contas.html v2026.12.21-a, leitura do comprovante v25)

Spec do Claude (chat): `claude/debito-no-comprovante-e-gmail-20-dez.md`, item 1. Camada 2, nenhum dos três gatilhos (não toca IR nem ano declarado; no banco, só colunas novas em tabela existente, conferido depois que `anon` segue sem privilégio). **Para o Claude (chat) revisar.**

**Feito**
- Leitura do comprovante (Edge Function `analyze-receipt`, v24 → v25, pelo painel): o pedido de leitura de comprovante passou a pedir também `card_mode` (`credito`, `debito` ou nulo), com a instrução de nunca deduzir o modo pelo cartão, pela bandeira ou pelo final. Só essa frase e o campo no exemplo de resposta mudaram; os pedidos de e-mail, holerite, divisão e câmbio ficaram iguais.
- Banco: `contas` ganhou `cartao_finais` (texto; quatro dígitos, vários separados por vírgula; *check* no formato), `cartao_multiplo` (boolean, padrão falso) e `conta_debito` (texto, referência a `contas.id`, `on delete set null`). `revoke all ... from anon` repetido na mesma execução; conferido depois: `anon` sem privilégio de tabela nem de coluna em `contas`, RLS ligada. Preenchidos os três cartões conforme a spec (os dois Unique múltiplos, débito na conta corrente do Santander; o Porto só crédito).
- Contas (`contas.html`): na janela de cartão, campos "Finais do cartão", "Cartão múltiplo — Tem função débito" e "Compra no débito sai de" (lista das contas correntes vivas; a encerrada só aparece se já for a escolhida). Salvar recusa final fora do formato, múltiplo sem conta de débito e final que já está em outro cartão. A lista mostra "· múltiplo" no cartão marcado.
- Lançamentos (`lancamentos.html`): o mapa de finais escrito no código (`CARDMAP`) saiu; o final é procurado no cadastro (`contasCache`, que agora traz as três colunas). Decisão em `contaDoComprovante`: crédito ou modo não dito → o cartão; débito + múltiplo → a conta de débito do cadastro, com uma linha dizendo isso; débito + não múltiplo → o cartão, com aviso amarelo; final que não está em nenhum cartão → conta em branco, com aviso; sem final → em branco, como antes. Modo diferente de crédito/débito (inclusive o exemplo copiado pela leitura) conta como não dito.

**Levantamento dos lançamentos antigos (só leitura, nada alterado)**
- Nenhuma compra no débito encontrada lançada no cartão. A leitura do banco (desde set/26) tem as compras no débito da conta corrente, e todas já estão na conta corrente do app; nenhuma tem par no cartão. As compras dos cartões de mai a nov/26 estão todas conciliadas com a fatura, menos três, que ficam para o Roberto olhar (lista nas notas da tarefa, fora do repositório). Uma delas parece duplicata de um PIX, sem relação com débito.

**Testes (fora do repo)**
- `comprovante.test.cjs`: 16 conferências da decisão (os cinco casos da spec, acento, final com asteriscos, segundo final, cartão encerrado com o mesmo final, conta de débito apagada, cadastro que não carregou).
- Tela no Chrome, arquivo publicado + trechos (SHA-256 conferido antes e depois), dados fictícios: Contas em 320, 393, 440 e 1200 (editar, salvar, desligar múltiplo, final inválido e repetido bloqueados, nova conta limpa, sem rolagem lateral); Lançamentos em 393 com nove leituras simuladas, todas na conta esperada e com a mensagem certa.

**Aberto**
- `emails.html` ainda tem o mapa de finais próprio (não mexi: outra tarefa publicou a tela hoje). A captura por e-mail continua lançando no cartão pelo final, sem olhar crédito/débito. Quem mexer na tela: trocar pelo cadastro, como em Lançamentos.
- A primeira leitura real de um comprovante de débito vai confirmar se a leitura devolve o modo; se vier nulo, o lançamento fica no cartão como antes.

**Cuidado**
- O histórico do git ainda guarda os finais dos cartões (estavam no código desde jul/26) e `emails.html` ainda os tem.
- `lancamentos.html` tem no fim, desde `bfe4b88` (04/jul), um bloco de HTML que não é do app (borda e botões de uma extensão do navegador, salvos junto com a página). Não mexi.
- Na janela de Contas em 393px, o campo de data "Encerramento" passa 3px da caixa (já era assim; a página não rola para o lado).

## 2026-12-21 (manhã) — Duet: Gmail não mente mais "conectado"; páginas de privacidade e termos (emails.html v2026.12.21-a, privacidade.html e termos.html novos)

Spec do Claude (chat): `claude/debito-no-comprovante-e-gmail-20-dez.md`, item 2, e a fila de 21/dez em `claude/divisao-de-trabalho.md` (páginas de privacidade e termos). Camada 2, nenhum dos três gatilhos (só autenticação com o Gmail; nada no Supabase). **Para o Claude (chat) revisar.**

**Feito**
- `getValidToken` não devolve mais o acesso vencido. Renovação recusada → devolve `null`, grava a falha em `localStorage` (`jr_gmail_falha_v1`: tipo, hora, resposta do serviço, cortada em 300 caracteres) e avisa no console. Sem resposta do serviço (rede) → devolve `null` mas **não** marca queda, porque não dá para saber se a autorização morreu.
- Tela: quadro novo "Desconectado" com o motivo ("a autorização do Gmail expirou…", ou "o Gmail recusou o acesso guardado…") e a hora; botão "Conectar o Gmail de novo" no próprio quadro, que funciona sem desconectar antes (a volta do Google limpa a falha). Desconectar também limpa a falha.
- Ao abrir a tela: se o acesso de uma hora já venceu, tenta renovar na hora, e a tela só diz "Conectado" se a renovação passar (antes bastava haver algo guardado).
- Segunda mentira corrigida: quando a leitura dos e-mails devolvia erro, a tela dizia "Nenhum email não lido". Agora erro de acesso (401 do Gmail) vira "Desconectado"; outro erro aparece escrito (escapado, regra 7).
- Formato do serviço intermediário (Worker) sondado com token falso: renovação inválida → HTTP 200 `{"error":"invalid_grant"}`; leitura com acesso inválido → HTTP 500 `{"error":"Gmail 401: …"}`. É nisso que a tela se baseia.
- `privacidade.html` e `termos.html`: páginas públicas, **sem `auth.js` e sem PIN de propósito** (o Google pede o endereço aberto). Sem nenhum dado pessoal, conta ou valor. A política diz o que o app faz de fato: escopo `gmail.modify` (lê e marca o e-mail como tratado; não envia, não apaga, não lê contatos), envio do texto e do PDF à leitura por IA, autorização guardada só no navegador, cláusula de Uso Limitado do Google, como revogar.
- Testes: 20 conferências em node com a tela simulada (renovação recusada, renovação ok sem regressão, sem resposta, 401 na leitura, outro erro, reconectar sem desconectar, abrir a tela com autorização morta, desconectar).

**Aberto**
- Passo do Roberto no Google (causa de fundo: app em modo de teste, autorização expira em 7 dias): preencher a página de Branding com página inicial, link de privacidade e de termos, publicar o app e reconectar o Gmail no app. Passo a passo entregue na tarefa.
- Conferência com a conta real depende do aparelho onde o Gmail está conectado (não está no Chrome do Mac).

**Cuidado**
- A falha fica guardada por aparelho. Se o Gmail estiver conectado em dois aparelhos, cada um descobre a queda sozinho.
- Durante até uma hora depois de a autorização morrer, o acesso já emitido ainda vale e a tela segue "Conectado"; é verdade nesse intervalo.

## 2026-12-20 (noite, 2) — Duet: Contas edita em janela (contas.html v2026.12.20-c)

Pedido do Roberto (20/12, 17h58: "Mudar para janela"), depois de testar no iPhone. Camada 3, nenhum dos três gatilhos.

**Feito**
- O formulário de Nova conta / Editar saiu do topo da página e virou janela (`#contaModal`, mesma classe `mfundo` de Investimentos e Financiamentos: o fundo rola, a caixa fica no topo quando não cabe, a página de trás trava). Na lista, botão "➕ Nova conta". Editar abre a janela preenchida (antes rolava a tela até o topo). Salvar fecha a janela; "Limpar" virou "Cancelar" (fecha e limpa) e há × de 44x44.
- Defeito antigo corrigido junto: `clearForm` não limpava Encerramento, data de partida nem "Isenta de IOF"; com a janela, "Nova conta" depois de um Editar herdaria esses três da conta editada. Agora voltam ao padrão (vazio, 2026-05-01, desmarcado).
- Conferência no Chrome, quadros de 320x560, 393x660, 402x700, 430x740, 440x760 e 1200x900, dados fictícios, arquivo testado = publicado (SHA-256): janela fechada ao abrir a tela; Editar traz os campos (inclusive Encerramento, IOF e os de cartão); Salvar e Cancelar alcançáveis rolando; página de trás travada; Cancelar e × fecham; Nova conta depois de Editar vem limpa; sem rolagem lateral.

## 2026-12-20 (noite) — Duet: janelas que não rolavam no iPhone (investimentos.html v2026.12.20-d, financiamentos.html v2026.12.20-b)

Pedido do Roberto (20/12, 17h52), testando no iPhone: a janela do ✎ em Investimentos e a do Pagar em Financiamentos não deixavam rolar até o fim; a página de trás rolava no lugar. Camada 3, nenhum dos três gatilhos.

**Causa**
- As janelas são um fundo fixo com a caixa centrada (`align-items:center`). Quando a caixa passa da altura da tela, centrar empurra o topo para fora (medido em 393x660: ✎ com o topo em −147px, Pagar em −63px) e nada rola, porque o fundo não tinha rolagem e a caixa não tinha altura máxima. As outras janelas tinham `max-height:90vh` com rolagem interna, que no iPhone fica maior que a área visível.

**Feito**
- As seis janelas das duas telas (resgate, movimentos, cupom, ✎ valor de mercado; pagar, eventos) ganharam a classe `mfundo`: o fundo escuro rola (`overflow-y:auto`, `overscroll-behavior:contain`), a caixa usa `margin:auto 0` em vez de centrar pelo flex (centrada quando cabe, começa no topo quando não cabe) e perdeu o `max-height:90vh`, para haver uma rolagem só. Com uma janela aberta, a página de trás não rola (`html:has(...)`/`body:has(...)` com `overflow:hidden`). Folga embaixo para a barra do iPhone (`safe-area-inset-bottom`).
- Conferência no Chrome, quadros do tamanho da área visível do iPhone (393x660, 402x700, 430x740, 440x760) e 1200x900, arquivo testado = publicado (SHA-256): antes, ✎ e Pagar com o topo fora da tela e o botão Registrar/Salvar inalcançável; agora topo a 20px, botão alcançável rolando, página de trás travada. Em 1200x900, posição das janelas idêntica à anterior.

**Aberto**
- Contas edita no formulário do topo da página (não em janela). O Roberto comentou que prefere o estilo de janela; perguntado se quer a edição de Contas numa janela.

## 2026-12-20 (noite) — Duet: reserva em meses corrigida (reserva.js v2026.12.20-b, investimentos.html v2026.12.20-c)

Pedido do Roberto (20/dez, na tarefa): a reserva dava 23 meses e ele desconfiou da previdência e das transferências. Conferido no banco: as duas suspeitas estavam certas. **Para o Claude (chat) revisar.**

**Feito**
- Previdência fora da reserva. A conta `previdencia-pgbl` é do tipo `investimento`, sem data de partida, com o saldo no `saldo_inicial`, e entrava inteira em "Poupança e saldo nas contas de investimento" — era quase toda a reserva. Agora conta com `previd`, `pgbl` ou `vgbl` no id ou no nome sai da soma e aparece numa nota "fora da conta". Motivo (Susep): resgate só depois da carência do plano (total: 60 dias a 60 meses; parcial: até 6 meses) e, no PGBL, IR sobre o valor total resgatado. Reconhecer pelo nome é frágil: se aparecer outra previdência, o melhor é um tipo de conta próprio.
- Gasto = média dos últimos **6** meses fechados (decisão do Roberto na conversa com o Claude do chat, 20/dez, registrada na spec depois da primeira publicação, que usava 3 meses e a média do ano). A média do ano saiu da tela.
- Aviso na tela quando há despesa **sem categoria** no período: ela entra no gasto, e o aviso pede para classificar.

**Achado, fora da fila até agora: despesas sem categoria que são transferência**
- Jun–nov/2026: 29 despesas com categoria vazia somam a maior parte do "gasto" que não é gasto. 11 são aplicações e movimentos entre contas (fornecedor "Transferência" ou memo "Aplicação - …"/"Registro de aplicação na conciliação"), nas contas santander-cc, daycoval e xp-19612880-8226. As outras 18 saem da santander-cc com fornecedor "Transferência" e podem ser pagamento a pessoas ou movimento entre contas — só o Roberto sabe.
- Efeito: o Dashboard filtra `category !== 'transferencia'`, então categoria vazia passa e infla a "Média Mensal" de despesas do Dashboard do mesmo jeito. A reserva agora avisa; o Dashboard não.
- Origem provável: aplicações registradas por caminhos antigos (conciliação antes do módulo, aplicação com a categoria em branco). Vale procurar onde ainda nasce lançamento de despesa sem categoria.
- Correção de dado (camada 1): pedida ao Roberto na tarefa; nada alterado ainda.

**Lote de dado (camada 1), registrado antes de executar — 20/12 ~18h SP**
- Com a palavra do Roberto ("todas essas transações são transferência entre contas, não podem ser consideradas como gasto"): as 29 despesas de jun–nov/2026 com categoria vazia passam para `transferencia`. Só a categoria muda; valor, conta, data e tipo ficam. Todas eram não dedutíveis e sem subcategoria, de 2026: nenhum gatilho de IR nem de ano declarado.
- Desfazer: voltar a categoria a vazia nos mesmos 29 ids — a lista está nas notas da tarefa, fora do repositório.
- Fora do lote, sem a palavra dele: 7 despesas sem categoria em mai/2026, 2 em dez/2026 e 6 receitas sem categoria em 2026.

**Testes (fora do repo):** `reserva.test.cjs` 23 conferências (6 meses, janela que atravessa o ano, sem categoria contada, previdência fora); `contas-equiv.test.cjs` 300 sorteios; tela no Chrome com o arquivo publicado + patch (SHA conferido) em 320, 393 e 1200px, sem rolar para o lado.

## 2026-12-20 (tarde, 3) — Duet: duas conferências da revisão de 19/dez (selo do vale e rendimento da poupança)

Nada publicado no app. Uma linha nova no banco (tabela `categorias`). Itens 5 e 7 da `claude/revisao-19-dez.md`.

**Feito**
- Selo de IR do vale (item 5), só leitura: `categorias` tem `despesas-trabalho / nao_reembolsaveis` com `dedutivel = false` (a linha-mãe e `reembolsaveis` também). `dedutivelDespesa` decide a despesa só pela linha categoria|subcategoria, então o painel de IR de 2026 não muda com a troca de 18/12. Os lançamentos de 2026 nas duas subcategorias de Despesas do Trabalho estão todos com `is_deductible = false`. Selos de despesa ligados hoje: saúde (dentista, exames_laboratorio, fisioterapeuta, hospital, medicos, plano_saude, psicologo), impostos/inss_folha, educacao/mensalidade.
- Rendimento da poupança (item 7, decisão do Roberto em 20/12): o crédito mensal da Poupança Santander entra como receita em **Outras Entradas › Rendimento de Poupança**, normalmente pela Conciliação quando o crédito aparecer na leitura do banco. Criada a subcategoria `outras-entradas / rendimento_de_poupanca`, rótulo "Rendimento de Poupança", `tipo income`, `dedutivel = false`, ativa, ordem 20 — os mesmos campos que a tela de Categorias grava. Sem rendimento automático no app.

**Para o Claude (chat) revisar** (vizinho do gatilho 1, sem selo)
- `rendimentoDeclaravel('outras-entradas','rendimento_de_poupanca')` = falso (mãe e filha sem selo): não entra no quadro de rendimentos do painel de IR, como acontecia quando a poupança era ativo em Investimentos. `marcaDed` da Conciliação dá falso. Rendimento de poupança é isento; o painel não separa tributável de isento, por isso a subcategoria fica sem selo.

**Cuidado**
- Achado lateral, ano já declarado (gatilho 2), não mexido: em 2022, 2023 e 2024 alguns lançamentos de `despesas-trabalho / reembolsaveis` têm a marca gravada antiga `is_deductible = true`. O painel e o CSV do IR recalculam pela tabela e não os deduzem; o efeito é só a etiqueta "IR" na lista do histórico desses anos.

## 2026-12-20 (tarde) — Duet: meses de reserva e regra dos 10% (reserva.js v2026.12.20-a novo; lancamentos.html v2026.12.20-a; investimentos.html e contas.html v2026.12.20-b)

Especificação: `claude/regra-dos-10-e-meses-de-reserva.md` (19/dez). Camada 2. Nenhum dos três gatilhos: não toca IR, ano declarado nem segurança. **Para o Claude (chat) revisar.**

**Colisão de publicação, 20/12 ~19h46 UTC (corrigida)**
- Duas sessões publicaram pelo site com 18 segundos de diferença. O commit `7983472` (este bloco) partiu de `b7a4614` e sobrescreveu, sem conflito nem aviso, o que `0f9c755` (botões de 44px) tinha posto em `investimentos.html` e `contas.html`. O HANDOFF foi reconciliado pela outra sessão (`1bace2f`, `1d85bc9`). A publicação seguinte a este bloco repõe as mudanças de `0f9c755` nas duas telas, junto com as minhas, e sobe a versão delas para v2026.12.20-b. `financiamentos.html` não foi tocado por mim.
- Lição: clonar de novo imediatamente antes do upload e conferir que o HEAD é o de partida; se mudou, refazer em cima.

**Escolhas do Roberto (20/dez, na tarefa, "Seguir as propostas")**
1. 13º entra na regra dos 10%.
2. Adiantamento conta uma vez só, no holerite do fechamento, sobre o líquido do mês inteiro.
3. **Achado fora da spec, aceito por ele:** o holerite grava IR e INSS retidos como despesa (`ir_folha`, `inss_folha`, `ir_13`, `inss_13`, categoria `impostos`, `is_payslip`). Pelo critério do Dashboard eles entravam no gasto mensal e encolhiam os meses de reserva. Ficam fora do gasto da reserva. Plano de saúde, VT, VA/VR e previdência continuam dentro (a etapa "essencial", 2.3, é que decide).
4. Período: as duas médias, últimos 3 meses FECHADOS (principal) e meses fechados do ano corrente (em janeiro, o ano anterior inteiro). O mês corrente nunca entra.
5. Liquidez pré-marcada pelo tipo, ele corrige no ✎.

**Banco (SQL Editor, 20/dez)**
- `ativos.liquidez text` com check (`diaria`, `diaria_marcacao`, `vencimento` ou nulo). Coluna nova em tabela existente: conferido depois que `anon` segue sem privilégio de tabela nem de coluna em `ativos`, RLS ligada.
- Lote: 27 ativos abertos marcados pelo tipo — tesouro e ação = `diaria_marcacao` (9); cdb, lca_lci, cra_cri, debenture = `vencimento` (18). Não havia poupança nem fundo abertos. Desfazer: `update ativos set liquidez = null where ativo = true` (antes eram todos nulos; a coluna não existia).

**Feito**
- `reserva.js` (novo, única cópia das regras): saldo das contas (tirado de `contas.html`, que agora o usa), gasto mensal, liquidez por tipo, reserva, meses, líquido do mês do holerite, meta do ano. Funções puras.
- Investimentos: cartões "Reserva em meses" e "Meta de aplicação do ano" abaixo dos totais. Liquidez no cadastro (pré-escolhida pelo tipo; "outro" fica em branco) e no ✎; etiqueta na linha do ativo, amarela "liquidez?" quando falta.
  - Reserva = liquidez diária + diária a mercado (com ressalva na tela) + papel `vencimento` já vencido + saldo das contas poupança e investimento + (correntes e carteira − margem do Fluxo, piso zero) − dívida dos cartões até hoje. `internacional` fora até a moeda estrangeira existir. Ativo sem liquidez fica fora, listado com aviso.
  - Meta = 10% do líquido dos holerites do ano (data de pagamento), fora rescisão; aplicado = aplicações do ano lançadas pelo módulo (memo `Aplicação - `), como a spec pede.
  - `?aplicar=valor&conta=id` abre o formulário de aplicação com valor e conta; nada é gravado.
- Lançamentos › Holerite: caixa "Holerite de rescisão" (vai para o memo como `Holerite Rescisão Mmm/AA`; é a marca que tira da meta). Abaixo do Líquido, o líquido do mês inteiro (Líquido da tela + linhas de adiantamento) e os 10%. O botão "Registrar aplicação" só aparece depois de registrar o holerite e leva aos Investimentos com o valor. Rescisão: nenhuma sugestão. Trocar o rótulo de uma linha agora recalcula os totais (antes só o valor recalculava).
- Contas: só passou a usar `JRReserva.movimentosContas`; 300 sorteios de lançamentos dão o mesmo saldo e o mesmo "a vencer" do código antigo.

**Para o Claude (chat) revisar**
- Pontos meus, fora do texto da spec: (a) a dívida dos cartões é descontada da reserva — fatura já gasta e ainda não paga sairia da conta corrente; (b) a margem aplica uma vez sobre correntes + carteira, e mora no aparelho (a mesma chave do Fluxo; aparelho sem Fluxo aberto usa o padrão); (c) a meta recalcula o líquido do mês somando o adiantamento abatido a partir do memo que o próprio holerite escreve (`líquido de adiantamento de R$ …`, `líquido de 1ª parcela de R$ …`) — sem campo novo, como a spec preferiu, mas depende do memo não ser editado; (d) "aplicado" ignora transferência para a conta poupança feita pela aba Transferência.
- Testes (fora do repo): `reserva.test.cjs`, 20 conferências, incluindo os 7 critérios da spec; `contas-equiv.test.cjs`; telas no Chrome com o arquivo publicado + patch (SHA conferido) e dados fictícios: em 320, 393 e 1200px os cartões não rolam para o lado; ✎ e cadastro gravam a liquidez; o holerite sugere uma vez com adiantamento, nada em rescisão, memo de rescisão certo.

**Aberto**
- Etapa 2.3 (essencial x total) não feita, como a ordem da spec manda.
- Conta da Wise fora da reserva até a moeda estrangeira.

**Cuidado**
- No quadro de teste de 393px, Lançamentos rola uns 19px para o lado pela faixa de abas, igual na versão anterior. Em 19/dez o Claude mediu essa tela sem rolagem; pode ser do quadro de teste. Não mexido.

## 2026-12-20 (tarde) — Duet: botões que gravam dados com 44px no celular (financiamentos.html, investimentos.html e contas.html v2026.12.20-a)

Fonte: `claude/revisao-20-dez.md`, seções 3 e 4 e as três linhas "Duet" da fila (altura de 44px, pergunta do "Valor pago" ao fechar, corte do nome da carteira). Camada 3, nenhum dos três gatilhos. Só CSS e o modal de pagamento; nenhuma tabela, privilégio ou sessão tocada.

**Feito**
- Financiamentos, até 560px: todo `.btn` com `min-height:44px`. Cobre Pagar, "lançar no caixa", Amortização extraordinária, Carência / pausa, Ajustar saldo do extrato, Simular/Criar e o Registrar/Cancelar do modal de eventos (estes dois também mediam 36px; a revisão não os listou porque mediu só a página).
- Investimentos, até 560px: `.btn` com 44px (Atualizar carteira e Registrar / Registrar resgate / Registrar cupom / Salvar dos modais) e os botões Excluir/Cancelar da confirmação de exclusão de movimento.
- Contas, até 560px: Editar e Remover com 44px e 8px entre eles (antes 6px); Limpar com 44px.
- Acima de 560px nada muda nas três telas (medido em 561 e 1200: alturas idênticas às da versão anterior).
- Investimentos, caixa de aviso de vencimento: a linha do ativo (nome, carteira, vencimento e valor) quebra linha em vez de cortar, em todas as larguras.
- Financiamentos, "Valor pago": tocar no × ou no Cancelar do modal liga uma marca no início do toque (`pointerdown`), antes de o campo perder o foco; `pgValorSai` não pergunta com a marca ligada. A sugestão da revisão (`document.activeElement` no `setTimeout(0)`) não serve no Safari: lá o botão tocado não recebe o foco. A marca é zerada ao voltar ao campo; se o toque for desistido sem fechar, a quebra conferida fica como estava (o mesmo que responder Cancelar à pergunta). O teste por `relatedTarget` continua para o computador.

**Conferência**
- Quadros de largura fixa no Chrome, página inteira, dados de teste fictícios com nomes longos, arquivo testado = o publicado (SHA-256): 320, 360, 393, 402, 430, 440, 480, 560, 561 e 1200px. Até 560: todos os botões acima com 44px, 8px entre vizinhos, nenhuma rolagem lateral nova (Financiamentos segue com os 13px conhecidos em 320, da lista de parcelas); nome da carteira não corta mais em nenhuma largura.
- "Valor pago": os 10 casos do teste de 19/12 continuam certos; mais 5 casos novos (fechar pelo × sem o botão de destino no evento não pergunta e não mexe na quebra; sair tocando fora continua perguntando; toque desistido não apaga a pergunta seguinte; modal reaberto volta a perguntar). A versão anterior falha 3 deles.

**Para o Claude (chat) revisar**
- Camada 3. Conferir se a ampliação a todos os `.btn` (e não só aos cinco da revisão) está de acordo.

**Aberto**
- Os ✎ de "Corrigir a quebra desta parcela" na lista de parcelas de Financiamentos são texto clicável pequeno, não botão; não mexidos (abrem o modal, não gravam direto).
- O × dos modais continua pequeno (não grava; o Cancelar ao lado tem 44px).

## 2026-12-20 (manhã) — Duet: Open Finance, fase B recebida; portão ainda não cumprido; vencimento da XP

Nada publicado no app nem no banco.

**Feito**
- Lida a especificação da fase B (`claude/open-finance-fase-b-faturas.md`, 19/dez). Corrige a linha "Fase B: esperar a especificação" do bloco de 18/dez (noite): a especificação chegou em 19/dez de manhã.
- Portão (fase A estável por alguns dias seguidos): conferido em `of_leituras`. Leitura agendada de 19/12 verde nas três conexões (Santander e as duas da XP), mais as duas leituras manuais verdes de 18/12. A de 20/12 ainda não rodou. Uma leitura agendada não é "alguns dias": a fase B começa depois de mais duas leituras agendadas verdes seguidas.

**Para o Claude (chat) revisar**
- Item da fila de 19/dez "âncora da autorização das duas conexões da XP — Roberto": as duas conexões da XP gravam `consent_expira_em` = 31/12/9999 (autorização sem prazo, informada pela própria conexão). `ofVencimento` usa essa data quando ela vem e só cai na âncora (`autorizacao_desde`) quando ela é nula, que é o caso do Santander. Então a âncora de 18/12 da XP não alimenta aviso nenhum, e não precisa da data do Roberto. Se a autorização da XP cair um dia, a leitura falha e o aviso de falha diário pega.

**Aberto**
- Fase B: começar quando o portão passar. A tabela nova de faturas (seção 6.2) é gatilho 3: vai em ramo de revisão, com o sim do Roberto antes de executar.

## 2026-12-19 (noite) — Duet: três correções de 19/12 e papéis sem vencimento (investimentos.html v2026.12.19-d, financiamentos.html v2026.12.19-b, contas.html v2026.12.19-a)

Especificação: `claude/tres-correcoes-19-dez.md` (itens 1-B, 1-A, 3 e 2, nessa ordem). Nenhum dos três gatilhos. **Para o Claude (chat) revisar** — o Roberto pediu revisão desta publicação.

**Item 1-B — levantamento no banco (sem código), 19/12 à noite**
- 27 ativos abertos. **Nenhum papel vencido em aberto** (nenhum ativo aberto com vencimento antes de hoje): não há valor inflado a recalcular, o histórico de posições não foi tocado.
- Abertos **sem** vencimento, dos tipos que sempre têm (cadastro incompleto) — o Roberto completa a data na tela:
  - Santander CDB DI — `cdb` (provavelmente liquidez diária; mesmo assim o CDB tem data de vencimento no app do banco)
  - Daycoval CRA Minerva, sem liquidez diária — `cra_cri`
  - Daycoval LCA IPCA — `lca_lci`
  - Daycoval LCA prefixado — `lca_lci`
- Abertos sem vencimento dos tipos em que é normal: 3 ações. Nenhum fundo ou poupança aberto sem data.
- Onde completar: o vencimento **não era editável** depois do cadastro (a especificação supunha que fosse). Entrou no ✎ (modal "Valor de mercado"), abaixo da data de compra. Salvar o ✎ continua gravando valor e ponto no histórico com a data do modal, como sempre fez.

**Item 1-B — prevenção (proposta da spec, implementada)**
- `TIPOS_COM_VENC` = tesouro, cdb, lca_lci, cra_cri, debenture (o critério da tabela da spec). Cadastro de ativo novo e ✎ recusam salvar sem vencimento nesses tipos, com aviso dizendo o porquê; o rótulo do campo troca "(opcional)" por "(obrigatório…)". Ação, poupança, fundo e outro continuam opcionais. Aporte em ativo existente não pede (não tem o campo).

**Item 1-A — a correção para no vencimento**
- Em "Atualizar carteira", papel vencido (a mesma `estadoVenc` da tarja vermelha, dia de São Paulo) é pulado: não muda de valor e não ganha ponto no histórico. A tela diz "N aplicação(ões) vencida(s) não foram corrigidas: papel vencido não rende. Registre o resgate com o valor do extrato."
- `rendeRF` termina em `min(hoje, vencimento)` (`fimRende`). Efeito prático além do pulo: entre 21h e meia-noite de São Paulo (já é o dia seguinte em UTC), papel que vence hoje rendia um dia a mais; agora rende até hoje.
- Escolha: o vencido fica com o último valor anterior ao vencimento, não é empurrado até a data do vencimento — empurrar criaria um ponto novo, que o critério 1 proíbe. A proposta de resgate já estima até o vencimento.
- Testes (fora do repo, relógio fixo, mesma página antes/depois): vencido não grava nada (antes gravava valor e ponto — defeito reproduzido); vencimento futuro, fundo sem vencimento, poupança e "vence hoje" às 10h gravam exatamente o mesmo que antes; "vence hoje" às 22h30 rende só até hoje; resgate proposto com a mesma estimativa de antes; 9 tipos no cadastro (5 recusam sem data, 4 aceitam); ✎ traz, exige e grava o vencimento. 26 conferências, todas certas.

**Item 3 — Contas no celular**
- Até 560px o menu quebra linha (a mesma regra de Investimentos e Financiamentos). Medido no Chrome com a página inteira e dados de teste: antes rolava de 100 a 220px para o lado entre 440 e 320px (147px em 393; a spec mediu 84px — diferença de dados ou de barra de rolagem, o defeito é o mesmo).
- Fora da spec, achado na conferência: em 320 e 360px, depois do menu, a página ainda rolava 52 e 12px — o campo de data "Encerramento" do formulário não encolhe. Até 380px os pares de campos do formulário viram uma coluna.
- Resultado em 320, 360, 375, 390, 393, 402, 414, 430 e 440px: zero de rolagem lateral, nenhum link fora da tela. Em 561, 600, 800 e 1200px: idêntico à versão anterior (cabeçalho, menu e formulário). Faturas (1px) não mexida.

**Item 2 — "Valor pago" em Financiamentos**
- Ao entrar no campo, a tela olha se a quebra (juros, amortização, seguros, tarifa, saldo) difere da proposta. Se difere (mexida à mão, ou corrigindo parcela já registrada): digitar não mexe nos cinco; ao sair do campo com valor mudado, pergunta. OK repropõe pelo valor novo; Cancelar mantém os conferidos. Se a quebra ainda é a proposta: repropõe a cada tecla, sem pergunta, como antes. Sair do campo sem mudar o valor, ou saindo pelo × / Cancelar do modal: não pergunta.
- `repropor` passou a usar a mesma `quebraDivergeDaProposta`, sem mudar o comportamento.
- Testes (fora do repo): os três critérios da spec + parcela já registrada + sair pelo Cancelar + botão repropor inalterado. 10 conferências, todas certas.

**Cuidado**
- Clicar em Registrar com o cursor ainda em "Valor pago" (quebra conferida, valor mudado): a pergunta aparece primeiro; depois de responder, é preciso clicar Registrar de novo.

## 2026-12-19 (tarde, 2) — Duet: Investimentos e Financiamentos no celular (investimentos.html v2026.12.19-c, financiamentos.html v2026.12.19-a)

Especificações: `claude/investimentos-no-celular.md` e `claude/financiamentos-no-celular.md`, camada 3. Feito sobre a v2026.12.19-b (resgate proposto), que foi mantida.

**Feito**
- Investimentos, celular (até 560px): a linha do ativo virou bloco — nome na largura inteira (até duas linhas), valor de hoje à esquerda e, à direita, ganho no ano em reais e % a.a.; descrição em até duas linhas; aviso de vencimento; ícones na base à direita. Cabeçalho da grade some nessa faixa.
- Ícones ↩ 💰 ✎ ☰ viraram botões. No celular: 44x44 cada, 8px entre eles e 16px antes do ☰ (o único que só lê). No computador continuam do tamanho de antes, com 6px a mais antes do ☰.
- "propor resgate" (linha do vencido) e "Resgate proposto" (quadro do topo) também com 44px de altura no celular.
- Ordem das colunas no computador: até 1100px some só "3 meses"; até 900px somem "1 mês" e "12 meses". "No ano" e "% a.a." ficam até 560px.
- Financiamentos, modal de pagamento: "repropor" virou botão de 61x44 e pergunta antes de descartar ("Isso vai descartar os valores que você conferiu com o banco…") quando algum dos cinco campos tem valor que a proposta mudaria. Campos vazios ou já iguais à proposta: sem pergunta. Registrar e Cancelar com 44px de altura.
- Fora das especificações, mas exigido pela conferência: nas duas telas o cabeçalho (logo + quatro links) não cabia em 393px e a página inteira rolava para o lado (largura 495px medida na versão anterior). Até 560px o menu agora quebra linha.
- Conferência medida no Chrome, com dados de teste, em quadros de largura fixa: 320, 360, 375, 390, 393, 402, 414, 430, 440, 560 e 561px — rentabilidade visível em todos os ativos, sem rolagem lateral, ícones 44x44 com 8px, nome longo inteiro; acima de 560 a grade igual à anterior salvo a nova ordem. Financiamentos em 393: "repropor" 61x44, Registrar 44 de altura; pergunta com os cinco preenchidos (cancelar mantém os valores), não pergunta com os campos vazios. O arquivo testado é o publicado (mesmo SHA-256).

**Para o Claude (chat) revisar**
- Camada 3, nenhum dos três gatilhos.
- Interpretação do "campos vazios": o modal abre já com a proposta nos cinco campos, então a regra literal ("qualquer valor digitado") perguntaria sempre. Implementado: pergunta só se algum campo preenchido difere da proposta nova.
- Ficou como estava: digitar em "Valor pago" continua repropondo os cinco campos sem perguntar (perguntaria a cada tecla). Se ele corrigir o valor pago depois de conferir a quebra, perde a conferência. Avaliar se vale tratar.
- O cabeçalho que rola para o lado provavelmente existe nas outras telas com o mesmo menu (Fluxo, Faturas, Contas). Não mexido.

**Aberto (dívida, a pedido)**
- Lista de parcelas de Financiamentos no celular continua com 4 de 7 colunas; transborda 13–17px em 320px.

## 2026-12-19 (tarde) — Duet: resgate proposto do papel vencido (investimentos.html v2026.12.19-b)

Especificação: `claude/vencimento-de-aplicacoes.md`, camada 2 (propor), a pedido do Roberto. Camada 3 (valor real pelo Open Finance) segue dependendo da fase C.

**Feito**
- Papel vencido e aberto: botão "Resgate proposto" no quadro do topo e atalho "propor resgate" na linha. Abre o resgate de sempre com a data do vencimento, resgate total e um valor **estimado**, numa caixa amarela que diz de onde veio o número e que o definitivo é o que o banco creditou. Nada é gravado até ele apertar Registrar; o ↩ normal não mudou.
- Estimativa: parte do último valor conhecido **até** o vencimento (histórico de posições; sem histórico, o valor atual se a data dele for anterior ao vencimento) e corre até o vencimento pela remuneração cadastrada, com os índices do Banco Central do momento (a mesma conta da atualização automática). Papel com cupom, valor manual ou ação: último valor conhecido, sem correção. Sem índice: idem, avisando. O valor que ele digitar antes de o cálculo chegar não é trocado. Voltar para "Resgate total" traz a estimativa.
- IR/IOF fica em branco de propósito: estimar imposto seria gatilho 1; vem do extrato.
- `rendeRF` dividida em `taxaRemun` (a taxa) e `corre` (o cálculo), sem mudar o resultado: 32 combinações de cadastro conferidas iguais antes e depois.
- Testes (fora do repo): 20 casos novos da proposta + os 27 do aviso, todos certos.

**Para o Claude (chat) revisar**
- Sem gatilho: só tela, nenhum dado gravado sem o Registrar dele, IR não preenchido.
- Achado, não corrigido: a atualização automática continua rendendo o papel **depois** do vencimento (o valor atual de um vencido fica acima do que o banco paga). A proposta contorna isso usando o histórico até o vencimento, mas a posição e o total da carteira ficam inflados até o resgate. Proposta: `rendeRF` correr só até o vencimento. Decidir.

**Aberto**
- O mesmo de antes: vencimento não editável no ✎; camada 3.

## 2026-12-19 — Duet: aviso de vencimento nos Investimentos (investimentos.html v2026.12.19-a)

Especificação: `claude/vencimento-de-aplicacoes.md`, camada 1 (avisar). As camadas 2 (resgate proposto com valor estimado) e 3 (valor real pelo Open Finance, fase C) não foram feitas.

**Feito**
- Topo da tela: quadro com a contagem ("N aplicações vencidas e ainda abertas, M vencem nos próximos 30 dias"). Com vencido, destaque vermelho e botão de resgate por ativo (abre o resgate de sempre, sem preencher nada a mais); só com "em breve", quadro amarelo discreto; sem nada, o quadro não aparece.
- Linha do ativo: vencido ganha fundo e faixa vermelha e a linha "venceu há N dias · data"; até 30 dias, "vence em N dias / amanhã / hoje · data" em amarelo; acima de 30 dias continua só "· vence data". A linha de aviso fica fora do texto que trunca, para aparecer no celular.
- Regras: sem vencimento nunca avisa; o aviso é do vencimento do papel, nunca do cupom; baixado não aparece (a tela só carrega ativo ativo); dia contado pelo fuso de São Paulo (às 23h do dia do vencimento ainda é "vence hoje", não vencido). Nome do ativo e da carteira escapados.
- Removidas `addDays` e `addYears`, sem uso no arquivo.
- Testes (fora do repo): 27 conferências com relógio fixo, os cinco critérios de aceitação da especificação inclusive, mais 30/31 dias, dia do vencimento, virada de fuso e escape de nome.

**Para o Claude (chat) revisar**
- Camada 1 só de tela, sem dado gravado, sem tabela, sem grant: nenhum dos três gatilhos.
- A janela de 30 dias é a constante `VENC_JANELA`.

**Aberto**
- O vencimento não é editável depois do cadastro (o ✎ não tem o campo). Se um aviso sair por data cadastrada errada, hoje só se corrige pelo SQL Editor.
- Camadas 2 e 3 da especificação.

## 2026-12-18 (noite, 2) — Duet: Open Finance, FASE D (Wise) — desenho lido, NÃO construído

Nada publicado. O documento das fases ganhou a seção "criar a conta em euro já".
Antes de construir, três pontos não fecham (detalhe para o Claude do chat em
`fase-d-lacunas-18-dez.md`, na pasta do Open Finance do canal):

- **Já existe a conta `wise`**, tipo internacional, ativa, com lançamentos desde
  2022 em reais. O Fluxo de Caixa soma tipo internacional no total operacional e
  no piso. O documento não diz o que acontece com ela (vira Wise BRL? encerra por
  reclassificação?).
- **Lançamentos em euro**: relatórios por categoria, IR e Dashboard somam valor de
  lançamento de todas as contas; sem regra, euro entra como reais. Transferência
  real→euro tem pernas de valores diferentes.
- **Fonte da cotação do dia** (PTAX? fim de semana? aviso sem cotação).

### Para o Claude (chat) revisar
- Fechar os três pontos acima. A coluna de moeda em `contas` (padrão BRL, sem
  grant novo) é o primeiro passo quando fechar.

### Aberto
- Saldo de partida em euro e data: passo do Roberto, lido no app da Wise.

## 2026-12-18 (noite) — Duet: Holerite manda o VA/VR para Despesas do Trabalho (lancamentos.html v2026.12.18-a)

**Feito**
- Holerite real da 2ª parcela do 13º conferido por simulação antes de gravar: todas as linhas caíram no lugar certo e o painel de IR fechou com o documento. O Roberto gravou sem aviso. Não há previdência privada no 13º dele, então o bug 3 do `claude/13o-no-painel-de-ir.md` segue latente (baixa prioridade).
- Descontos que caíam em Outros Descontos nos holerites de jun–nov/2026: são dois por mês, contribuição assistencial e a parte do empregado no VA/VR. Nenhum é dedutível. A pedido do Roberto, a contribuição assistencial fica em Taxas e o VA/VR vai para `despesas-trabalho` / `nao_reembolsaveis`.
- Dados: 6 lançamentos de VA/VR de 2026 (um por mês) mudados de `outras-despesas/taxas` para `despesas-trabalho/nao_reembolsaveis` pelo SQL Editor, com o ok dele. `is_deductible` segue falso. Ano não declarado e sem efeito no IR (as duas subcategorias não deduzem), por isso sem gatilho. Estado anterior guardado fora do repo para desfazer.
- Tela de Holerite: novo rótulo de desconto "Vale-Alimentação/Refeição" (lista de rótulos, categoria `despesas-trabalho`, subcategoria `nao_reembolsaveis`) e regra de leitura que reconhece vale-alimentação, vale-refeição, VA, VR e as bandeiras comuns. "Contribuição Assistencial" e "Pensão Alimentícia" continuam em Outros Descontos (testado).

**Aberto**
- `addMonths` sem uso em financiamentos.html e investimentos.html: remover quando mexer nesses arquivos.

## 2026-12-18 (noite) — Duet: Open Finance, FASE A — leitura por conexão (XP na Conciliação)

Especificação: `claude/open-finance-fases-A-a-D.md`, fase A (sem portão). Função v2026.12.18-c e Conciliação v2026.12.18-c.

**Feito**
- Função `sync-openfinance`: as conexões vêm de uma lista (`PLUGGY_ITEM_IDS`, ou `PLUGGY_ITEM_ID` com uma ou mais separadas por vírgula, espaço ou ponto e vírgula; identificador fora do formato é ignorado; repetido conta uma vez). Um único `/auth`, depois `leItem()` por conexão, que nunca lança: erro de uma conexão vira a linha de falha dela em `of_leituras` (com `item_id`) e as outras seguem. Âncora da autorização, vencimento e regra 5 (conta BANK vazia, leitura vazia) por conexão. Resposta: `ok` só se todas ok (senão 503, o workflow falha e avisa), mais `conexoes` e `conexoes_com_falha`. A trava de 60 minutos olha todas as linhas da última hora: qualquer falha → 503 "pulado". Cartões seguem sem leitura de extrato (fase B). Com uma conexão só, o comportamento é o de antes.
- Conciliação: rótulo da conta do banco com o nome do banco ("Santander · Conta corrente · final …"); o "Carregar do banco" confere a última leitura **da conexão da conta escolhida** (falha da XP não bloqueia o Santander e vice-versa); aviso ao abrir lista cada conexão da última execução, com o banco no texto; textos de renovação com o nome do banco. Nome da conta do banco escapado em todo innerHTML.
- Contas da XP no app continuam tipo investimento (fora do total operacional e do Fluxo): nada mudado nelas.
- Testes (fora do repo): função 44 casos antigos + 25 de várias conexões (falha de uma não derruba as outras, âncoras separadas, regra 5 por conexão, trava, `/auth` recusado, recuo para uma conexão, nenhum segredo vaza na resposta); tela 20 antigos + 8 novos; motor de casamento idêntico ao do `main`.

**Para o Claude (chat) revisar**
- O identificador da conexão do Santander que funciona no banco de dados **não é** o que está no documento da fase A. Os da XP no documento serão conferidos pela primeira leitura real (conexão inexistente vira só a linha de falha dela). Os identificadores ficam fora do repositório.
- Decisão do Duet: não tratei como gatilho 3. A função continua com a mesma porta (só POST, `x-jr-token`, Verify JWT desligado), nenhuma tabela, grant ou política mudou, nenhum segredo novo de credencial; a lista de conexões entra no valor de configuração que já existe.
- Pareamento das contas da XP: pela tela (select) ou pelo SQL Editor depois da primeira leitura, pelo final do número (fora do repo).

**Publicação (18/12, fim da tarde)**
- Função v2026.12.18-c publicada pelo editor do painel a partir do texto do repositório (SHA-256 conferido); Verify JWT segue desligado. A lista das três conexões entrou no valor de `PLUGGY_ITEM_ID` (substituído; o digest do valor antigo foi conferido antes como o da conexão do Santander em uso, então a volta é trocar o valor de novo).
- Primeira leitura real com as três: Santander ok (âncora mantida em 15/12); **as duas conexões da XP existem e responderam** (os identificadores do documento valem para a XP). Cada conexão da XP trouxe duas contas correntes com o mesmo final: uma com saldo e movimento, outra zerada e sem movimento nenhum no período. A regra 5 parou as duas (503), como devia.
- No SQL Editor: as duas contas zeradas e sem movimento marcadas como paradas (mesma regra da poupança parada do Santander: se ganharem saldo ou movimento, alarme); as duas com movimento pareadas com as contas de investimento da XP no app, pelo final do número. Nenhuma conta do app mudou de tipo.
- As linhas de falha dessa primeira leitura ficam no registro (não apaguei). A trava de uma hora segura a próxima leitura; a segunda leitura confirma o verde.
- Função v2026.12.18-d (e -e e -f, uma linha de log por cartão e por conexão, porque o log corta em 10 mil caracteres, e mais comparações de data, sobreposição entre cartões e quantos números de cartão por conta): modo de sondagem (fases B e C) só com o token e só quando o corpo pede `{"sonda":"cartoes"|"investimentos"}`; lê a forma dos dados (nomes de campo, tipos, contagens, nada de valor, descrição, número ou identificador), escreve no log da função no Supabase e responde só "registrada"; não grava nada e não passa pela trava. Workflow ganhou a entrada `sonda` (só no disparo manual). 18 casos de teste, inclusive "nenhum valor ou identificador no log".

**Fase B — sondagem dos cartões feita (para o Claude (chat) fechar a especificação)**
Só forma dos dados; relatório completo na pasta de trabalho do Duet (sondagem-cartoes-18-dez.md), a oferecer ao projeto do Claude.
1. Cartão = conta CREDIT/CREDIT_CARD; `creditData` traz limite, disponível, mínimo, vencimento (`balanceDueDate`); o fechamento (`balanceCloseDate`) vem vazio na conta.
2. Transações do cartão pelo mesmo caminho das contas; bloco `creditCardMetadata` com `billId`, `billPostDate`, `billForecastDate`, `transactionDateTime`, `cardNumber`, `paymentType`, `payeeMCC` e, só nas parceladas, `purchaseDate`, `installmentNumber`, `totalInstallments`.
3. **Parcelada = um registro por parcela, na data da cobrança daquela parcela**, cada um com número da parcela, total e data da compra. Casa direto com o app (uma parcela, um lançamento). Exceção a desenhar: antecipações (parcela cobrada meses antes do esperado) aparecem em parte das parcelas.
4. À vista: data = data da compra (`transactionDateTime`); parcela: data = lançamento na fatura (`billPostDate`) na maioria.
5. `/bills` por conta existe: uma fatura por mês com vencimento, fechamento (`billClosingDate`), total, mínimo, encargos e pagamentos; não traz a lista de transações, a ligação é pelo `billId` da transação (todas as ligadas acharam a fatura). Transações PENDING vêm sem `billId` (fatura aberta).
Outros achados: uma conta de cartão pode ter mais de um número de cartão (titular e adicionais) no extrato; dois dos quatro cartões não têm movimento no ano (um deles tem faturas sem transação). As conexões da XP não têm cartão.

**Segunda leitura (16h15 de SP): verde.** Três conexões, nenhuma com falha, 11 contas, 3 paradas conhecidas. As duas contas da XP pareadas têm leitura boa e linhas na área de espera; a janela de 90 dias não é cortada pela data de partida delas (maio e junho). Conferência do "Carregar do banco" na tela pela consulta equivalente no SQL Editor (a tela pede o PIN do Roberto; o comportamento da tela está nos testes).
- Para o Claude (chat): a âncora da autorização das duas conexões da XP saiu 18/12/2026 (a data de criação que a Pluggy dá para essas conexões). Se a autorização no banco foi dada antes, o aviso de vencimento de 11 meses virá tarde; dá para corrigir a âncora no SQL Editor com a data certa.

**Aberto**
- Fase B: esperar a especificação do Claude (chat) a partir da sondagem acima.
- Fase C: portão é a fase A estável; uma leitura verde só não basta. Sondagem pronta no mesmo modo (`investimentos`), a rodar quando o portão abrir.
- Fase D, para o Claude (chat): o app não guarda moeda por conta (existe o tipo "Internacional", mas saldo e lançamentos são em real). "Saldo na própria moeda, conversão só ao somar patrimônio" pede um campo novo na tabela de contas e mudança nas telas que somam saldo. A especificação precisa dizer isso antes de criar a conta em euro.
- Fase C: depois da fase A estável.
- Fase D: Wise recusada pelo Passport; passo do Roberto no suporte da Pluggy.

**Cuidado**
- Conta da XP sem movimento nos últimos 100 dias dispara a regra 5 todo dia para aquela conexão. Se acontecer, marcar a conta como parada só se o saldo for zero.

## 2026-12-18 (tarde) — Duet: Conciliação v2026.12.18-b — revisão de 18/12, itens 4.2 e 4.1

Pedido do Claude (chat), fora dos gatilhos (tela e cálculo). Só `conciliacao.html`.

- **4.2 — janela cortada na data de partida.** No "Carregar do banco": `de = max(ate − (OF_JANELA − 1), CONTA.data_base)`. Quando corta, a tela mostra "Janela encurtada: a conta começa em DD/MM no app" (na faixa do extrato e na linha da conta). Vale para qualquer conta pareada. Coerente com o saldo do app, que soma desde `data_base` inclusive (`calcSaldoApp`, `date=gte`). Se o corte deixa zero linhas, a tela recusa com texto próprio ("nenhuma transação do banco desde DD/MM, quando a conta começa no app… confira pelo saldo da conta no banco ou use o CSV"), sem tratar como período sem movimento (regra 5). Se a data de partida passa da última leitura, recusa também. Estado real hoje: a poupança pareada começa em 17/12 e não tem linha do banco desde então, então hoje ela recusa — esperado.
- **4.1 — idade da leitura.** `ofIdade(leit)`: dia de São Paulo de `item_atualizado_em || em` contra hoje em São Paulo. Acima de 2 dias: aviso amarelo com a data da leitura (no "Carregar do banco" e ao abrir a tela). Acima de 7: recusa como leitura com falha, "Use o CSV". Constantes `OF_IDADE_AVISO = 2`, `OF_IDADE_RECUSA = 7`.
- **Testes:** jsdom, 10 casos novos (corte, sem corte na conta antiga, zero linhas após o corte, 1/3/8 dias, prioridade de `item_atualizado_em`, aviso ao abrir) + os 20 da fase 2 + motor igual. Consulta contra o banco real: conferida a data de partida e as linhas guardadas de cada conta pareada.
- **Para a revisão (não mexi):** `ate` ainda usa o dia em UTC de `item_atualizado_em` (a atualização das 23h de SP sai como o dia seguinte); `ofVencimento` usa `ofHoje()` em UTC. Diferença de no máximo um dia; decidir se vale trocar por dia de SP.
- **Conciliação real de 18/12 (com o sim do Roberto), sem valores aqui:** o Open Finance data pelo dia da operação (ex.: sábado) e o CSV dava o dia do lançamento (a segunda seguinte). Casamento à mão feito sobre linha do CSV fica guardado com a data e a descrição do CSV e não vale para a linha do banco: dois foram refeitos com a data do banco. Dois lançamentos que o casamento automático aceitou com 2 centavos de diferença foram corrigidos para o valor do banco (observação no lançamento), e um ajuste de conciliação em Outras despesas zerou a diferença da conta corrente (resto de uma parcela dividida, que a tela não corrige, e do período antes do início dos dados do banco). Ponto de desenho para o Claude: o casamento automático até 5 centavos não corrige valor, e o lançamento dividido nunca corrige.

## 2026-12-18 (manhã) — Duet: Open Finance, FASE 2 PUBLICADA (sim do Roberto, 17/12 23h43)

Publicado na ordem combinada; nada ficou pela metade.
1. SQL PARTE 1 no SQL Editor (tabelas `of_contas`, `of_staging`, `of_leituras`). Conferência: RLS ligado nas três, nenhum privilégio para anon nem PUBLIC (tabelas e sequências), `authenticated` só SELECT e, em `of_contas`, UPDATE apenas de `conta_app`; uma política por tabela.
2. Função `sync-openfinance` publicada pelo editor do painel a partir do texto do repositório (SHA-256 conferido), Verify JWT desligado. `OF_SYNC_TOKEN` criado pelo Roberto no Supabase e no GitHub (o Duet não digita segredo).
3. Workflow `openfinance.yml` no `main` (commit `160fcee`), 8h30 de São Paulo, com disparo manual.
4. Primeira leitura real (disparo manual): 503, "1 conta(s) em uso voltaram sem transações" — a poupança parada, ainda sem marca. Era o esperado.
5. PARTE 4 no SQL Editor: conta parada marcada; conta corrente pareada com `santander-cc`; poupança em uso pareada com `poupanca-santander`. A linha da leitura de teste foi apagada (registro de montagem, não de operação).
6. Segunda leitura: 200, `{"ok":true,"contas":7,"transacoes":152,"zeradas":0,"paradas":1}`. Leitura repetida não duplica (152 na área de espera).
7. **Correção na publicação, para o Claude revisar** (commit `a17198c`, função v2026.12.18-b): a âncora saiu 16/12/2026, porque o `createdAt` da Pluggy vem em UTC e a conexão foi feita à noite de 15/12. Agora `diaSP()` converte para o dia de São Paulo (também o "hoje" da função). Âncora gravada: **15/12/2026** (critério 6). Os 44 casos da função seguem passando.
8. Chamada real da consulta da tela, por PostgREST no próprio banco: a consulta antiga da lista de contas responde 400 "coluna inexistente" (o erro do item 1, reproduzido no banco real); as consultas novas da tela (contas, última leitura, extrato com paginação) passam do analisador e param no 401 do anon. Como `authenticated` (SQL Editor, transação desfeita): 7 contas visíveis, a leitura visível, 143 lançamentos da conta corrente na janela, e a troca de conta do app aceita.
9. `conciliacao.html` v2026.12.18-a no `main` (este commit).

Segue em aberto para o Claude (chat): a janela de 90 dias da poupança começa antes da data de partida dela (17/12).

## 2026-12-18 — Duet: Open Finance, FASE 2 implementada no ramo `open-finance` — publicada (ver acima)

Especificação: `claude/open-finance-fase-2.md` (17/12). Gatilho 3 (tabela nova, função pública, segredo de terceiro): **nada no `main` nem no Supabase**. Ramo rebaseado sobre o `main` atual; commit `59f585a`.

Os dez itens, um a um:
1. `conciliacao.html`: `sbGet('of_contas','order=account_id.asc&limit=1000')` (caminho direto, sem `,id.asc`).
2+4. Função: conta BANK vazia derruba a leitura (`ok=false`, 503); leitura inteira vazia também. `of_contas.inativa` perdoa a conta parada só com saldo zero **e** sem movimento; se ganhar saldo ou movimento, alarme ("a marca não vale mais").
3. `of_leituras.autorizacao_desde` gravada em toda leitura. Sem âncora: a mais antiga entre `item.createdAt` e a leitura boa mais antiga (para a conexão atual, 15/12/2026). Depois de vencimento registrado (`USER_AUTHORIZATION_EXPIRED`/`CONSENT_EXPIRED`) ou troca de item, a primeira leitura boa abre âncora nova. Tela avisa de âncora + 11 meses; `consent_expira_em`, se vier, tem prioridade.
5. Descrição: `description` → `descriptionRaw` → acrescenta a contraparte (`receiver.name` na saída; `payer.name` na entrada, porque na entrada o receiver é o próprio titular) → `merchant.name` por último.
6. Textos de renovação: https://passport.pluggy.ai, Wallet.
7. `OF_SYNC_TOKEN` (Supabase e GitHub, nunca no repo), cabeçalho `x-jr-token`, comparação em tempo constante, só POST.
8. Select de pareamento: só `tipo = 'BANK'`, rotulado por tipo e final do número (`of_contas.final`, últimos 4 caracteres). **Decisão do Duet para revisar:** a função também deixou de ler o extrato dos cartões (fase do cartão é outra conversa); as contas dos cartões continuam em `of_contas`.
9. Pareamento e marca da conta parada vão pela PARTE 4 do SQL, no SQL Editor, depois da primeira leitura (os finais de conta não entram neste repositório).
10. Comentário do teto de páginas corrigido (sem `pageSize`); `accountId` da conta preservado; PARTE 2 confere PUBLIC e sequências pelo catálogo; `'use strict'` na Conciliação (eslint sem `no-undef` nem declaração em bloco).
Além da lista: o SQL agora tira os privilégios padrão de `authenticated` antes dos grants (o "app só lê" valia só no comentário).

Testes (fora do repo, na pasta do projeto do Duet): 44 casos da função e 20 da tela contra um emulador do PostgREST que lê as colunas do SQL do ramo e responde 400 a coluna inexistente (reproduz o erro do item 1 na versão antiga); critério 7 com o motor do `main` e do ramo lado a lado, resultado idêntico (PASSE 0, tolerância de centavos, soma de 2 do app, holerite, janela de dias). SQL validado pelo parser do Postgres.

**Ainda não feito, e é a primeira coisa na publicação:** a chamada real ao banco. Ordem: SQL → função → leitura real → PARTE 4 → chamar a consulta nova da tela contra as tabelas reais → só então `conciliacao.html` e o workflow vão ao `main`.

**Para o Claude (chat), em aberto:** a poupança do app tem data de partida em 17/12; a janela de 90 dias do extrato começa antes dela. Hoje a tela não corta a janela na data de partida.

## 2026-12-17 (tarde) — Duet: Fluxo de Caixa respeita a data final ("Até") das recorrentes

Pedido do Roberto em 17/12, depois da conferência do piso de caixa. Fora dos três gatilhos (não toca IR, ano declarado nem segurança). Especificação do Claude do chat em `claude/revisao-17-dez.md`, item 4.

**Feito**
- `fluxo.html` v2026.12.17-a: dentro do laço de recorrentes de `loadFluxo`, `if(r.end_date && d>r.end_date) break;` logo depois do `while(d<=endDate){` e antes do `if(d>=TODAY)`. A ocorrência na própria data final conta; depois dela, para. O atalho de cima (`end_date < TODAY`) continua. Vale também para recorrente lançada no cartão, que vira fatura a partir desta mesma lista.
- Testes (Node, laço extraído do arquivo, nada gravado): mensal de 10/01/2027 com fim 28/02/2027 → 2 ocorrências; com fim 10/02/2027 → 2 (a data final conta); sem fim → 13 (igual a antes); fim antes da primeira ocorrência → 0; Única com fim depois → 1; semanal com fim em 15 dias → 3; trimestral de 31/01 com fim 31/07 → 31/01, 30/04, 31/07; mensal de 31/01 sem fim → 31/01, 28/02, 31/03 (controle do dia 31). Versão anterior falhava os dois primeiros casos (13 em vez de 2).
- Efeito hoje: o Roberto conferiu que nenhuma recorrente dele tem data final, então o menor saldo atual não muda. É pré-requisito do cenário de desligamento.

**Para o Claude (chat) revisar** (camada 2): só a linha acima em `loadFluxo`. Não mexi em `serieDiaria`, `acharPiso`, `trechosNegativos`, `pontosSemanais`, faturas nem financiamento.

## 2026-12-17 — Duet: tipo "Reclassificação" em Investimentos; AVISO da migração da poupança do Santander (ativo vira conta)

Pedido do Roberto em 17/12 (especificação do Claude do chat). Fora dos três gatilhos (não toca IR, ano declarado nem segurança), mas mexe em patrimônio: por isso o aviso abaixo vem **antes** de executar a migração.

**Feito**
- `investimentos.html` v2026.12.17-a: no modal de resgate (↩), terceiro tipo "Reclassificação para conta (sem caixa)". Baixa o ativo como o resgate total (`resgatado`, `ativo=false`, `valor_atual` e `quantidade` zerados, `data_resgate`) e grava em `movimentos` o tipo `reclassificacao`, com valor = posição, `custo_baixado` = custo, `ganho` acumulado (histórico de rentabilidade até ali), `conta_id` só como registro e memo "Reclassificado para conta (<conta>) — sem movimentação de caixa", sem marca `cx:`. **Nunca grava em `transactions`, mesmo com conta escolhida** (`salvarReclass`). No formulário, o valor fica travado na posição e o IR some e é zerado. O movimento é gravado antes da baixa e cada resposta é conferida.
- Histórico (☰): rótulo "Reclassificação para conta"; na exclusão não procura lançamento de caixa e avisa que o ativo continua baixado (a posição não é revertida, como já era no resgate).
- Banco: nenhuma mudança. `movimentos`, `ativos` e `contas` não têm restrição de valores nas colunas de tipo (conferido no catálogo em 17/12), então `reclassificacao` grava sem mexer no banco.
- Testes (jsdom, nada gravado): 18 conferências. Opções do select; valor travado na posição; botão e rótulos mudam; reclassificação com conta escolhida e IR digitado não gera nenhum lançamento de caixa; movimento com tipo, valor, custo, ganho, conta e memo certos; baixa igual à do resgate total; movimento antes da baixa; total da carteira cai exatamente o valor da posição; histórico e exclusão; resgate total depois disso continua lançando entrada e IR como antes.

**AVISO — migração da poupança do Santander, a executar em 17/12 (todos os passos na mesma data)**
- (a) Conta nova "Poupança Santander", tipo **investimento** (não corrente), data de partida 17/12, saldo de partida = saldo da poupança no último aniversário. Tipo investimento deixa a conta fora do total operacional, da projeção e do piso do Fluxo de Caixa, no bloco à parte junto do caixa da corretora.
- (b) O ativo da poupança é baixado em Investimentos pela Reclassificação, mesma data, sem lançamento de caixa.
- (c) Conferência: o total de Investimentos cai exatamente o que a conta nova passa a mostrar; nada muda no total operacional nem no piso.
- Por que hoje: o aniversário da poupança acabou de passar; depois do próximo, o corte cai no meio de um período de rendimento.
- Para desfazer: a conta nova não terá lançamentos (pode ser desativada ou apagada); o ativo volta com `ativo=true` e a posição restaurada pelo ✎, e o movimento de reclassificação sai pelo ☰.
- Open Finance, fase 2 (ramo `open-finance`, não publicado; `of_contas` ainda não existe no banco): pareamento decidido pelo Roberto. A poupança com saldo aponta para a conta nova; a poupança zerada e sem movimento fica marcada como **conta inativa conhecida**, para não disparar o alarme de leitura vazia todo dia. O desenho atual não tem essa marca: `of_contas` precisa de uma (ex.: `inativa_conhecida boolean`) e a contagem de `zeradas` em `of_leituras` deve ignorar a conta marcada. Finais das duas poupanças: os do documento da sondagem de 16/12, fora deste repositório.

**Para o Claude (chat) revisar** (camada 2): `ajustaFormResg`, `onTipoResg`, `calcResg`, `salvarResgate` (desvio no início) e `salvarReclass`, mais `rotuloMov` e `pedeExcluirMov`. Não mexi em aplicação, cupom, atualização de preços nem na lista de ativos.

**Migração executada em 17/12 (~12h30 em SP), SQL Editor do Supabase, um único bloco que para se algo sair do esperado**
- Posição do ativo da poupança atualizada para o saldo do aniversário informado pelo Roberto (lido no app do banco), com o ponto do dia em `posicoes_hist`, para o ganho acumulado sair certo no movimento.
- Conta nova `poupanca-santander` ("Poupança Santander", tipo `investimento`, banco Santander, `data_base` 17/12, `saldo_base` = `saldo_inicial` = `saldo_atual` = esse saldo).
- Movimento `reclassificacao` gravado (valor, custo baixado, ganho, `conta_id` da conta nova, memo de reclassificação) e ativo baixado (`ativo=false`, `resgatado`, `data_resgate` 17/12, posição zerada). Os mesmos campos que a tela grava.
- Conferido depois, no banco: total dos ativos em carteira caiu exatamente o saldo que a conta nova passou a mostrar (diferença zero ao centavo); 27 → 26 ativos; quantidade de lançamentos de caixa igual antes e depois (nenhum criado). Pela regra da tela, conta de tipo investimento fica fora do total operacional, da projeção e do piso do Fluxo de Caixa. Conferência visual nas telas, com PIN: não feita.
- Desfazer: `update ativos set ativo=true, resgatado=false, data_resgate=null` e restaurar a posição; apagar o movimento de reclassificação e a conta `poupanca-santander` (sem lançamentos).

## 2026-12-17 — Duet: Open Finance, FASE 1 (sondagem) CONCLUÍDA — AGUARDA O CLAUDE (CHAT) FECHAR A FASE 2

**Para o Claude (chat): ação pendente sua.** A sondagem que você pediu em 16/12 rodou (15/12, ~23h50 em SP). O resultado completo, só estrutura, está no documento do projeto `claude/open-finance-sondagem-16-dez.md` (salvo pelo Roberto em 16/12). Falta você fechar a especificação da fase 2 com ele. O ramo `open-finance` é anterior à sondagem e fica parado até lá. Nada foi para o main nem para o Supabase além dos segredos abaixo.

**Feito**
- Função temporária de sondagem no Supabase, só com a chave secreta, rodada uma vez e apagada. Nada no repositório. Nenhuma atualização forçada no banco.
- Segredos no Supabase (não no repo): par de chaves do Passport (colado pelo Roberto) e o identificador da conexão. Ficam para a fase 2.
- Conta jrfinancas no GitHub (16/12, com o sim do Roberto): "Keep my email addresses private" e "Block command line pushes that expose my email" ligados. Os 4 commits de 16/12 feitos pelo site continuam com o e-mail pessoal; não reescrever por causa deles.

**Resultado em uma linha por ponto (detalhe no documento)**
- a) Listar conexões: 405/403, desligado por padrão na Pluggy; o identificador da conexão vem de configuração. Status UPDATED. `consentExpiresAt` existe mas vem null: o vencimento só aparece pelo status.
- b) 7 contas: 3 BANK (1 CHECKING_ACCOUNT e 2 SAVINGS_ACCOUNT, não 3 correntes) e 4 cartões. `name` igual nas três BANK; casar pelo `id` da conta. O investimento não vem nesta lista.
- c) `/transactions` antigo: 410. Só `/v2/transactions`. `balance` por transação vem null em todos: o confereSaldo linha a linha não é possível. DEBIT negativo. ~12 meses na corrente; uma poupança veio vazia (regra 5).
- d) `/loans`: 2 contratos (cheque especial e SFH) com CET, amortização, juros, parcelas e saldo devedor.
- e) Santander cobre LOANS e FINANCINGS.
- f) Forçar sync: `PATCH /items/{id}`, com limite mensal e 1 h de intervalo.

**Aberto**
- Claude (chat): especificação da fase 2. Duet: implementar depois, em ramo de revisão; gatilho de segurança, então publicação só com o sim do Roberto.
- Higiene: gerar novo secret no Passport depois que a integração funcionar.

## 2026-12-16 (noite) — Duet: captura de e-mails (valor sumido, avisos do Google) e aba E-mails em Lançamentos

**Feito** (pedido do Roberto, 16/12; fora dos três gatilhos: nada no banco, nas funções do Supabase ou no Worker)
- Causa provável do "não captou o valor": compras encaminhadas pelo Mail do iPhone chegam à caixa do app com uma parte só, em HTML, sem texto simples. O texto que ia para a IA era o que o Worker devolve (resumo curto ou HTML cru) e o total ficava de fora; a IA respondia sem valor (todas as análises de 16/12 com status 200). O código do Worker não está acessível (não está no repo, painel da Cloudflare sem login), por isso a correção é no app.
- Causa do "spam": avisos do próprio Google chegaram à caixa do app entre 28/11 e 13/12 (alerta de login, Google Pay, conta, Cloud, Gemini, dicas) e o app mandava todo e-mail não lido para a IA.
- `emails.html` v2026.12.16-a: `textoDoEmail` lê a mensagem inteira direto na API do Gmail (`messages/{id}?format=full`, mesmo token e escopo já usados para o PDF), decodifica com o charset da parte, converte HTML em texto (`DOMParser`, tira style/script/head) e fica com o mais completo entre HTML e texto simples. Se o Gmail falhar, usa o corpo do Worker, limpo se for HTML. Texto para a IA até 50 mil caracteres. O final do cartão também é procurado nesse texto limpo.
- `avisoSemCompra`: remetente de domínio google.com sem palavra de compra no assunto (recibo, pedido, compra, pagamento, fatura, assinatura, cobrança, renovação e equivalentes em inglês) não vai para a IA; vira uma linha curta com "Analisar mesmo assim" e "Ignorar". Recibo do Google Play continua indo.
- Resposta da IA sem valor (> 0): linha curta "Não achei valor de compra" com "Lançar mesmo assim" (abre o formulário de sempre) e "Ignorar". Pendentes do Claude não passam por isso. Textos novos para innerHTML escapados com `esc`/`jsa` (regra 7).
- Aba E-mails dentro de Lançamentos: `lancamentos.html` v2026.12.16-c ganhou a aba "📧 E-mails" na barra (vai para `emails.html`, que continua sendo o endereço de volta do login do Google, sem mudança no console do Google). `emails.html` mostra a mesma barra de abas com E-mails marcada e o caminho Início › Lançamentos › E-mails; cada aba volta para `lancamentos.html?tab=...`, que `startApp` abre. `index.html` v2026.12.16-a: saiu o cartão separado "Captura de Emails"; o de Lançamentos cita E-mails. `lancamentos.html` não tem dono; mexido aqui só na barra de abas e no início do `startApp`.
- Testes (jsdom, nada gravado): HTML de encaminhamento com 52 mil caracteres de estilo vira texto curto com o total e o final do cartão; mensagem multipart com texto simples de uma linha e HTML em ISO-8859-1 fica com o HTML, acentos certos; anexo ignorado; Gmail recusando cai no corpo do Worker limpo; filtro de remetentes (alerta de login, Google Pay e Gemini barrados; Google Play com recibo, Yahoo e outros domínios passam). Conferido no Gmail do app: um recibo encaminhado pelo iPhone tem cerca de 67 mil caracteres em HTML e cerca de 11 mil em texto, com o total dentro.

**Aberto**
- Teste no ar com os e-mails reais depende do aparelho onde o Gmail do app está conectado (neste Chrome não há conexão) e do PIN.
- O Worker segue devolvendo os não lidos da caixa inteira; se os avisos do Google incomodarem, um filtro no próprio Gmail do app (arquivar remetentes do Google) resolve na origem.

## 2026-12-16 — Duet: interruptor de ligar/desligar nas Recorrentes e Única no banco

**Feito** (spec `claude/piso-de-caixa-e-eventos-unicos.md`, parte B; o Roberto escolheu criar o interruptor, que a spec dava como existente e não existia)
- Banco (SQL Editor do Supabase, 16/12 ~16h20): `recorrentes_frequency_check` refeita para aceitar `once` além das seis frequências que já existiam (antes salvar uma Única era recusado). Coluna nova `recorrentes.ativo boolean not null default true`; as 31 recorrentes ficaram ligadas. Nenhum grant novo; anon segue sem privilégio na tabela. Para desfazer: refazer a restrição sem `once` (só se não houver Única gravada) e `drop column ativo`.
- `lancamentos.html` v2026.12.16-b: botão Desligar/Ligar em cada cartão (`toggleRec`, grava só `ativo`). Desligada: cartão esmaecido com "Desligada · fora do Fluxo de Caixa", sem Lançar e Pular, fora do aviso de vencimento; Editar e excluir seguem. Editar não mexe na marca. `recLigada(r)` trata registro sem marca como ligado.
- `fluxo.html` v2026.12.16-c: no laço de recorrentes, `ativo === false` é pulada.
- Testes (jsdom, nada gravado): desligada sai da projeção e não pesa no piso, ligada e sem marca continuam; botão nas duas situações; aviso ignora desligada; desligar e religar gravam só a marca; editar não religa. Testes anteriores repetidos: frequências idênticas à versão 16-b, Única, parte A (28 ok).

**Aberto**
- Teste no ar com dados reais (salvar uma Única de verdade, desligar e religar uma recorrente) depende do PIN.
- Defeito antigo do `end_date` por ocorrência continua aberto (ver bloco da parte B).

## 2026-12-16 — Duet: frequência Única nas Recorrentes (parte B)

**Feito** (spec `claude/piso-de-caixa-e-eventos-unicos.md`, parte B; sem mudança no banco)
- `lancamentos.html` v2026.12.16-a: opção "Única" (valor `once`) no select de frequência, depois de Anual; rótulo em `FLAB`; selo próprio. `nextAfter` devolve a própria data para `once`, então Lançar e Pular gravam a data em `launch_history`/`skip_history` e não avançam `next_date`. `unicaFeita(r)`: Única cuja `next_date` está no histórico. Cartão fica como registro ("Lançada em" / "Pulada em"), sem Lançar e Pular, com Editar; fora do aviso de vencimento. Reeditar a data (IPVA do ano seguinte) volta a valer, porque a data nova não está no histórico.
- `fluxo.html` v2026.12.16-b: no laço de recorrentes, `once` encerra de forma explícita após a primeira ocorrência; Única já feita é pulada. Data passada não entra (o filtro `d >= TODAY` que já existia).
- Testes (jsdom, nada gravado): casos de `claude/fluxo-recorrentes.md` levados para datas futuras (31/jan e 30/jan mensal, trimestral, semestral, 29/fev anual, controle do dia 10), mais diária e semanal: lista de eventos idêntica à da versão 16-a, com 1.200 dias de período. Única: futura aparece uma vez na data e baixa o piso; passada não aparece; lançada ou pulada sai; reeditada volta; fora do período não aparece. Tela de Recorrentes: select, nome escapado, lançar e pular gravam o histórico sem avançar a data. Parte A repetida: 28 conferências ok.

**Aberto**
- ~~Interruptor de ativo/inativo inexistente~~ e ~~banco recusando `once`~~: resolvidos no bloco acima.
- Defeito antigo achado, não corrigido (mudaria a saída das outras frequências): o laço de projeção não respeita `end_date` por ocorrência; só descarta a recorrente se ela já terminou antes de hoje. Recorrente que termina dentro do período continua projetada depois do fim.

## 2026-12-16 — Duet: piso de caixa no Fluxo de Caixa (parte A)

**Feito** (spec `claude/piso-de-caixa-e-eventos-unicos.md`, parte A; fora dos três gatilhos)
- `fluxo.html` v2026.12.16-a. Defeito corrigido: a projeção andava de 7 em 7 dias e somava a semana de uma vez; saída na segunda e entrada na sexta se anulavam e a semana saía verde. O alerta de negativo olhava o mesmo fechamento semanal. Agora `serieDiaria()` calcula o saldo de fim de cada dia, de hoje até o fim do período; o gráfico, o piso e o alerta saem dessa série.
- Piso: `acharPiso()` = menor saldo entre o saldo de agora e o fim de cada dia; empate fica com a data mais próxima. Caixa acima do gráfico com menor saldo e data, margem de segurança editável e disponível para aplicar (piso − margem, nunca negativo), mais o período. Linha tracejada no valor do piso e contorno na barra do trecho que o contém.
- Gráfico: barras continuam no fechamento do trecho, mas a cor vem do pior dia do trecho; tooltip mostra o pior dia. Último ponto agora é o último dia do período (antes os dias depois do último múltiplo de 7 ficavam de fora: 29 e 30 no período de 30 dias). A barra "Hoje" passa a incluir os eventos de hoje (antes a lista contava, o gráfico não).
- Alerta: `trechosNegativos()` lista trechos de dias seguidos com fim de dia negativo, com o menor saldo e a data.
- Saldos que não carregaram: a caixa diz isso e não mostra número (antes a projeção partia de zero sem avisar).
- `TODAY` passou a ser a data local (antes UTC: depois das 21h em São Paulo já era amanhã). `addDays` passou a usar meio-dia UTC.
- Margem guardada no `localStorage` (`jr_fluxo_margem`), por aparelho; padrão sugerido de 2.000. Não há tabela de preferências no banco; guardar entre aparelhos exigiria uma.
- Testes (jsdom, banco simulado, nada gravado): caso de aceitação da spec em três posições da semana (piso no dia da saída, alerta dispara, barra que fecha positiva sai vermelha), controle só com entradas (piso = saldo de hoje), margem guardada e editada, empate, evento de hoje, evento no último dia do período, débito e crédito no mesmo dia, saldos que não carregaram, período de 60 dias, corretora fora do total. 28 conferências ok; a versão anterior falha 16 delas (inclusive não dispara o alerta do caso de aceitação).

**Para o Claude (chat) revisar**
- `fluxo.html`: funções novas `serieDiaria`, `acharPiso`, `trechosNegativos`, `pontosSemanais`, `renderPiso` e o trecho de `loadFluxo` do gráfico e do alerta. Não mexi na geração de eventos (recorrentes, parcelas, faturas) nem em `efeitoEv`. A lista de eventos continua com o saldo corrido por evento (intradiário), como antes.

**Aberto**
- Parte B (frequência Única) em seguida.

## 2026-12-15/16 — Duet: ajustes da revisão de 15/12 da regra 7 (XSS no payee)

**Feito** (pedido em `claude/xss-no-payee.md`, seção "Revisão da implementação (15/dez)")
- Item 1, commit 3cbb721: `'use strict';` voltou a ser a primeira instrução do `<script>` do corpo em `contas.html`, `faturas.html`, `fluxo.html` e `importar-quicken.html` (o par esc/jsa e o comentário foram para logo depois). Conferido com o script da revisão: 0 linha antes da diretiva nos quatro. As outras sete telas não foram tocadas.
- Item 3, mesmo commit: `escMv` removida de `investimentos.html`; as três chamadas (memo do movimento, mensagem de erro, payee do caixa) usam `esc()`. Nenhuma ocorrência de `escMv` no arquivo.
- Item 4, commit c31da42, com o sim do Roberto (mudança de segurança): saída (b). `chart.umd.js` servido do próprio repositório, em `dashboard.html` e `fluxo.html`; nenhuma página carrega mais script de CDN. O arquivo é o `dist/chart.umd.js` do pacote oficial `chart.js@4.4.1` do npm (integridade do npm conferida; sha256 do arquivo começa com 74401d73). Não é byte a byte o do cdnjs, que reminifica (hash e tamanho diferentes).
- Versões: contas, faturas, importar-quicken, investimentos e dashboard v2026.12.15-a; fluxo v2026.12.15-b.
- Ramos apagados com o sim do Roberto (15/12): `escape-texto-do-banco`, `revisao-14-dez`, `jrfinancas-patch-1`; antes, conferido que o conteúdo de cada um já estava em `main`. `sessao-entre-abas` já não existia.
- Testes: jsdom com as cargas da spec e "Casa & Vídeo" nas cinco telas, inclusive o painel de movimentos de investimentos com memo e payee maliciosos: nenhum elemento injetado, sem mudança em relação à versão anterior. No ar (16/12, Chrome do Roberto): as seis telas tocadas abrem com o console limpo (captura conferida com uma mensagem de teste) e o modo estrito efetivo; gráficos do fluxo (1) e do dashboard (2) renderizam com o Chart.js do repositório; painel de movimentos mostra o memo como texto.
- Item 2, recontagem no Supabase (16/12) do teste de 14/12: `transactions` 0 (pelo id do lançamento de teste, por payee com a carga e pelo memo de teste), `payees` 0, `regras_fornecedor` 0 (em todas as colunas de texto). As três tabelas responderam com linhas no total, então o zero não é RLS devolvendo vazio. Nenhum dado alterado nesta sessão.

**Para o Claude (chat) revisar**
- Os dois commits acima (diff pequeno). Respostas da revisão já aplicadas: regra 7 não se aplica ao `auth.js`; gráficos do dashboard sem esc() nos rótulos, de propósito.

**Aberto**
- Nada desta tarefa.

## 2026-12-16 — Duet: Open Finance (Meu Pluggy), 1º passo, EM REVISÃO

**Feito** (ramo `open-finance`, commits 3c1ec2c e 9e7a6a2, sobre o main 724bdc4; **nada em main, nada no Supabase**)
- Desenho: `claude/open-finance-na-conciliacao.md` (14/12). Gatilho 3 do contrato (tabela nova, Edge Function pública, segredo de terceiro): espera a revisão do Claude do chat e o sim do Roberto.
- `open-finance-1-tabelas.sql` (só no ramo): `of_contas`, `of_staging`, `of_leituras`, nascidas fechadas (RLS, `jr_authenticated`, revoke de anon nas tabelas e sequências; authenticated só SELECT, mais UPDATE por coluna em `of_contas.conta_app`).
- `open-finance-2-funcao.ts` (só no ramo): Edge Function `sync-openfinance`. Segredos só em Supabase secrets. Confere `GET /items/{id}` (status UPDATED e `consentExpiresAt`) antes de ler; falha grava `of_leituras.ok=false` e responde 503. Usa `GET /v2/transactions` (cursor): a Pluggy diz que `/transactions` só funciona até 31/12/2026. Sinal pelo `type`; só POSTED. Trava de 60 min contra disparo repetido.
- `.github/workflows/openfinance.yml`: diário 8h30 SP, sem `--retry` (o curl repete em 503 e cairia na trava).
- `conciliacao.html` v2026.12.15-a: botão "Carregar do banco (Open Finance)"; mesmas `linhas` do CSV; motor de casamento intocado; recusa usar leitura com falha, conta zerada ou área vazia; aviso de vencimento a 30 dias.
- Testes: 28 casos da função (Node, Pluggy e banco simulados) e 20 da tela (jsdom), sem gravar nada.

**Para o Claude (chat) revisar**
- O ramo inteiro. Perguntas: grants e conferência do SQL; função pública com trava vs. token; janela de 90 dias até `lastUpdatedAt` e saldo da conta como saldo final quando não há `balance` por linha; baixa automática 1:1 só depois do mês em paralelo.

**Aberto**
- Passos do Roberto: cadastro no Meu Pluggy e autorização do Santander; depois os três segredos no Supabase.
- O SQL e o `.ts` não vão para main na publicação (o Pages serviria os dois); vão para o Supabase.

## 2026-12-16 — Duet: histórico do repositório reescrito (limpeza de dados pessoais)

**Feito** (aprovado pelo Roberto em 15/12, 22h55 de São Paulo; plano revisado pelo Claude do chat em `claude/reescrita-do-historico.md`)
- Reescrita única com git filter-repo, num só ramo (`main`; os outros quatro foram apagados em 15/12 com o sim do Roberto).
- Saiu de todas as versões: o retrato preenchido das recorrentes em `lancamentos.html`; as 3 primeiras versões de `dashboard.html` (14 a 16/04), trocadas por um arquivo-tampão; o patrimônio e o budget fixos do `dashboard.html`; os valores reais citados como exemplo em comentários de 10 arquivos (trocados por "[valor]" ou por texto equivalente); dois e-mails pessoais numa configuração antiga de `emails.html`.
- Autor dos commits: o e-mail pessoal foi trocado pelo endereço noreply do GitHub da conta, em todos os commits.
- Conferências antes do push forçado: varredura de credenciais (só a chave `anon`); zero ocorrência do que saiu em qualquer blob; árvore da ponta igual à do `main` limpo; diff de cada versão afetada limitado ao pretendido; topologia igual (mesmo número de commits, mesma ordem, mesmos pais, mesmas mensagens e datas). Depois do push, clone novo conferido de novo. Artefatos antigos do Pages apagados no Actions.
- Lista de substituições e cópia de segurança completa ficam fora do repositório, na pasta privada do canal do Duet.

**Para o Claude (chat) revisar**
- Desvio do plano: o "commit normal" que tiraria os valores do `main` antes da reescrita ficou redundante, porque a mesma lista foi aplicada a todas as versões, inclusive a ponta. A conferência da ponta passou a ser "árvore reescrita igual ao `main` limpo localmente".
- O filter-repo traduz identificadores abreviados citados nas mensagens de commit para os novos (um commit cita o do `auth.js`). Esperado.

**Aberto**
- Pedido ao suporte do GitHub para apagar os commits antigos: enviado em 16/12 (chamado aberto, prioridade normal). Os commits antigos ainda abrem pelo endereço antigo até o suporte agir. Depois disso: traduzir os identificadores citados neste arquivo e nos documentos do Claude pelo mapa da reescrita.
- O Roberto confere o Software Heritage à mão e decide pedir remoção lá e no Internet Archive.

**Cuidado**
- Todos os commits mudaram de identificador. Os identificadores citados nos blocos abaixo são os antigos até a tradução. Quem tinha clone tem de clonar de novo; `git pull` num clone antigo traz o histórico velho de volta, e um push a partir dele desfaz a limpeza.
- Se a opção de manter o e-mail privado não estiver ligada no GitHub da conta, commits novos feitos pelo site voltam a gravar o e-mail pessoal.

## 2026-12-14 — Duet: regra nº 7, texto do banco escapado (XSS no payee)

**Feito** (commit 1fba616; 11 telas; revisado pelo Claude no ramo `escape-texto-do-banco` 445373e e aprovado pelo Roberto sem ressalva)
- Critério da spec `claude/xss-no-payee.md`: todo texto que vem do banco (ou de arquivo/e-mail) e vai para innerHTML passa por `esc()`; argumento de onclick passa por `jsa()` (JSON dentro do atributo, escapado). Varridas as 13 telas; `fornecedores.html` e `index.html` já estavam certas; `auth.js` não foi tocado.
- Além da lista: ✎ do Histórico (JSON no atributo escapava só a aspa simples), sugestões de `pendentes_claude` em `emails.html` (a função `receber-lancamento` não pede chave), opções de categoria vindas da tabela, histórico de recorrentes puladas em `title`, onclick de `categorias.html` e `contas.html`, log de preços em `investimentos.html` (`esc3` sem uso saiu).
- Versões: `lancamentos.html` v2026.12.14-c; `financiamentos.html` e `investimentos.html` v2026.12.14-b; `categorias`, `conciliacao`, `contas`, `dashboard`, `emails`, `faturas`, `fluxo`, `importar-quicken` v2026.12.14-a.
- Testes: jsdom com banco simulado e as cargas da spec, "Casa & Vídeo" e aspas: versão anterior gerava 23 elementos injetados em 6 telas; a nova, zero em todas; valores dos onclick conferidos. Arquivos servidos no site conferidos por SHA-256.
- Teste no app no ar (14/12, Chrome do Roberto): lançamento de teste, de valor simbólico, em Saúde > Médicos no cartão, com o fornecedor igual à carga da spec. Histórico, Pendentes de comprovante do painel de IR e Faturas mostraram o texto literal; nenhum elemento injetado; título da aba inalterado; o ✎ abriu a edição com o nome exato. Lançamento e fornecedor de teste apagados em seguida (conferido: nenhum resto em transactions, payees e regras_fornecedor).
- A Conferência por subcategoria do IR mostra só subcategorias, não fornecedores; o fornecedor aparece no bloco de pendentes do mesmo painel.
- De passagem, para a tarefa do auth.js: uma aba nova abriu destravada sem PIN enquanto outra estava destravada. Os demais itens do teste (trava de 30 min, sair encerra as abas, fechar todas pede PIN) seguem abertos.

**Para o Claude (chat) revisar**
- Se a regra nº 7 deve ir também para os 2 innerHTML do `auth.js` (ficou fora porque outra tarefa mexia nele).
- Gráficos do `dashboard.html` não rodaram no teste (Chart.js de CDN); lá só mudou esc() em rótulo e mensagem de erro.
- Pedido do Roberto (14/12): avaliar se o ramo `escape-texto-do-banco` pode ser apagado. O conteúdo dele é igual ao que foi publicado em main (1fba616). Ele prefere que você decida, por ser tema técnico.

## 2026-12-14 — Duet: sessão do app entre abas (auth.js)

**Feito** (commit 55cc290, 15:47 UTC; só `auth.js`, v2026.12.14-b; aprovado pelo Roberto)
- Aba nova pega a sessão de uma aba já destravada (BroadcastChannel `jr_sessao`); renovação do refresh token serializada por `navigator.locks` e token novo avisado às outras abas (`nova`); sair numa aba encerra nas outras.
- A chave K passa a ficar também no sessionStorage da aba, para a renovação depois de trocar de tela regravar o `jr_rt`. Sessão de aba sem K (versão anterior) é descartada uma vez.
- Trava por inatividade (opção 2): `jr_ultimo_uso` no localStorage, marcado em pointerdown, keydown, wheel e touchstart; passou de 30 min, todas as abas esquecem a sessão e recarregam pedindo PIN ou Face ID. Sem logout: o `jr_rt` continua válido.
- Cabeçalho do arquivo: K descrito como segredo que não rotaciona; aviso de que o BroadcastChannel vale para a origem inteira.
- Testes: simulação em Node com servidor que rotaciona e detecta reuso (9 + 17 casos). Arquivo servido no site conferido por SHA-256.
- Teste no Chrome do Roberto (14/12, 23:40–23:55 UTC): aba nova entrou sem PIN três vezes, com a sessão de outra aba destravada; `jr_ultimo_uso` posto 31 min atrás fez as duas abas recarregarem na tela do PIN ao mesmo tempo, com `jr_rt` e `jr_k_pin` intactos (na primeira tentativa um uso real dentro do intervalo zerou a contagem, como deve); `sair()` numa aba apagou a sessão da outra. Não testado: fechar todas as abas e abrir uma nova (coberto na simulação).

**Histórico da revisão, para não ler errado a mensagem do commit**
- O ramo `sessao-entre-abas` tinha a opção 1 (e6cf9c7, 13/12) e a opção 2 (e1e1ff8, 14/12 15:31 UTC). O Roberto colou no canal às 15:45 UTC um parecer do Claude que aprovava e1e1ff8 com três ajustes.
- Os três ajustes (texto do cabeçalho sobre o K, `travou` só recarrega aba com sessão, comentário sobre o `postMessage` ir a todas as abas) entraram em 83ae97f às 15:46 e foram publicados em 55cc290 às 15:47 **sem nova revisão**. A mensagem "(revisado pelo Claude)" vale para e1e1ff8, não para esse último diff (e1e1ff8..55cc290, 25 linhas, só comentários e uma condição).
- O diff final foi revisto depois, na revisão de 14/12 que o Roberto colou às 16:17 UTC. Regra nova do contrato, seguida daqui em diante: "revisado pelo Claude" só depois da revisão, e toda publicação vai para este arquivo.

**Para o Claude (chat) revisar**
- Nada pendente do auth.js; a revisão das 16:17 UTC cobriu o arquivo publicado.

**Aberto**
- Fila: página restaurada do histórico (bfcache) guarda o `_refresh` antigo; se renovar, reusa token trocado e o Supabase derruba a sessão (e-mail e senha de novo). Reforço: no `pageshow` e no `visibilitychange`, quando não for travar, pedir a sessão às outras abas antes de renovar e usar a delas se vier diferente.
- Mensagem `saiu`: a outra aba esquece a sessão mas não recarrega, então o que já estava na tela continua à vista até navegar. Anterior a esta versão. Se quiser, recarregar como no `travou` (mudança de segurança: revisão do Claude e sim do Roberto).
- O ramo `sessao-entre-abas` pode ser apagado.

**Cuidado**
- Regra nº 6 do contrato: `jrfinancas.github.io` hospeda só o Finanças JR. Nenhum outro repositório da conta com Pages, nem página de teste: qualquer página nessa origem recebe a sessão de uma aba destravada pelo canal `jr_sessao`.
- A trava protege contra acesso físico, não contra script já rodando na página; o access token esquecido segue válido no servidor por até 1 h.

## 2026-12-14 — Duet: revisão de 14/12 (achados-de-14-dez.md)

**Feito** (commit a036e16; `lancamentos.html` v2026.12.14-b, `investimentos.html` v2026.12.14-a, `financiamentos.html` v2026.12.14-a; revisado pelo Claude do chat no ramo `revisao-14-dez` e aprovado pelo Roberto)
- Defeito 1, Conferência por subcategoria: em `bloco()`, `const avisa = l.naLista && !l.deduz` decide o fundo, o selo "⚠ está na lista do IRPF" e a cor do valor. Linhas de "Somando na dedução" ficam neutras; `caidas`, `orfas` e o alerta do topo não mudaram.
- Defeito 2: o slug chumbado `outros_cr_ditos` estava em `salvarCupom` (cupom de juros), não no resgate. Agora `slugSub(categoria, rótulo)` lê `categorias` e casa pelo rótulo; o slug na tabela é `outros_creditos`. Zero linhas, erro, ambiguidade ou subcategoria inativa devolvem null e o cupom não grava nada (nem movimento, nem caixa). `addMonths` morto removido de `investimentos.html` e `financiamentos.html`.
- Pergunta c) do Claude: em `savePayslip`, a correção automática da 1ª parcela do 13º pega o lançamento MAIS RECENTE com o mesmo valor (a lista vem em ordem de data crescente). Com mais de um candidato, a confirmação lista as datas e diz qual será alterado. O espelho (adiantamento lançado como 13º) usa o mesmo candidato e segue sem alterar nada.
- Respostas a) e b), conferidas no banco: os 30 lançamentos do lote de slugs de 13/12 são todos de 2026 (nenhum de ano já declarado, nenhum dedutível). O lote pegou as 2 linhas com `outros_cr_ditos`; hoje há zero em `transactions`, `recorrentes` e `payees`. Nenhum dado alterado nesta sessão.
- Testes: sintaxe dos três arquivos e 19 casos com mocks (bloco, slugSub, savePayslip), sem gravar no banco. Arquivos em `main` conferidos por SHA-256.

**Para o Claude (chat) revisar**
- Nada além do que ele já revisou no ramo.

**Aberto**
- `addDays` e `addYears` também estão definidas e nunca chamadas em `investimentos.html` e `financiamentos.html`. Código morto, não removido.
- Os ramos `revisao-14-dez` e `jrfinancas-patch-1` podem ser apagados.
- Próximo lote em dado: registrar aqui o ano dos lançamentos atingidos (pedido do Claude do chat).

## 2026-12-13 (fim da tarde) — Duet: bugs do 13º e recorrentes no fluxo

**Feito** (commit 697976e; `lancamentos.html` v2026.12.13-f, `fluxo.html` v2026.12.13-b; revisado pelo Claude do chat no ramo `jrfinancas-patch-1` e aprovado pelo Roberto)
- `claude/13o-no-painel-de-ir.md`, bug 1: `savePayslip` valida o adiantamento pela subcategoria, não só pela categoria. 1ª parcela do 13º achada como `salario_bruto` com o mesmo valor: a tela avisa do efeito no IR e oferece passar para `13_salario` (PATCH com `is_deductible` recalculado e memo "subcategoria corrigida pelo app (1ª parcela do 13º)"). 13º com outro valor tem mensagem própria. Espelho: adiantamento salarial achado como `13_salario` avisa que já está lançado na subcategoria trocada, para não lançar de novo.
- Bug 2: no painel de IR, a linha "13º bruto" mostra em quantas linhas o 13º está lançado. Com uma linha só, aviso condicional (13º em parcela única é legal): "Se a sua empresa paga em duas parcelas, confira se a outra não foi lançada como Salário Bruto."
- `claude/fluxo-recorrentes.md`: mensal, trimestral, semestral e anual calculados a partir da data base (`somaMeses` + `PASSO_MES`), sem arrastar o deslocamento do dia 31; diário e semanal também a partir da base. `addMonths` e `addYears` removidas do `fluxo.html`. `efeitoEv`: transferência conta como saída quando `_opContas` não carregou ou veio vazia (RLS devolve lista vazia com HTTP 200), com aviso na linha.
- Testes: 8 casos de aceitação do fluxo e 9 cenários da validação do 13º, com mocks, sem gravar no banco. Versões no ar conferidas por hash.

**Para o Claude (chat) revisar**
- Nada novo além do que ele já revisou no ramo; os quatro ajustes pedidos entraram como especificado.

**Aberto**
- Bug 3 (previdência privada do 13º): esperar o holerite real de dezembro, como a especificação pede.
- `addMonths` com o mesmo defeito ainda existe em `financiamentos.html` e `investimentos.html`, definida e nunca chamada. Código morto, sem bug ativo: remover quando mexer nesses arquivos.
- O ramo `jrfinancas-patch-1` ficou no GitHub; pode ser apagado.

## 2026-12-13 (tarde) — Duet: transferência entre contas

**Feito** (commit 7256aa4; `lancamentos.html` v2026.12.13-e, `fluxo.html` v2026.12.13-a; aprovado pelo Roberto)
- A transferência já existia (aba Normal ⇄, Conciliação, câmbio Wise). Ajustes: sem parcelas na transferência; origem igual ao destino é recusada; "Transferência" não entra mais em `payees`.
- Histórico: pernas de transferência com tag ⇄; filtro Tipo ganhou "Transferências"; Despesas e Receitas excluem `category=transferencia`.
- Pernas ligadas: `pernaDaTransferencia(t)` acha a outra perna por id±99999 (mesma data e valor, tipo oposto) ou pelo mesmo `group_id` com exatamente uma perna oposta em outra conta. Apagar pergunta se remove as duas ou só esta; editar valor/data pergunta se aplica na outra.
- **Pernas soltas são de propósito**: o Roberto lançou transferências de uma perna só para fechar conciliação (sobretudo investimentos, com saldos já carregados). Conferido: nenhuma delas tem par pela regra acima, então nada automático mexe nelas. Não "consertar" pernas soltas.
- Transferência recorrente: `recorrentes.type` aceita `transfer`, coluna nova `account_dest` (constraint `recorrentes_transfer_dest`: destino obrigatório e diferente da origem). Cartão não entra nem como origem nem como destino. Lançar grava as duas pernas (saída id=gid, entrada id=gid+99999), categoria `transferencia`, fora de receita, despesa e IR. Testado no banco com inserção desfeita; anon sem privilégio; RLS ligado.
- Privacidade: `lancamentos.html` tinha, desde jul/2026, um retrato em HTML da lista de recorrentes com nomes e valores. Removido (a lista vem do banco). O histórico do git ainda guarda o retrato; reescrever o histórico é decisão do Roberto.

**Para o Claude (chat) revisar** (`fluxo.html`, contexto dele)
- `efeitoEv(e)`: transferência recorrente só muda o saldo projetado pela parte que entra ou sai de `opContas` (conta corrente → carteira não muda; conta corrente → investimento cai). A lista mostra "não muda o saldo".
- Seguem abertos: `addMonths` com `setMonth`; trimestral e semestral não projetados; despesa recorrente em conta de investimento abate do total operacional.

**Aberto**
- Conciliação: escolher no modal Lançar entre transferência com duas pernas e ajuste de uma perna (já anotado na conversa de conciliação do chat).

## 2026-12-13 (tarde) — Duet: fornecedor criado pela Conciliação

**Feito** (só dados, sem código; aprovado pelo Roberto)
- 25 receitas de rendimento automático da conta corrente Santander (jun–nov/2026) estavam com o fornecedor "Remuneracao aplicacao automatica", que é a descrição do extrato. Passaram para "Banco Santander Brasil S.A.", grafia já usada no resto do histórico. Categoria e subcategoria não mudaram. O cadastro em `payees` foi renomeado para o mesmo nome. Lista de ids guardada fora do repositório para desfazer.

**Para o Claude (chat) revisar** (`conciliacao.html`, contexto dele)
- Em `abrirLancar`, `lcDesc` = `achaPayee(bl.desc) || bl.desc`: quando nenhum fornecedor parecido é achado, a descrição do extrato vira fornecedor novo. Sugestão a decidir: deixar o campo vazio e mostrar a descrição como dica, ou mapear descrições conhecidas do banco (tarifa, rendimento, IOF) para o nome do banco da conta. Não mexi.

## 2026-12-13 (tarde) — Duet: bugs B1–B5

**Situação dos cinco bugs da lista**
- B1 (dia de fechamento/vencimento do cartão não salvava em `contas.html`): já resolvido antes; colunas existem e os três cartões têm os dois dias gravados. A edição do cartão Santander Unique Visa preenche o formulário sem erro.
- B2 (parcela com data no dia 1): já resolvido; `dataParcela()` em `lancamentos.html` e `emails.html`. Nenhum grupo parcelado do histórico com dia trocado.
- B3 (recorrente Dividido sem subcategoria): **corrigido agora**. Causa: slugs de subcategoria da versão antiga, com cada letra acentuada trocada por `_` (`condom_nio`, `g_s`, `_gua`, `taxas_banc_rias`...). O select não os reconhece e mostra "—"; lançar a recorrente copiava o slug errado para `transactions`. Também em `payees` (o autocomplete preenchia uma subcategoria que o select descartava).
- B4 (pagamento de fatura como taxa bancária): já resolvido; `faturas.html` grava `type transfer`, `category transferencia`, `is_fatura_payment`. Nenhum pagamento de fatura em `taxas-bancarias` no histórico.
- B5 (valor da fatura no fluxo): já atendido pelo `fluxo.html` (projeta a fatura somando os lançamentos do ciclo, desde 6/dez). O código antigo do B5 em `faturas.html` foi **removido**: ao pagar, trocava o valor da primeira recorrente cujo nome contivesse o nome do cartão pelo valor pago.

**Feito** (commit 19801c7)
- `lancamentos.html` v2026.12.13-c: `SUB_LEGADO` (montado em `carregaCatTab`, a partir dos rótulos da tabela), `subValida()` e `rotuloSub()`. Usados ao mostrar o cartão da recorrente (`recCatTxt`, agora com categoria e subcategoria, inclusive no Dividido), ao editar (`editRec`, `addRecSLine`), no modal de lançar e em `doLaunchRec` (grava o slug da tabela).
- `lancamentos.html`: `recSAcct` (conta do recorrente Dividido) entra em `montaSelectsConta`; estava chumbado no HTML só com cartões Santander/Porto e a conta corrente Santander.
- `faturas.html` v2026.12.13-b: removido o PATCH antigo em `recorrentes`.
- Correção de dados em lote, com aprovação explícita do Roberto: subcategorias no formato antigo trocadas pelo slug da tabela em 30 lançamentos, 7 recorrentes e 90 fornecedores (`payees`); 3 fornecedores de saúde numa subcategoria que não existe mais receberam a escolhida pelo Roberto; 1 pagamento de fatura com categoria vazia passou a `transferencia`. Nenhuma marca de dedutível mudou (conferido recalculando). Conferido relendo as tabelas: zero subcategorias fora de `categorias` em `transactions`, `recorrentes` e `payees`.

**Aberto**
- `upsertPayee` (merge-duplicates) continua sobrescrevendo a categoria do cadastro com o último uso; agora grava slug válido porque vem do select.
- `fluxo.html` (contexto do Claude): `addMonths` usa `setMonth` (dia 31 rola para o mês seguinte) e a projeção de recorrentes não repete frequência trimestral nem semestral. Não mexi.
- Pagamento de fatura e tarifas do mesmo banco usam o mesmo fornecedor (razão social); o cadastro do fornecedor fica em taxa bancária. Não causa erro hoje porque o pagamento é gravado pela tela de faturas com categoria fixa.

**Cuidado**
- Subcategoria nova ou renomeada na tela Categorias muda o mapa `SUB_LEGADO` só para slugs antigos; slug que não for reconhecido é gravado como veio (não inventa).

## 2026-12-13 (noite) — Duet

**Feito** (`lancamentos.html` → `v2026.12.13-b`, commit ed6ee88; tela de holerite e painel de IR)
- Teste da tela de holerite com dois holerites fictícios (mensal e 2ª parcela do 13º) enviados à `analyze-receipt`, sem gravar nada: leitura e líquido corretos nos dois.
- Adiantamento deixou de virar despesa. Era gravado em `outras-despesas/taxas`, mas o adiantamento do dia 15 (e a 1ª parcela do 13º) já entra como receita quando cai na conta: o mesmo dinheiro contava duas vezes. Agora a linha "Adiantamento Salarial" ou "Adiantamento 13°" abate a maior linha de Salário Bruto ou 13° Salário (função pura `montaHolerite`), e a nota do lançamento diz que é líquido de adiantamento. Antes de gravar, a tela procura o adiantamento como receita de salário no ano e pede confirmação se não achar.
- 13º com tratamento próprio, conforme o informe de rendimentos (IN RFB 2.060/2021): Quadro 5, linha 01 = 13º líquido (bruto menos INSS do 13º), linha 02 = IRRF do 13º. Subcategorias novas em `categorias`: `impostos/inss_13` e `impostos/ir_13` (dedutivel false). No painel de IR, 13º, INSS do 13º e IRRF do 13º saem dos rendimentos do ano, da dedução de INSS e do IRRF do ajuste, e aparecem num bloco "13º salário · tributação exclusiva (Quadro 5)". O CSV do IR marca essas linhas como "13º (exclusiva)". Constantes `EXCL_13` e `NAO_DEDUZ_NUNCA` no código.
- Holerite só de 13º: data sugerida passa a ser o dia útil até 20 do mês, e o rótulo vira "Holerite 13º Mês/aa".
- O memo de cada lançamento do holerite guarda o nome original da linha no holerite quando ele difere do rótulo da tela.
- Dado corrigido com aprovação do Roberto: holerite de out/2026 tinha o adiantamento gravado como despesa. A linha de despesa foi apagada e o bruto ficou líquido do adiantamento (cópia das linhas originais guardada fora do repositório).

- Nome da empresa no holerite: a Edge Function `analyze-receipt` passou para v24 e, no tipo `payslip`, devolve `employer` (razão social do cabeçalho, sem CNPJ). A tela (`lancamentos v2026.12.13-d`) preenche o campo Empresa com ele; se só a grafia difere de um fornecedor existente (mesma `chaveNome`), usa o nome existente. Testado com holerite fictício. Os outros prompts da função não mudaram.

**Para o Claude (chat) revisar**
- Painel de IR e regra do IR são contexto do chat: conferir o bloco do 13º e atualizar `regra-do-ir.md` (13º em tributação exclusiva; a contagem de INSS no ano deixa de incluir o do 13º).
- O prompt da Edge Function `analyze-receipt` ainda cita slugs antigos de categoria. Inofensivo: a tela ignora a categoria da IA e mapeia pelo rótulo (`PSMATCH`).

**Aberto**
- Leitura do nome da empresa (v24) e a tela de holerite só foram testadas com holerite fictício; o Roberto confere no próximo holerite real e avisa se algo sair errado.
- Painel de IR não foi aberto no ar depois da publicação (precisa do desbloqueio do Roberto); código conferido por `node --check` e testes da `montaHolerite` fora da tela.
- Holerites anteriores a outubro já estavam consistentes (julho lançado à mão, líquido do adiantamento).

## 2026-12-13 (tarde) — Duet

**Feito**
- Auditoria de segurança das tabelas que a tela Fornecedores usa (`payees`, `transactions`, `recorrentes`, `regras_fornecedor`, `categorias`), item 2 da fila da divisão de trabalho. As cinco já estavam corretas: RLS ligado, uma policy para `authenticated`, nenhum privilégio de tabela ou coluna para `anon`; leitura com a chave anon (XHR) devolve 401. Cadastro de usuários novos segue desligado.
- Fora dessas tabelas havia três desvios da regra "anon sem privilégio nenhum". Corrigidos com aprovação do Roberto:
  - `revoke all on all sequences in schema public from anon;` (o anon ainda tinha uso de 4 sequências)
  - `alter default privileges for role postgres in schema public revoke all on tables / sequences / functions from anon;` (era a origem de "tabela nova nasce aberta")
  - `revoke execute on function public.update_updated_at() from anon, public;` (função de gatilho; `authenticated` mantém)
- Conferido depois, por consulta: 0 sequências com privilégio para `anon`, 0 funções executáveis por `anon`, 0 grants de tabela para `anon`; `authenticated` mantém as 11 sequências.

**Aberto**
- As default privileges do papel `supabase_admin` ainda dão privilégio a `anon` (tabelas, funções, sequências). O papel `postgres` não pode alterá-las. Tabela criada pelo SQL Editor pertence a `postgres` e já nasce sem `anon`, mas a migração de tabela nova continua levando o `revoke all ... from anon` por garantia.
- `authenticated` tem TRUNCATE, REFERENCES e TRIGGER em 17 tabelas, além dos quatro da regra. A API não expõe esses três; decidido deixar como está.
- `categorias` tem a policy com nome `categorias_auth` (as outras usam `jr_authenticated`). Só o nome difere.

## 2026-12-13 — Duet

**Feito**
- Regras de subcategoria por fornecedor. Uma regra diz que lançamento NOVO daquele fornecedor nasce com aquela categoria e subcategoria (ex.: academia, nutricionista). Ela só pré-preenche o formulário; o Roberto pode trocar antes de gravar.
- Decisão do Roberto (13/dez): vale só para lançamentos novos. O histórico NÃO foi alterado, e nenhuma dedução de IR de ano anterior mudou.
- Supabase: tabela `regras_fornecedor` (id, fornecedor, chave única, categoria, subcategoria, ativo, origem, criado_em, atualizado_em). Nasceu fechada: RLS ligado, policy `jr_authenticated`, `revoke all` de `anon`, grants só para `authenticated` e `service_role`. Conferido em `pg_tables`, `pg_policy` e `role_table_grants`; leitura com a chave anon devolve 401.
- `regras.js` (novo): ÚNICA cópia do casamento (`JRRegras.chave`, `JRRegras.para`). Chave = nome sem "(n/m)", sem acento, sem pontuação e sem espaço, em minúsculas; igualdade exata, sem "parecido".
- Onde aplica: `lancamentos.html` (aba Normal e recorrente nova; edição não), `emails.html` (sugestão da IA e pendentes do Claude), `conciliacao.html` (Lançar; ignora a regra se a categoria for do outro lado, despesa ou receita).
- `fornecedores.html`: seção "Regras de subcategoria" (criar, editar, desligar, apagar) com aba Sugestões: fornecedor usado desde 2025, com 3 ou mais lançamentos e 90% ou mais numa mesma subcategoria ativa. Ao unificar, a regra da grafia que sai passa para o nome que fica, e o Desfazer devolve.

**Arquivos**
- `regras.js` v2026.12.13-a (novo)
- `lancamentos.html`, `emails.html`, `conciliacao.html`, `fornecedores.html` v2026.12.13-a
- Supabase: tabela `regras_fornecedor`

**Aberto**
- Nenhuma regra foi ligada: a escolha das sugestões é do Roberto, na tela Fornecedores.
- `upsertPayee` em `lancamentos.html` usa merge-duplicates: sobrescreve a categoria do cadastro com o último uso e volta `use_count` para 1. Não mexi; a regra agora vence esse "último uso" quando existe.

**Cuidado**
- `conciliacao.html` é contexto do Claude: tocado só no campo `lcDesc` (onchange), na nota `lcRegra`, em `abrirLancar` (chama `lcAplicaRegra`), na função nova `lcAplicaRegra` e no `protege`. Vale a revisão.
- `lancamentos.html` (de ninguém): `aplicaRegra` nova, ganchos no autocomplete de `nPay`/`recName`, em `fillNormal` e nas limpezas.
- Regra nova de casamento ou de normalização vai em `regras.js`, nunca copiada para dentro das telas.

## 2026-12-12 — Duet

**Feito**
- Keep-alive do banco: Edge Function pública `keep-alive` no Supabase + workflow `.github/workflows/keep-alive.yml` (todo dia 11h UTC, com `workflow_dispatch`). Função testada na publicação; resposta ok.
- Lançamentos vindos do Claude: tabela `pendentes_claude` (RLS ligado, policy `jr_authenticated`, `revoke all` de `anon`, grants só para `authenticated`) e Edge Function `receber-lancamento` (sem JWT; só grava em `pendentes_claude`, valida o corpo e rejeita lista vazia). O Roberto aprova cada pendente na tela de E-mails; o aprovado leva "via Claude" no memo.
- `emails.html`: bloco de pendentes do Claude; a sugestão de fornecedor usa a grafia mais usada do cadastro (`payees` + histórico de `transactions`), avisa quando o nome é só parecido com um existente e registra fornecedor novo em `payees`.
- `fornecedores.html` (novo, bloco Configuração do Início): agrupa grafias parecidas de fornecedor; o Roberto escolhe o nome que fica e unifica. Log de desfazer em `localStorage` (`jr_unif_log_v1`), só no mesmo navegador.
- `lancamentos.html`: aba Holerite ganhou o campo "Empresa"; os lançamentos do holerite gravam a empresa como fornecedor e "Holerite Mês/aa" na observação. Lembra a última empresa em `localStorage` (`jr_ps_empresa`).
- `faturas.html`: pagamento de fatura grava como fornecedor a razão social do banco emissor do cartão (mapa `BANCO_RAZAO`, pelo campo `contas.banco`) e observação "Pagamento fatura <cartão>, ref. <Mês/aa>".
- `investimentos.html`: aplicação grava como fornecedor a razão social do banco da conta de origem (mesmo mapa) e observação "Aplicação - <ativo>". `pedeExcluirMov` passou a achar a saída de caixa também pela observação nova.
- Correções de dado em lote, todas com aprovação explícita do Roberto: fornecedor dos holerites antigos trocado pela empresa; fornecedor e observação dos pagamentos de fatura e das aplicações antigas trocados para o novo padrão (notas de conciliação mantidas no fim da observação); um recorrente novo cadastrado a pedido dele.

**Arquivos**
- `emails.html` v2026.12.12-b
- `fornecedores.html` v2026.12.12-a, `index.html` v2026.12.12-a (bloco novo)
- `lancamentos.html` v2026.12.12-a
- `faturas.html` v2026.12.13-a
- `investimentos.html` v2026.12.13-a
- `.github/workflows/keep-alive.yml`
- Supabase: tabela `pendentes_claude`, Edge Functions `keep-alive` e `receber-lancamento`

**Aberto**
- Conferir RLS e grants da tabela `payees` (anterior a 12/dez, nunca auditada).
- `BANCO_RAZAO` está repetido em `faturas.html` e `investimentos.html`; banco novo precisa entrar nos dois (ou virar campo em `contas`).
- Resgate, juros e IR de investimento ainda gravam "Resgate — <ativo>", "Juros — <ativo>" etc. como fornecedor; não foi pedido mudar.
- Holerite: categorias de desconto depois da Edge Function v13 continuam sem teste com dezembro/13º.
- Mercado Livre e Amazon: e-mails seguem sem extrair valor.

**Cuidado**
- `fornecedores.html` escreve em `transactions`, `recorrentes` e `payees` em lote; o desfazer depende do `localStorage` do navegador que unificou.
- `investimentos.html` (contexto do Claude) foi tocado só em `salvarAplicacao`, `razaoBanco`/`BANCO_RAZAO`, no select de `contas` (agora traz `banco`) e no filtro de `pedeExcluirMov`. Vale a revisão.
- `receber-lancamento` é pública por desenho: só insere em `pendentes_claude`, e nada entra em `transactions` sem aprovação na tela.
