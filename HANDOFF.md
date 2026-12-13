# HANDOFF — relatório do Duet

Mais recente em cima. Repositório público: nada de valores, contas, contratos ou dados financeiros aqui.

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
