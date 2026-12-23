-- ============================================================
-- Finanças JR · Open Finance · FASE B (faturas de cartão) · v2026.12.23-a
--
-- Especificação: claude/open-finance-fase-b-faturas.md (19/12, revisão 22/12).
-- Gatilho 3 do contrato (mudança no banco): só roda com o sim do Roberto,
-- e o efeito é conferido pela PARTE 2, não pela ausência de erro.
--
-- 6.1  of_staging ganha colunas opcionais, preenchidas só em transação de
--      cartão. Coluna nova herda os privilégios da tabela (já fechada):
--      nenhum grant novo.
--      Além das cinco da especificação, `operacao` (operationType da Pluggy):
--      é ela que separa o pagamento da fatura (PAGAMENTO_FATURA) do estorno
--      (ESTORNO), conforme a sondagem de 22/12.
-- 6.2  of_faturas: uma linha por fatura de cartão. Nasce fechada, na mesma
--      execução: RLS, política jr_authenticated, revoke de anon/PUBLIC/
--      authenticated, select para authenticated, escrita só service_role.
--
-- ATENÇÃO: o SQL Editor abre o aviso "Potential issue detected" por causa
-- do REVOKE. É esperado: confirme. Depois rode a PARTE 2.
-- ============================================================

-- PARTE 1 · mudança ---------------------------------------------------
-- Numa transação só (revisão de 23/12): a tabela nova nunca existe, nem por
-- um instante, com os privilégios padrão; se algo falhar, nada fica.
begin;

alter table public.of_staging add column if not exists fatura_id      text;  -- billId da Pluggy
alter table public.of_staging add column if not exists parcela_num    integer;
alter table public.of_staging add column if not exists parcelas_total integer;
alter table public.of_staging add column if not exists data_compra    date;  -- purchaseDate (só nas parceladas)
alter table public.of_staging add column if not exists cartao_final   text;  -- 4 últimos dígitos do cartão (titular, adicional ou virtual)
alter table public.of_staging add column if not exists operacao       text;  -- operationType: PAGAMENTO, ESTORNO, PAGAMENTO_FATURA, TARIFA...

create index if not exists of_staging_fatura_idx on public.of_staging (fatura_id);

create table if not exists public.of_faturas (
  fatura_id    text        primary key,              -- id da fatura na Pluggy (billId)
  account_id   text        not null,                 -- conta de cartão na Pluggy
  item_id      text        not null,
  fechamento   date,                                 -- billClosingDate
  vencimento   date,                                 -- dueDate
  total        numeric(14,2),                        -- totalAmount (informativo: não é a soma das compras, ver sondagem 22/12)
  minimo       numeric(14,2),                        -- minimumPaymentAmount
  encargos     numeric(14,2),                        -- soma de financeCharges
  pagamentos   numeric(14,2),                        -- soma de payments
  moeda        text,
  lido_em      timestamptz not null default now()
);
create index if not exists of_faturas_conta_idx on public.of_faturas (account_id, fechamento);

alter table public.of_faturas enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'of_faturas'
                   and policyname = 'jr_authenticated') then
    create policy jr_authenticated on public.of_faturas for all to authenticated using (true) with check (true);
  end if;
end $$;

revoke all on public.of_faturas from anon, public;          -- OBRIGATÓRIO
revoke all on public.of_faturas from authenticated;         -- tira o privilégio padrão; o app só lê
grant select on public.of_faturas to authenticated;
grant select, insert, update, delete on public.of_faturas to service_role;

commit;


-- PARTE 2 · conferência (só leitura) ------------------------------------
-- Esperado nas 2 linhas: rls = true · priv_anon = 0 · priv_public = 0 ·
-- priv_auth = SELECT · policies = 1
select t.tabela,
  (select relrowsecurity from pg_class where oid = ('public.'||t.tabela)::regclass) as rls,
  (select count(*) from pg_class c, aclexplode(c.relacl) a
    where c.oid = ('public.'||t.tabela)::regclass and a.grantee = 'anon'::regrole)  as priv_anon,
  (select count(*) from pg_class c, aclexplode(c.relacl) a
    where c.oid = ('public.'||t.tabela)::regclass and a.grantee = 0)                  as priv_public,
  (select string_agg(privilege_type, ',' order by privilege_type) from information_schema.role_table_grants g
    where g.table_schema='public' and g.table_name=t.tabela and g.grantee='authenticated') as priv_auth,
  (select count(*) from pg_policies p where p.schemaname='public' and p.tablename=t.tabela) as policies
from (values ('of_staging'),('of_faturas')) as t(tabela);
-- Colunas novas de of_staging: esperado 6 linhas, nenhuma com privilégio de
-- coluna para anon ou PUBLIC (zero linhas na segunda consulta).
select column_name, data_type from information_schema.columns
 where table_schema='public' and table_name='of_staging'
   and column_name in ('fatura_id','parcela_num','parcelas_total','data_compra','cartao_final','operacao');
select a.attname, x.privilege_type, case when x.grantee = 0 then 'PUBLIC' else x.grantee::regrole::text end as quem
  from pg_attribute a, aclexplode(a.attacl) x
 where a.attrelid = 'public.of_staging'::regclass and a.attacl is not null
   and (x.grantee = 0 or x.grantee = 'anon'::regrole);
-- E pelo lado de fora: GET /rest/v1/of_faturas só com a chave anon tem de dar
-- 401 (por XHR, não fetch: o auth.js reescreve o fetch com o token da sessão).
