-- ============================================================
-- Finanças JR · tabelas do Open Finance · v2026.12.18-a
--
-- Fase 2 (claude/open-finance-fase-2.md, 17/12): marca de conta parada
-- (of_contas.inativa, item 4), final do número para distinguir as três
-- contas de mesmo nome (item 9), data de início da autorização gravada a
-- cada leitura (of_leituras.autorizacao_desde, item 3) e conferência que
-- olha também PUBLIC e as sequências (item 10).
--
-- Desenho: claude/open-finance-na-conciliacao.md (14/12). Primeiro passo:
-- o extrato do banco chega pela Pluggy (Pluggy Passport) numa área de espera.
-- NADA aqui vai para `transactions`: a Conciliação lê a área de espera
-- como leria um CSV, e quem casa ou lança é você.
--
--   of_contas   uma linha por conta que a Pluggy devolve (e a conta do app
--               que corresponde a ela, escolhida por você na Conciliação)
--   of_staging  as transações do banco, uma por id da Pluggy (idempotente)
--   of_leituras uma linha por execução da leitura diária: deu certo ou não,
--               por quê, quando vence a autorização. É a "marca de erro".
--
-- Quem grava: só a função sync-openfinance, com service_role.
-- Quem lê: o app, com authenticated. anon: nada (regras 1 e 2 do contrato).
--
-- ATENÇÃO: o SQL Editor vai abrir o aviso "Potential issue detected"
-- por causa do REVOKE. É esperado: confirme. Depois rode a PARTE 2
-- e confira o resultado; "rodou sem erro" não vale como prova.
-- ============================================================

-- PARTE 1 · criação --------------------------------------------------
create table if not exists public.of_contas (
  account_id          text        primary key,          -- id da conta na Pluggy
  item_id             text        not null,
  tipo                text,                             -- BANK / CREDIT
  subtipo             text,                             -- CHECKING_ACCOUNT, SAVINGS_ACCOUNT, CREDIT_CARD...
  nome                text,                             -- nome que o banco dá
  moeda               text,
  saldo               numeric(14,2),                    -- saldo informado pelo banco na leitura
  saldo_em            timestamptz,                      -- quando a leitura trouxe esse saldo
  conta_app           text,                             -- contas.id do app (escolhido na Conciliação)
  final               text,                             -- últimos dígitos do número da conta (as três contas do banco têm o mesmo nome)
  inativa             boolean     not null default false, -- conta parada conhecida: vazia não acende o alarme, ENQUANTO o saldo for zero
  atualizado_em       timestamptz not null default now()
);

create table if not exists public.of_staging (
  id                  bigint generated always as identity primary key,
  tx_id               text        not null unique,      -- id da transação na Pluggy
  account_id          text        not null,
  item_id             text        not null,
  data                date        not null,
  valor               numeric(14,2) not null,           -- já com sinal: saída negativa, entrada positiva
  tipo                text        not null check (tipo in ('DEBIT','CREDIT')),
  descricao           text,
  descricao_bruta     text,
  saldo               numeric(14,2),                    -- saldo após a transação, se o banco trouxer
  moeda               text,
  categoria_banco     text,                             -- categoria da Pluggy, só informativa
  lido_em             timestamptz not null default now()
);

create index if not exists of_staging_conta_data_idx on public.of_staging (account_id, data);

create table if not exists public.of_leituras (
  id                  bigint generated always as identity primary key,
  em                  timestamptz not null default now(),
  ok                  boolean     not null,
  item_id             text,
  item_status         text,                             -- UPDATED, UPDATING, LOGIN_ERROR, OUTDATED...
  erro_codigo         text,                             -- ex.: USER_AUTHORIZATION_EXPIRED
  motivo              text,                             -- frase curta para a tela
  consent_expira_em   timestamptz,                      -- consentExpiresAt do item
  item_atualizado_em  timestamptz,                      -- lastUpdatedAt do item
  contas              integer,
  transacoes          integer,                          -- lidas nesta execução (todas as contas)
  zeradas             text,                             -- account_id das contas que voltaram com zero
  autorizacao_desde   date,                             -- início da autorização em vigor (âncora do aviso de 11 meses)
  versao              text
);

create index if not exists of_leituras_em_idx on public.of_leituras (em desc);

alter table public.of_contas   add column if not exists final text;
alter table public.of_contas   add column if not exists inativa boolean not null default false;
alter table public.of_leituras add column if not exists autorizacao_desde date;

alter table public.of_contas   enable row level security;
alter table public.of_staging  enable row level security;
alter table public.of_leituras enable row level security;

do $$
declare t text;
begin
  foreach t in array array['of_contas','of_staging','of_leituras'] loop
    if not exists (select 1 from pg_policies
                   where schemaname = 'public' and tablename = t
                     and policyname = 'jr_authenticated') then
      execute format('create policy jr_authenticated on public.%I
                        for all to authenticated using (true) with check (true)', t);
    end if;
  end loop;
end $$;

revoke all on public.of_contas, public.of_staging, public.of_leituras from anon, public;   -- OBRIGATÓRIO
revoke all on sequence public.of_staging_id_seq, public.of_leituras_id_seq from anon, public;

-- O app só lê, e escolhe a conta do app em of_contas.conta_app.
-- Quem escreve o resto é a função, com service_role.
-- Os privilégios padrão do Supabase dão tudo a authenticated em tabela nova:
-- tira primeiro, para o "só lê" valer de fato (e a PARTE 2 conferir isso).
revoke all on public.of_contas, public.of_staging, public.of_leituras from authenticated;
revoke all on sequence public.of_staging_id_seq, public.of_leituras_id_seq from authenticated;
grant select on public.of_staging, public.of_leituras to authenticated;
grant select on public.of_contas to authenticated;
grant update (conta_app) on public.of_contas to authenticated;   -- só a escolha da conta do app
grant select, insert, update, delete on public.of_contas, public.of_staging, public.of_leituras to service_role;
grant usage, select on sequence public.of_staging_id_seq, public.of_leituras_id_seq to service_role;


-- PARTE 2 · conferência (só leitura) --------------------------------
-- Esperado, nas 3 linhas: rls = true · priv_anon = 0 · priv_public = 0 · policies = 1
-- priv_auth: SELECT nas três (o UPDATE de of_contas é por coluna e aparece em
-- information_schema.column_privileges: só conta_app)
-- Pelo catálogo (aclexplode) e não pelo information_schema, que só mostra
-- grants que o usuário do SQL Editor pode ver. grantee 0 = PUBLIC.
select t.tabela,
  (select relrowsecurity from pg_class where oid = ('public.'||t.tabela)::regclass) as rls,
  (select count(*) from pg_class c, aclexplode(c.relacl) a
    where c.oid = ('public.'||t.tabela)::regclass and a.grantee = 'anon'::regrole)     as priv_anon,
  (select count(*) from pg_class c, aclexplode(c.relacl) a
    where c.oid = ('public.'||t.tabela)::regclass and a.grantee = 0)                     as priv_public,
  (select string_agg(privilege_type, ',' order by privilege_type) from information_schema.role_table_grants g
    where g.table_schema='public' and g.table_name=t.tabela and g.grantee='authenticated') as priv_auth,
  (select count(*) from pg_policies p where p.schemaname='public' and p.tablename=t.tabela) as policies
from (values ('of_contas'),('of_staging'),('of_leituras')) as t(tabela);
-- Sequências: esperado zero linhas (nem anon nem PUBLIC)
select c.relname as sequencia, a.privilege_type,
       case when a.grantee = 0 then 'PUBLIC' else a.grantee::regrole::text end as quem
  from pg_class c, aclexplode(c.relacl) a
 where c.relkind = 'S' and c.relname in ('of_staging_id_seq','of_leituras_id_seq')
   and (a.grantee = 0 or a.grantee = 'anon'::regrole);
-- E pelo lado de fora: GET /rest/v1/of_staging só com a chave anon tem de dar 401
-- (por XHR, não fetch, porque o auth.js reescreve o fetch com o token da sessão).


-- PARTE 4 · depois da primeira leitura (rodar no SQL Editor, não aqui) ----
-- A primeira leitura cria as linhas de of_contas. Então, no SQL Editor,
-- com os finais de conta que só o banco tem (nunca neste repositório, que é
-- público):
--   update public.of_contas set inativa = true  where final = '<final da poupança parada>';
--   update public.of_contas set conta_app = '<id da conta corrente do app>' where final = '<final da corrente>';
--   update public.of_contas set conta_app = 'poupanca-santander'             where final = '<final da poupança em uso>';
-- A poupança do app é do tipo investimento: fica fora do total operacional
-- e da projeção do Fluxo de Caixa. É de propósito; não "corrigir".


-- PARTE 3 · desfazer (só se quiser desistir) -------------------------
-- drop table if exists public.of_staging;
-- drop table if exists public.of_contas;
-- drop table if exists public.of_leituras;
