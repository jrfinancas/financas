// ============================================================
// Finanças JR · Edge Function `sync-openfinance` · v2026.12.18-c
//
// Lê o extrato do banco na Pluggy (Pluggy Passport) e grava na área de
// espera `of_staging`. Nada vai para `transactions`: quem casa e quem lança
// é você, na Conciliação. Desenho: claude/open-finance-na-conciliacao.md;
// fase 2: claude/open-finance-fase-2.md (17/12).
//
// Segredos (Supabase → Edge Functions → Secrets; NUNCA no repositório):
//   PLUGGY_CLIENT_ID, PLUGGY_CLIENT_SECRET, OF_SYNC_TOKEN e as conexões:
//   PLUGGY_ITEM_IDS (lista, fase A de 18/12) ou PLUGGY_ITEM_ID (uma só, antes)
// SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY o Supabase já injeta.
//
// A armadilha do desenho: quando a autorização vence, a Pluggy responde
// 200 com LISTA VAZIA. Por isso:
//   - antes de ler, a função consulta o item (GET /items/{id}) e só lê se
//     o status for UPDATED;
//   - conta bancária que volta com zero transações DERRUBA a leitura
//     (ok = false, resposta 503, workflow vermelho, e-mail do GitHub). A
//     única exceção é a conta parada conhecida (of_contas.inativa), e só
//     enquanto o saldo dela for zero e ela não tiver movimento;
//   - a Pluggy devolve consentExpiresAt nulo, então a função grava a data
//     de início da autorização (of_leituras.autorizacao_desde) e a tela
//     avisa a partir de 11 meses dela.
//
// Quem chama: o workflow diário do GitHub (openfinance.yml), só por POST e
// com o cabeçalho x-jr-token = OF_SYNC_TOKEN. Publicar com "Verify JWT"
// DESLIGADO (o token próprio substitui o JWT). Sem token: 401, sem tocar no
// banco nem na Pluggy. Além disso a função recusa rodar de novo antes de
// INTERVALO_MIN desde a última tentativa (a Pluggy só atualiza a cada 24 h).
// Cartões ficam fora desta fase: só contas BANK têm o extrato lido.
// Usa Deno.serve nativo: import de deno.land/std quebra o boot.
// ============================================================

export const VERSAO = 'v2026.12.18-c';
export const PLUGGY = 'https://api.pluggy.ai';
export const RENOVAR = 'renove em https://passport.pluggy.ai, na Wallet, na conexão deste banco';
const VENCIDA = ['USER_AUTHORIZATION_EXPIRED', 'CONSENT_EXPIRED'];
export const JANELA_DIAS = 100;      // a Conciliação usa 90 dias; 10 de folga
export const INTERVALO_MIN = 60;     // trava contra disparo repetido
const MAX_PAGINAS = 40;              // 40 páginas do tamanho padrão da Pluggy por conta (a sondagem
                                     // viu 483 transações de um ano numa página só): teto de segurança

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
    return { ...base, erro_codigo: 'CONSENT_EXPIRED', ok: false, motivo: 'a autorização do banco venceu: ' + RENOVAR };
  if (status === 'UPDATED') return { ...base, ok: true, motivo: null };
  if (erro === 'USER_AUTHORIZATION_EXPIRED' || exec === 'USER_AUTHORIZATION_EXPIRED')
    return { ...base, erro_codigo: 'USER_AUTHORIZATION_EXPIRED', ok: false, motivo: 'a autorização do banco venceu: ' + RENOVAR };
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

// Descrição (fase 2, item 5): a sondagem achou merchant.name em UM registro
// só. Ordem: description → descriptionRaw → acrescenta a contraparte do
// pagamento (quem recebeu, na saída; quem pagou, na entrada — na entrada o
// receiver é o próprio Roberto) → merchant.name só como último recurso.
export function descricaoDe(t, tipo) {
  const base = corta(t.description, 200) || corta(t.descriptionRaw, 200);
  const pd = t.paymentData || {};
  const lado = tipo === 'CREDIT' ? pd.payer : pd.receiver;
  const outro = corta(lado && lado.name, 120);
  if (base && outro && !base.toLowerCase().includes(outro.toLowerCase())) return corta(base + ' · ' + outro, 200);
  return base || outro || corta(t.merchant && t.merchant.name, 200);
}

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
    descricao: descricaoDe(t, tipo),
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
    final: corta(a.number, 80) ? corta(a.number, 80).slice(-4) : null,
    moeda: corta(a.currencyCode, 8),
    saldo: num2(a.balance),
    saldo_em: agoraISO,
    atualizado_em: agoraISO,
  };
}

// Conta bancária que voltou sem nenhuma transação válida: é falha de
// leitura (regra 5), salvo a conta parada conhecida — marcada em
// of_contas.inativa — e só enquanto o saldo dela for zero. Conta marcada que
// passou a ter saldo ou movimento: a marca não vale mais, alarme.
// Devolve 'ok' | 'zerada' | 'parada' | 'marca_vencida'.
export function situacaoConta(nLinhas, inativa, saldo) {
  const semSaldo = saldo === 0;
  if (inativa && (!semSaldo || nLinhas > 0)) return 'marca_vencida';
  if (nLinhas > 0) return 'ok';
  return inativa ? 'parada' : 'zerada';
}

// Início da autorização em vigor (fase 2, item 3). A Pluggy devolve
// consentExpiresAt nulo; sem uma âncora própria não há aviso de vencimento
// nenhum. Regras:
//  - mesma conexão e nenhum vencimento registrado depois da âncora: mantém;
//  - sem âncora ainda: a data mais antiga entre a criação da conexão na
//    Pluggy e a leitura bem sucedida mais antiga (erra para o lado seguro);
//  - conexão nova (outro item) ou renovação depois de um vencimento: a
//    primeira leitura bem sucedida abre a âncora nova.
// Só abre âncora em leitura bem sucedida; em falha, só carrega a anterior.
// Dia no calendário de São Paulo. Data pura fica como está; data com hora
// (ex.: createdAt da Pluggy, em UTC) vira o dia de São Paulo: a conexão feita
// às 21h de 15/12 é de 15/12, não de 16/12 como o UTC diria.
export function diaSP(v) {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}/.test(v)) return null;
  if (v.length <= 10) return v.slice(0, 10);
  const d = new Date(v);
  if (isNaN(d.getTime())) return v.slice(0, 10);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo',
    year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

export function escolheAncora({ anterior, mesmoItem, renovou, maisAntigaOk, itemCriado, hoje, ok }) {
  if (anterior && mesmoItem && !renovou) return anterior;
  if (!ok) return null;
  const dia = diaSP;
  const criado = dia(itemCriado);
  if (!anterior) {
    const cand = [criado, dia(maisAntigaOk), hoje].filter(Boolean).filter(d => d <= hoje);
    return cand.sort()[0];
  }
  if (!mesmoItem && criado && criado <= hoje) return criado;   // conexão nova
  return hoje;                                                 // renovação da mesma conexão
}

// Comparação em tempo constante (o token não vaza pela demora da resposta).
export function mesmoToken(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a || !b) return false;
  let d = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++)
    d |= (a.charCodeAt(i % a.length) ^ b.charCodeAt(i % b.length));
  return d === 0;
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

// Lista de conexões (fase A, 18/12): PLUGGY_ITEM_IDS com os identificadores
// separados por vírgula, espaço ou quebra de linha; se não existir, vale o
// PLUGGY_ITEM_ID único de antes. Repetidos e vazios saem.
export function listaItens(env) {
  const bruto = env('PLUGGY_ITEM_IDS') || env('PLUGGY_ITEM_ID') || '';
  const vistos = [];
  for (const p of String(bruto).split(/[\s,;]+/)) {
    const id = p.trim();
    if (id && /^[A-Za-z0-9_-]{1,80}$/.test(id) && !vistos.includes(id)) vistos.push(id);
  }
  return vistos;
}

export async function trata(req, env = (k) => Deno.env.get(k), chamaPluggy = pluggy, chamaBanco = fetch) {
  // só POST: GET deixaria rastreador e pré-visualização de link dispararem leitura
  if (req.method !== 'POST') return resposta(405, { ok: false });
  const TOKEN = env('OF_SYNC_TOKEN');
  if (!TOKEN) return resposta(503, { ok: false, motivo: 'falta o segredo OF_SYNC_TOKEN no Supabase' });
  if (!mesmoToken(req.headers.get('x-jr-token') || '', TOKEN)) return resposta(401, { ok: false });

  const SB = env('SUPABASE_URL');
  const SR = env('SUPABASE_SERVICE_ROLE_KEY');
  const CID = env('PLUGGY_CLIENT_ID');
  const CSE = env('PLUGGY_CLIENT_SECRET');
  const ITENS = listaItens(env);
  if (!SB || !SR) return resposta(500, { ok: false, motivo: 'função sem acesso ao banco' });
  const H = { apikey: SR, Authorization: 'Bearer ' + SR, 'Content-Type': 'application/json' };

  const sb = async (caminho, init = {}) => {
    const r = await chamaBanco(SB + '/rest/v1/' + caminho, { ...init, headers: { ...H, ...(init.headers || {}) } });
    if (!r.ok) throw new Error('banco respondeu ' + r.status + ' em ' + caminho.split('?')[0]);
    const txt = await r.text();             // return=minimal devolve 201 sem corpo
    return txt ? JSON.parse(txt) : null;
  };
  const registra = (l) => sb('of_leituras', {
    method: 'POST', headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({ versao: VERSAO, ...l }),
  });

  // trava contra disparo repetido (inclui tentativas que falharam)
  // (e devolve o resultado dela: falha recente continua sendo falha, para o
  // workflow não ficar verde por ter batido na trava). Com várias conexões,
  // a execução grava uma linha por conexão; a trava olha as linhas da última
  // execução (as dos últimos INTERVALO_MIN minutos) e só fica verde se todas
  // deram certo.
  const recentes = await sb('of_leituras?select=em,ok,motivo&em=gte.' +
    encodeURIComponent(new Date(Date.now() - INTERVALO_MIN * 60000).toISOString()) + '&order=em.desc&limit=50');
  if (recentes && recentes.length) {
    const ruins = recentes.filter(r => !r.ok);
    return ruins.length ? resposta(503, { ok: false, pulado: true, motivo: ruins[0].motivo, versao: VERSAO })
                        : resposta(200, { ok: true, pulado: true, versao: VERSAO });
  }

  if (!CID || !CSE || !ITENS.length) {
    await registra({ ok: false, item_id: ITENS[0] || null, motivo: 'faltam os segredos da Pluggy no Supabase' });
    return resposta(503, { ok: false, motivo: 'faltam os segredos da Pluggy no Supabase' });
  }

  // Uma chave de acesso para todas as conexões. Se ela falhar, nenhuma
  // conexão é lida, e cada uma registra a falha (a tela olha conexão a conexão).
  let apiKey = null, erroAuth = null;
  try {
    const auth = await chamaPluggy('/auth', null, { method: 'POST', body: JSON.stringify({ clientId: CID, clientSecret: CSE }) });
    apiKey = auth && auth.apiKey;
    if (!apiKey) throw new Error('a Pluggy não devolveu a chave de acesso');
  } catch (e) { erroAuth = String(e && e.message || e).slice(0, 200); }

  // Cada conexão por si: estado, âncora e contas próprios. Uma conexão com
  // problema registra a falha dela e as outras seguem sendo lidas (fase A).
  const resultados = [];
  for (const ITEM of ITENS) {
    resultados.push(await leItem(ITEM, { apiKey, erroAuth, sb, registra, chamaPluggy }));
  }
  const ok = resultados.every(r => r.ok);
  return resposta(ok ? 200 : 503, {
    ok, versao: VERSAO,
    conexoes: resultados.length, conexoes_com_falha: resultados.filter(r => !r.ok).length,
    contas: resultados.reduce((s, r) => s + (r.contas || 0), 0),
    transacoes: resultados.reduce((s, r) => s + (r.transacoes || 0), 0),
    zeradas: resultados.reduce((s, r) => s + (r.zeradas || 0), 0),
    paradas: resultados.reduce((s, r) => s + (r.paradas || 0), 0),
  });
}

// Lê uma conexão (item da Pluggy). Nunca lança: qualquer erro vira uma linha
// de of_leituras com ok = false para esta conexão, e a função segue para a próxima.
export async function leItem(ITEM, { apiKey, erroAuth, sb, registra, chamaPluggy }) {
  const qi = encodeURIComponent(ITEM);
  let ancora = null;                        // carregada em toda linha de of_leituras desta conexão
  const reg = (l) => registra({ item_id: ITEM, autorizacao_desde: ancora, ...l });
  let item = null;
  try {
    // âncora anterior desta conexão, e se houve vencimento registrado depois dela
    const [ant] = (await sb('of_leituras?select=em,item_id,autorizacao_desde&item_id=eq.' + qi +
                            '&autorizacao_desde=not.is.null&order=em.desc&limit=1')) || [];
    let renovou = false;
    if (ant) {
      const venc = await sb('of_leituras?select=em&item_id=eq.' + qi + '&em=gt.' + encodeURIComponent(ant.em) +
                            '&erro_codigo=in.(' + VENCIDA.join(',') + ')&limit=1');
      renovou = !!(venc && venc.length);
    }
    const base = { anterior: ant ? ant.autorizacao_desde : null, mesmoItem: !!ant,
                   renovou, hoje: diaSP(new Date().toISOString()) };
    ancora = escolheAncora({ ...base, ok: false });

    if (!apiKey) {
      await reg({ ok: false, motivo: erroAuth || 'a Pluggy não devolveu a chave de acesso' });
      return { ok: false };
    }

    item = await chamaPluggy('/items/' + qi, apiKey);
    const av = avaliaItem(item);
    const comum = { item_status: av.status, consent_expira_em: av.consent_expira_em, item_atualizado_em: av.item_atualizado_em };
    if (!av.ok) {
      // vencimento: a âncora antiga deixa de valer (a próxima leitura boa abre outra)
      if (VENCIDA.includes(av.erro_codigo)) ancora = null;
      await reg({ ok: false, ...comum, erro_codigo: av.erro_codigo, motivo: av.motivo });
      return { ok: false };
    }

    const agora = new Date().toISOString();
    const contas = await chamaPluggy('/accounts?itemId=' + qi, apiKey);
    const lista = (contas && Array.isArray(contas.results)) ? contas.results : [];
    const bancos = lista.filter(a => a && a.type === 'BANK' && a.id);
    if (!bancos.length) {
      await reg({ ok: false, ...comum, motivo: 'a Pluggy devolveu zero contas bancárias com o item saudável', contas: lista.length });
      return { ok: false, contas: lista.length };
    }

    // conta: upsert só das colunas da Pluggy; conta_app e inativa (escolhas) ficam intactas
    await sb('of_contas?on_conflict=account_id', {
      method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(lista.map(a => linhaConta(a, ITEM, agora)).filter(c => c.account_id)),
    });
    const marcas = await sb('of_contas?select=account_id,inativa&item_id=eq.' + qi + '&limit=1000') || [];
    const inativa = new Set(marcas.filter(m => m.inativa).map(m => m.account_id));

    const desde = dataDe(JANELA_DIAS);
    let total = 0; const zeradas = []; const paradas = []; const vencidas = [];
    for (const a of bancos) {
      const brutas = await lerTransacoes(apiKey, a.id, desde, chamaPluggy);
      const linhas = brutas.map(t => linhaStaging({ ...t, accountId: (t && t.accountId) || a.id }, ITEM)).filter(Boolean);
      const sit = situacaoConta(linhas.length, inativa.has(a.id), num2(a.balance));
      if (sit === 'zerada') zeradas.push(a.id);
      if (sit === 'parada') paradas.push(a.id);
      if (sit === 'marca_vencida') { vencidas.push(a.id); zeradas.push(a.id); }
      for (let i = 0; i < linhas.length; i += 500) {
        await sb('of_staging?on_conflict=tx_id', {
          method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify(linhas.slice(i, i + 500)),
        });
      }
      total += linhas.length;
    }

    // leitura inteiramente vazia, ou conta em uso vazia: é a autorização
    // vencida com 200 e lista vazia. Nunca "período sem movimento" (regra 5,
    // por conexão).
    const ok = total > 0 && zeradas.length === 0;
    if (ok) {
      const [velha] = ant ? [] : (await sb('of_leituras?select=em&ok=is.true&item_id=eq.' + qi +
                                         '&order=em.asc&limit=1')) || [];
      ancora = escolheAncora({ ...base, ok: true, maisAntigaOk: velha ? velha.em : null, itemCriado: item && item.createdAt });
    }
    const partes = [];
    if (!total) partes.push('todas as contas bancárias voltaram sem transações');
    else if (zeradas.length - vencidas.length) partes.push((zeradas.length - vencidas.length) + ' conta(s) em uso voltaram sem transações');
    if (vencidas.length) partes.push(vencidas.length + ' conta(s) marcada(s) como parada(s) passaram a ter saldo ou movimento: a marca não vale mais');
    if (!ok && !vencidas.length) partes.push('pode ser a autorização vencida (' + RENOVAR + ')');
    if (ok && paradas.length) partes.push(paradas.length + ' conta parada conhecida, sem saldo, ignorada');
    await reg({ ok, ...comum, contas: lista.length, transacoes: total,
                zeradas: zeradas.length ? zeradas.join(',') : null,
                motivo: partes.length ? partes.join('; ') : null });
    return { ok, contas: lista.length, transacoes: total, zeradas: zeradas.length, paradas: paradas.length };
  } catch (e) {
    // a mensagem nunca carrega segredo: só caminho e código HTTP
    const motivo = String(e && e.message || e).slice(0, 200);
    try { await reg({ ok: false, item_status: item && item.status || null, motivo }); } catch (_) { /* nada */ }
    return { ok: false };
  }
}

if (typeof Deno !== 'undefined' && typeof Deno.serve === 'function') Deno.serve((req) => trata(req));
