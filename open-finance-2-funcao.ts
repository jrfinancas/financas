// ============================================================
// Finanças JR · Edge Function `sync-openfinance` · v2026.12.15-a
//
// Lê o extrato do banco na Pluggy (Meu Pluggy) e grava na área de espera
// `of_staging`. Nada vai para `transactions`: quem casa e quem lança é
// você, na Conciliação. Desenho: claude/open-finance-na-conciliacao.md.
//
// Segredos (Supabase → Edge Functions → Secrets; NUNCA no repositório):
//   PLUGGY_CLIENT_ID, PLUGGY_CLIENT_SECRET, PLUGGY_ITEM_ID
// SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY o Supabase já injeta.
//
// A armadilha do desenho: quando a autorização vence, a Pluggy responde
// 200 com LISTA VAZIA. Por isso, antes de ler, a função consulta o item
// (GET /items/{id}) e só lê se o status for UPDATED. Conta que volta com
// zero transações fica registrada em of_leituras.zeradas e a Conciliação
// recusa usá-la como "período sem movimento" (regra nº 5 do contrato).
//
// Quem chama: o workflow diário do GitHub (openfinance.yml), sem chave,
// no molde do keep-alive. Publicar com "Verify JWT" DESLIGADO. Sem chave,
// um estranho só consegue disparar a leitura: a resposta traz contagens e
// estado, nunca dado do banco; e a função recusa rodar de novo antes de
// INTERVALO_MIN desde a última tentativa (a Pluggy só atualiza a cada 24 h).
// Usa Deno.serve nativo: import de deno.land/std quebra o boot.
// ============================================================

export const VERSAO = 'v2026.12.15-a';
export const PLUGGY = 'https://api.pluggy.ai';
export const JANELA_DIAS = 100;      // o extrato do Santander cobre 90 dias; 10 de folga
export const INTERVALO_MIN = 60;     // trava contra disparo repetido
const MAX_PAGINAS = 40;              // 40 × 500 transações por conta: teto de segurança

// ---------- partes puras (testadas fora do ar) ----------

// Item saudável = UPDATED. Qualquer outro estado não é lido: UPDATING
// pode trazer meia leitura; LOGIN_ERROR/OUTDATED devolvem lista vazia.
export function avaliaItem(item) {
  const status = item && item.status || null;
  const erro = item && item.error && item.error.code || null;
  const exec = item && item.executionStatus || null;
  const consent = item && item.consentExpiresAt || null;
  const base = { status, erro_codigo: erro || (status === 'UPDATED' ? null : exec),
                 consent_expira_em: consent, item_atualizado_em: item && item.lastUpdatedAt || null };
  if (!item || !status) return { ...base, ok: false, motivo: 'a Pluggy não devolveu o item' };
  if (consent && Date.parse(consent) <= Date.now())
    return { ...base, ok: false, motivo: 'a autorização do Meu Pluggy venceu: renove no painel da Pluggy (Demo, Conectar Conta, MeuPluggy)' };
  if (status === 'UPDATED') return { ...base, ok: true, motivo: null };
  if (erro === 'USER_AUTHORIZATION_EXPIRED' || exec === 'USER_AUTHORIZATION_EXPIRED')
    return { ...base, ok: false, motivo: 'a autorização do Meu Pluggy venceu: renove no painel da Pluggy (Demo, Conectar Conta, MeuPluggy)' };
  if (status === 'UPDATING') return { ...base, ok: false, motivo: 'o banco estava atualizando; a próxima leitura tenta de novo' };
  if (status === 'LOGIN_ERROR') return { ...base, ok: false, motivo: 'o banco recusou o acesso (' + (erro || exec || 'sem código') + ')' };
  if (status === 'OUTDATED') return { ...base, ok: false, motivo: 'a última atualização do banco falhou (' + (erro || exec || 'sem código') + ')' };
  return { ...base, ok: false, motivo: 'estado do item não reconhecido: ' + status };
}

const corta = (v, max) => {
  if (v === undefined || v === null) return null;
  const t = String(v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  return t ? t.slice(0, max) : null;
};
const num2 = (v) => {
  const n = typeof v === 'number' ? v : parseFloat(v);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
};

// Transação da Pluggy → linha de of_staging. Devolve null para o que não
// entra: PENDING (ainda não liquidada; o id muda quando liquida), sem id,
// sem data, sem valor. O sinal sai do `type`, não do sinal de `amount`:
// a documentação não fixa o sinal para conta BANK, e o type é explícito.
export function linhaStaging(t, itemId) {
  if (!t || typeof t !== 'object') return null;
  if (t.status && t.status !== 'POSTED') return null;
  const id = corta(t.id, 80);
  const data = typeof t.date === 'string' ? t.date.slice(0, 10) : null;
  const amount = num2(t.amount);
  if (!id || !data || !/^\d{4}-\d{2}-\d{2}$/.test(data) || amount === null) return null;
  const tipo = t.type === 'DEBIT' ? 'DEBIT' : t.type === 'CREDIT' ? 'CREDIT' : null;
  if (!tipo) return null;
  const valor = tipo === 'DEBIT' ? -Math.abs(amount) : Math.abs(amount);
  return {
    tx_id: id,
    account_id: corta(t.accountId, 80),
    item_id: itemId,
    data,
    valor,
    tipo,
    descricao: corta(t.merchant && t.merchant.name, 200) || corta(t.description, 200),
    descricao_bruta: corta(t.descriptionRaw, 300),
    saldo: num2(t.balance),
    moeda: corta(t.currencyCode, 8),
    categoria_banco: corta(t.category, 80),
  };
}

export function linhaConta(a, itemId, agoraISO) {
  return {
    account_id: corta(a.id, 80),
    item_id: itemId,
    tipo: corta(a.type, 20),
    subtipo: corta(a.subtype, 40),
    nome: corta(a.marketingName || a.name, 120),
    moeda: corta(a.currencyCode, 8),
    saldo: num2(a.balance),
    saldo_em: agoraISO,
    atualizado_em: agoraISO,
  };
}

export function dataDe(diasAtras, agora = new Date()) {
  const d = new Date(agora.getTime() - diasAtras * 86400000);
  return d.toISOString().slice(0, 10);
}

// ---------- rede ----------

async function pluggy(caminho, apiKey, init = {}) {
  const r = await fetch(PLUGGY + caminho, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(apiKey ? { 'X-API-KEY': apiKey } : {}), ...(init.headers || {}) },
  });
  if (!r.ok) throw new Error('Pluggy ' + caminho.split('?')[0] + ' respondeu ' + r.status);
  return r.json();
}

export async function lerTransacoes(apiKey, accountId, dateFrom, chama = pluggy) {
  const todas = [];
  let qs = '?accountId=' + encodeURIComponent(accountId) + '&dateFrom=' + dateFrom;
  for (let i = 0; i < MAX_PAGINAS; i++) {
    const p = await chama('/v2/transactions' + qs, apiKey);
    if (!p || !Array.isArray(p.results)) throw new Error('resposta de transações sem results');
    todas.push(...p.results);
    if (!p.next) return todas;
    // `next` é uma query string pronta ("?accountId=...&after=..."); só ela é aceita
    if (typeof p.next !== 'string' || !p.next.startsWith('?') || /[\s#]/.test(p.next))
      throw new Error('cursor de paginação inesperado');
    qs = p.next;
  }
  throw new Error('mais de ' + MAX_PAGINAS + ' páginas de transações numa conta');
}

function resposta(status, obj) {
  return new Response(JSON.stringify(obj), {
    status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

export async function trata(req) {
  if (req.method !== 'POST' && req.method !== 'GET') return resposta(405, { ok: false });
  const SB = Deno.env.get('SUPABASE_URL');
  const SR = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const CID = Deno.env.get('PLUGGY_CLIENT_ID');
  const CSE = Deno.env.get('PLUGGY_CLIENT_SECRET');
  const ITEM = Deno.env.get('PLUGGY_ITEM_ID');
  if (!SB || !SR) return resposta(500, { ok: false, motivo: 'função sem acesso ao banco' });
  const H = { apikey: SR, Authorization: 'Bearer ' + SR, 'Content-Type': 'application/json' };

  const sb = async (caminho, init = {}) => {
    const r = await fetch(SB + '/rest/v1/' + caminho, { ...init, headers: { ...H, ...(init.headers || {}) } });
    if (!r.ok) throw new Error('banco respondeu ' + r.status + ' em ' + caminho.split('?')[0]);
    const txt = await r.text();             // return=minimal devolve 201 sem corpo
    return txt ? JSON.parse(txt) : null;
  };
  const registra = (l) => sb('of_leituras', {
    method: 'POST', headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({ versao: VERSAO, item_id: ITEM || null, ...l }),
  });

  // trava contra disparo repetido (inclui tentativas que falharam)
  // (e devolve o resultado dela: falha recente continua sendo falha, para o
  // workflow não ficar verde por ter batido na trava)
  const ult = await sb('of_leituras?select=em,ok,motivo&order=em.desc&limit=1');
  if (ult && ult.length && Date.now() - Date.parse(ult[0].em) < INTERVALO_MIN * 60000)
    return ult[0].ok ? resposta(200, { ok: true, pulado: true, versao: VERSAO })
                     : resposta(503, { ok: false, pulado: true, motivo: ult[0].motivo, versao: VERSAO });

  if (!CID || !CSE || !ITEM) {
    await registra({ ok: false, motivo: 'faltam os segredos da Pluggy no Supabase' });
    return resposta(503, { ok: false, motivo: 'faltam os segredos da Pluggy no Supabase' });
  }

  let item = null;
  try {
    const auth = await pluggy('/auth', null, { method: 'POST', body: JSON.stringify({ clientId: CID, clientSecret: CSE }) });
    const apiKey = auth && auth.apiKey;
    if (!apiKey) throw new Error('a Pluggy não devolveu a chave de acesso');

    item = await pluggy('/items/' + encodeURIComponent(ITEM), apiKey);
    const av = avaliaItem(item);
    if (!av.ok) {
      await registra({ ok: false, item_status: av.status, erro_codigo: av.erro_codigo, motivo: av.motivo,
                       consent_expira_em: av.consent_expira_em, item_atualizado_em: av.item_atualizado_em });
      return resposta(503, { ok: false, motivo: av.motivo, versao: VERSAO });
    }

    const agora = new Date().toISOString();
    const contas = await pluggy('/accounts?itemId=' + encodeURIComponent(ITEM), apiKey);
    const lista = (contas && Array.isArray(contas.results)) ? contas.results : [];
    if (!lista.length) {
      await registra({ ok: false, item_status: av.status, motivo: 'a Pluggy devolveu zero contas com o item saudável',
                       consent_expira_em: av.consent_expira_em, item_atualizado_em: av.item_atualizado_em, contas: 0 });
      return resposta(503, { ok: false, motivo: 'zero contas', versao: VERSAO });
    }

    // conta: upsert só das colunas da Pluggy; conta_app (sua escolha) fica intacta
    await sb('of_contas?on_conflict=account_id', {
      method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(lista.map(a => linhaConta(a, ITEM, agora)).filter(c => c.account_id)),
    });

    const desde = dataDe(JANELA_DIAS);
    let total = 0; const zeradas = [];
    for (const a of lista) {
      const brutas = await lerTransacoes(apiKey, a.id, desde);
      const linhas = brutas.map(t => linhaStaging({ accountId: a.id, ...t }, ITEM)).filter(Boolean);
      if (!linhas.length) { zeradas.push(a.id); continue; }
      for (let i = 0; i < linhas.length; i += 500) {
        await sb('of_staging?on_conflict=tx_id', {
          method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify(linhas.slice(i, i + 500)),
        });
      }
      total += linhas.length;
    }

    await registra({ ok: true, item_status: av.status, consent_expira_em: av.consent_expira_em,
                     item_atualizado_em: av.item_atualizado_em, contas: lista.length, transacoes: total,
                     zeradas: zeradas.length ? zeradas.join(',') : null,
                     motivo: zeradas.length ? zeradas.length + ' conta(s) voltaram com zero transações' : null });
    return resposta(200, { ok: true, contas: lista.length, transacoes: total, zeradas: zeradas.length, versao: VERSAO });
  } catch (e) {
    // a mensagem nunca carrega segredo: só caminho e código HTTP
    const motivo = String(e && e.message || e).slice(0, 200);
    try { await registra({ ok: false, item_status: item && item.status || null, motivo }); } catch (_) { /* nada */ }
    return resposta(502, { ok: false, motivo, versao: VERSAO });
  }
}

if (typeof Deno !== 'undefined' && typeof Deno.serve === 'function') Deno.serve(trata);
