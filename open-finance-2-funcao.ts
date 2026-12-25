// ============================================================
// Finanças JR · Edge Function `sync-openfinance` · v2026.12.25-a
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
// Fase B (22/12): cartões (contas CREDIT) também são lidos — transações na
// área de espera, com fatura, parcela, data da compra, final do cartão e
// tipo de operação, e as faturas em `of_faturas`. A regra 5 (conta vazia é
// falha) continua valendo SÓ para conta bancária: cartão sem movimento é normal.
// Usa Deno.serve nativo: import de deno.land/std quebra o boot.
// ============================================================

export const VERSAO = 'v2026.12.25-a';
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
export function linhaStaging(t, itemId, cartao = false) {
  if (!t || typeof t !== 'object') return null;
  if (t.status && t.status !== 'POSTED') return null;
  const id = corta(t.id, 80);
  const data = typeof t.date === 'string' ? t.date.slice(0, 10) : null;
  // compra em moeda estrangeira no cartão: o valor em reais vem em
  // amountInAccountCurrency, e é o que o app tem lançado (fase B, item 7)
  const emReais = cartao ? num2(t.amountInAccountCurrency) : null;
  const amount = emReais !== null ? emReais : num2(t.amount);
  if (!id || !data || !/^\d{4}-\d{2}-\d{2}$/.test(data) || amount === null) return null;
  const tipo = t.type === 'DEBIT' ? 'DEBIT' : t.type === 'CREDIT' ? 'CREDIT' : null;
  if (!tipo) return null;
  const valor = tipo === 'DEBIT' ? -Math.abs(amount) : Math.abs(amount);
  const l = {
    tx_id: id,
    account_id: corta(t.accountId, 80),
    item_id: itemId,
    data,
    valor,
    tipo,
    descricao: descricaoDe(t, tipo),
    descricao_bruta: corta(t.descriptionRaw, 300),
    saldo: num2(t.balance),
    moeda: emReais !== null ? 'BRL' : corta(t.currencyCode, 8),
    categoria_banco: corta(t.category, 80),
  };
  if (!cartao) return l;
  // Cartão: todas as linhas levam as mesmas chaves (o envio em lote exige)
  const m = (t.creditCardMetadata && typeof t.creditCardMetadata === 'object') ? t.creditCardMetadata : {};
  const tot = parseInt(m.totalInstallments, 10), num = parseInt(m.installmentNumber, 10);
  const parc = Number.isFinite(tot) && tot > 1 && Number.isFinite(num) && num >= 1 && num <= tot;
  const compra = typeof m.purchaseDate === 'string' ? m.purchaseDate.slice(0, 10) : null;
  const digitos = String(m.cardNumber == null ? '' : m.cardNumber).replace(/\D/g, '');
  l.fatura_id = corta(m.billId, 80);
  l.parcela_num = parc ? num : null;
  l.parcelas_total = parc ? tot : null;
  l.data_compra = parc && compra && /^\d{4}-\d{2}-\d{2}$/.test(compra) ? compra : null;
  l.cartao_final = digitos.length >= 4 ? digitos.slice(-4) : null;
  l.operacao = corta(t.operationType, 40);
  return l;
}

// Fatura de cartão (GET /bills) → linha de of_faturas. O total é guardado
// como o banco manda, mas é INFORMATIVO: a sondagem de 22/12 mostrou que ele
// não é a soma das transações ligadas à fatura (22 de 24 fora por mais de 5%).
export function linhaFatura(b, accountId, itemId, agoraISO) {
  if (!b || typeof b !== 'object') return null;
  const id = corta(b.id, 80);
  if (!id) return null;
  const dia10 = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : null);
  const soma = (xs) => Array.isArray(xs) && xs.length
    ? num2(xs.reduce((s, x) => s + Math.abs(Number(x && x.amount) || 0), 0)) : null;
  return {
    fatura_id: id,
    account_id: corta(accountId, 80),
    item_id: itemId,
    fechamento: dia10(b.billClosingDate),
    vencimento: dia10(b.dueDate),
    total: num2(b.totalAmount),
    minimo: num2(b.minimumPaymentAmount),
    encargos: soma(b.financeCharges),
    pagamentos: soma(b.payments),
    moeda: corta(b.totalAmountCurrencyCode, 8),
    lido_em: agoraISO,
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

export async function lerFaturas(apiKey, accountId, chama = pluggy) {
  const p1 = await chama('/bills?accountId=' + encodeURIComponent(accountId), apiKey);
  if (!p1 || !Array.isArray(p1.results)) throw new Error('resposta de faturas sem results');
  const todas = [...p1.results];
  const paginas = Math.min(Number(p1.totalPages) || 1, 10);
  for (let pg = 2; pg <= paginas; pg++) {
    const p = await chama('/bills?accountId=' + encodeURIComponent(accountId) + '&page=' + pg, apiKey);
    if (!p || !Array.isArray(p.results)) throw new Error('resposta de faturas sem results');
    todas.push(...p.results);
  }
  return todas;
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

  // Sondagem (fases B e C, 18/12): só com o token e só quando o corpo pede.
  // Lê a FORMA dos dados (nomes de campo, tipos, contagens) e escreve no log
  // da função; a resposta não traz nada além de "registrada". Não grava nada.
  let corpo = null;
  try { const t = await req.text(); corpo = t ? JSON.parse(t) : null; } catch { corpo = null; }
  if (corpo && corpo.sonda !== undefined) return sonda(corpo.sonda, env, chamaPluggy, chamaBanco);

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
    cartoes: resultados.reduce((s, r) => s + (r.cartoes || 0), 0),
    faturas: resultados.reduce((s, r) => s + (r.faturas || 0), 0),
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
    const cartoes = lista.filter(a => a && a.type === 'CREDIT' && a.id);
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

    // Cartões (fase B): transações na área de espera e faturas em of_faturas.
    // Fora da regra 5: cartão sem nenhuma transação é normal (dois dos quatro
    // cartões do Santander não têm movimento no ano). Erro de leitura, sim,
    // derruba a conexão, como qualquer erro.
    let totalCartao = 0, nFaturas = 0;
    for (const a of cartoes) {
      const brutas = await lerTransacoes(apiKey, a.id, desde, chamaPluggy);
      const linhas = brutas.map(t => linhaStaging({ ...t, accountId: (t && t.accountId) || a.id }, ITEM, true)).filter(Boolean);
      for (let i = 0; i < linhas.length; i += 500) {
        await sb('of_staging?on_conflict=tx_id', {
          method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify(linhas.slice(i, i + 500)),
        });
      }
      totalCartao += linhas.length;
      const fats = (await lerFaturas(apiKey, a.id, chamaPluggy)).map(b => linhaFatura(b, a.id, ITEM, agora)).filter(Boolean);
      if (fats.length) {
        await sb('of_faturas?on_conflict=fatura_id', {
          method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify(fats),
        });
      }
      nFaturas += fats.length;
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
    if (cartoes.length) partes.push(cartoes.length + ' cartão(ões): ' + totalCartao + ' transações, ' + nFaturas + ' faturas');
    await reg({ ok, ...comum, contas: lista.length, transacoes: total + totalCartao,
                zeradas: zeradas.length ? zeradas.join(',') : null,
                motivo: partes.length ? partes.join('; ') : null });
    return { ok, contas: lista.length, transacoes: total + totalCartao, zeradas: zeradas.length, paradas: paradas.length,
             cartoes: cartoes.length, faturas: nFaturas };
  } catch (e) {
    // a mensagem nunca carrega segredo: só caminho e código HTTP
    const motivo = String(e && e.message || e).slice(0, 200);
    try { await reg({ ok: false, item_status: item && item.status || null, motivo }); } catch (_) { /* nada */ }
    return { ok: false };
  }
}


// ------------------------------------------------------------------ sondagem
// Só estrutura: nada de valor, descrição, número de conta ou identificador sai
// daqui. Contagens e nomes de campo apenas.
export function forma(v, prof = 0) {
  if (v === null || v === undefined) return 'null';
  if (Array.isArray(v)) return v.length ? ['array', forma(v[0], prof + 1)] : 'array vazio';
  if (typeof v === 'object') {
    if (prof >= 2) return 'objeto';
    const o = {};
    for (const k of Object.keys(v).sort()) o[k] = forma(v[k], prof + 1);
    return o;
  }
  return typeof v;
}
function uniaoFormas(lista) {
  const u = {};
  for (const x of lista) {
    if (!x || typeof x !== 'object') continue;
    for (const k of Object.keys(x)) {
      const f = JSON.stringify(forma(x[k], 1));
      (u[k] = u[k] || {})[f] = (u[k][f] || 0) + 1;
    }
  }
  return u;
}
const conta1 = (o, k) => { o[k] = (o[k] || 0) + 1; };
const dia = (x) => (typeof x === 'string' ? x.slice(0, 10) : null);
const meses = (a, b) => { const [ya, ma] = a.split('-').map(Number), [yb, mb] = b.split('-').map(Number); return (ya - yb) * 12 + (ma - mb); };

export function estatCartao(txs) {
  const e = { transacoes: txs.length, por_type: {}, por_status: {}, com_metadata: 0, com_billId: 0,
    campos: uniaoFormas(txs), campos_metadata: uniaoFormas(txs.map(t => t.creditCardMetadata).filter(Boolean)),
    parceladas: 0, parc_data_igual_compra: 0, parc_data_diferente: 0, parc_sem_compra: 0,
    avista_data_igual_compra: 0, avista_data_diferente: 0, avista_sem_compra: 0,
    avista_data_igual_hora_transacao: 0, avista_data_igual_lancamento_fatura: 0,
    parc_data_igual_hora_transacao: 0, parc_data_igual_lancamento_fatura: 0,
    pendentes_sem_billId: 0,
    parc_meses_menos_parcela: {}, grupos_tamanho: {}, grupos_tamanho_igual_total: 0, grupos_parcelas_distintas: 0 };
  const grupos = new Map();
  for (const t of txs) {
    conta1(e.por_type, String(t.type)); conta1(e.por_status, String(t.status));
    const m = t.creditCardMetadata || null;
    if (m) e.com_metadata++;
    if (m && m.billId) e.com_billId++;
    if (t.status === 'PENDING' && !(m && m.billId)) e.pendentes_sem_billId++;
    const d = dia(t.date), c = dia(m && m.purchaseDate);
    const hora = dia(m && m.transactionDateTime), lanc = dia(m && m.billPostDate);
    const tot = Number(m && m.totalInstallments) || 0, num = Number(m && m.installmentNumber) || 0;
    if (tot > 1) {
      e.parceladas++;
      if (!c) e.parc_sem_compra++; else if (c === d) e.parc_data_igual_compra++; else e.parc_data_diferente++;
      if (hora && hora === d) e.parc_data_igual_hora_transacao++;
      if (lanc && lanc === d) e.parc_data_igual_lancamento_fatura++;
      if (c && d && num) conta1(e.parc_meses_menos_parcela, String(meses(d, c) - (num - 1)));
      const k = [c, tot, Math.round(Math.abs(Number(t.amount) || 0) * 100), String(t.description || '').trim().toLowerCase()].join('|');
      if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(num);
    } else {
      if (!c) e.avista_sem_compra++; else if (c === d) e.avista_data_igual_compra++; else e.avista_data_diferente++;
      if (hora && hora === d) e.avista_data_igual_hora_transacao++;
      if (lanc && lanc === d) e.avista_data_igual_lancamento_fatura++;
    }
  }
  for (const [k, nums] of grupos) {
    conta1(e.grupos_tamanho, String(nums.length));
    if (nums.length === Number(k.split('|')[1])) e.grupos_tamanho_igual_total++;
    if (new Set(nums).size === nums.length) e.grupos_parcelas_distintas++;
  }
  e.grupos = grupos.size;
  e.numeros_de_cartao_distintos = new Set(txs.map(t => t.creditCardMetadata && t.creditCardMetadata.cardNumber).filter(Boolean)).size;
  return e;
}

// Segunda sondagem da fase B (22/12): a especificação conta com que a soma
// das compras de cada fatura feche com o total dela, e pede que o pagamento
// da fatura fique fora sem dizer como separá-lo de um estorno. Aqui só se
// CONTA: quantas faturas fecham por cada fórmula, e como se apresentam as
// transações de crédito. Nenhum valor, descrição ou identificador sai.
const cent = (v) => Math.round(Math.abs(Number(v) || 0) * 100);
export function estatFaturas(txs, bills, hojeISO) {
  const e = { faturas: bills.length, fechadas: 0, total_zero: 0, total_negativo: 0,
    formula: { compras_menos_creditos: 0, mais_encargos: 0, so_compras: 0, compras_menos_creditos_menos_encargos: 0,
               mais_encargos_menos_pagamentos: 0, nenhuma: 0 },
    diferenca_igual_um_encargo: 0, diferenca_igual_pagamentos_da_anterior: 0, diferenca_igual_total_da_anterior: 0,
    diferenca_sinal: {}, faturas_sem_transacao: 0,
    formula_b: { compras_menos_creditos_sem_pag_fatura: 0, compras_menos_estornos: 0, sem_pag_fatura_mais_encargos: 0,
                 compras_menos_estornos_mais_encargos: 0, nenhuma: 0, distancia: {} },
    credito_pagamento_igual_a_uma_compra: 0,
    janela: { faturas: 0, pela_data: {}, pela_data_mais_encargos: {}, pelo_lancamento: {}, pelo_lancamento_mais_encargos: {}, billId_razao: {} },
    encargos_por_tipo: {}, pagamentos_por_tipo: {}, pagamentos_por_modo: {},
    credito: { quantidade: 0, com_billId: 0, por_paymentType: {}, por_operationType: {}, por_feeType: {},
               valor_igual_a_um_pagamento: 0, descricao_tem_pagamento: 0, descricao_tem_estorno: 0, amount_negativo: 0 },
    debito: { quantidade: 0, por_feeType: {}, por_operationType: {}, amount_negativo: 0 } };
  const posted = txs.filter(t => t && t.status !== 'PENDING');
  const pagamentosCent = new Set(bills.flatMap(b => (b.payments || []).map(p => cent(p.amount))));
  for (const t of posted) {
    const m = t.creditCardMetadata || {};
    const lado = t.type === 'CREDIT' ? e.credito : e.debito;
    lado.quantidade++;
    if (Number(t.amount) < 0) lado.amount_negativo++;
    conta1(lado.por_operationType, String(t.operationType));
    conta1(lado.por_feeType, String(m.feeType));
    if (t.type === 'CREDIT') {
      if (m.billId) e.credito.com_billId++;
      conta1(e.credito.por_paymentType, String(m.paymentType));
      if (pagamentosCent.has(cent(t.amount))) e.credito.valor_igual_a_um_pagamento++;
      const d = String(t.description || '').toLowerCase();
      if (/pagamento|pgto|pag fat/.test(d)) e.credito.descricao_tem_pagamento++;
      if (/estorno|cancel|devol|reembols/.test(d)) e.credito.descricao_tem_estorno++;
    }
  }
  const ordem = [...bills].sort((a, b) => String(a.billClosingDate || a.dueDate).localeCompare(String(b.billClosingDate || b.dueDate)));
  ordem.forEach((b, i) => {
    for (const f of b.financeCharges || []) conta1(e.encargos_por_tipo, String(f.type));
    for (const p of b.payments || []) { conta1(e.pagamentos_por_tipo, String(p.valueType)); conta1(e.pagamentos_por_modo, String(p.paymentMode)); }
    if (Number(b.totalAmount) === 0) e.total_zero++;
    if (Number(b.totalAmount) < 0) e.total_negativo++;
    const fecha = dia(b.billClosingDate) || dia(b.dueDate);
    if (!fecha || fecha >= hojeISO) return;
    e.fechadas++;
    const minhas = posted.filter(t => t.creditCardMetadata && t.creditCardMetadata.billId === b.id);
    if (!minhas.length) { e.faturas_sem_transacao++; return; }
    const D = minhas.filter(t => t.type !== 'CREDIT').reduce((s, t) => s + cent(t.amount), 0);
    const C = minhas.filter(t => t.type === 'CREDIT').reduce((s, t) => s + cent(t.amount), 0);
    const F = (b.financeCharges || []).reduce((s, f) => s + cent(f.amount), 0);
    const P = (b.payments || []).reduce((s, p) => s + cent(p.amount), 0);
    // 22/12-b: o crédito de PAGAMENTO_FATURA vem ligado à fatura e não é compra
    // nem estorno; as fórmulas abaixo o tiram da conta.
    const op = (t) => String(t.operationType || '');
    const Cpf = minhas.filter(t => t.type === 'CREDIT' && op(t) === 'PAGAMENTO_FATURA').reduce((s, t) => s + cent(t.amount), 0);
    const Cest = minhas.filter(t => t.type === 'CREDIT' && op(t) === 'ESTORNO').reduce((s, t) => s + cent(t.amount), 0);
    const Tb = cent(b.totalAmount);
    const g = (k, x) => { if (Math.abs(x - Tb) <= 1) { e.formula_b[k]++; return true; } return false; };
    let algumaB = false;
    algumaB = g('compras_menos_creditos_sem_pag_fatura', D - (C - Cpf)) || algumaB;
    algumaB = g('compras_menos_estornos', D - Cest) || algumaB;
    algumaB = g('sem_pag_fatura_mais_encargos', D - (C - Cpf) + F) || algumaB;
    algumaB = g('compras_menos_estornos_mais_encargos', D - Cest + F) || algumaB;
    if (!algumaB) {
      e.formula_b.nenhuma++;
      const x = Math.abs(Tb - (D - (C - Cpf)));
      conta1(e.formula_b.distancia, x <= 100 ? 'ate_1_real' : x * 100 <= Tb ? 'ate_1pct' : x * 20 <= Tb ? 'ate_5pct' : 'mais_5pct');
    }
    // 22/12-c: e se a fatura for a janela de datas (fechamento anterior, fechamento]
    // em vez do billId? Pela data da transação e pela data de lançamento na fatura.
    const antF = ordem[i - 1] && (dia(ordem[i - 1].billClosingDate) || dia(ordem[i - 1].dueDate));
    if (antF) {
      e.janela.faturas++;
      const semPf = posted.filter(t => op(t) !== 'PAGAMENTO_FATURA');
      const somaJ = (dt) => semPf.filter(t => { const d = dt(t); return d && d > antF && d <= fecha; })
        .reduce((s2, t) => s2 + (t.type === 'CREDIT' ? -1 : 1) * cent(t.amount), 0);
      const pd = somaJ(t => dia(t.date)), pl = somaJ(t => dia(t.creditCardMetadata && t.creditCardMetadata.billPostDate));
      const dist = (x) => { x = Math.abs(x - Tb); return x <= 1 ? 'fecha' : x <= 100 ? 'ate_1_real' : x * 100 <= Tb ? 'ate_1pct' : x * 20 <= Tb ? 'ate_5pct' : 'mais_5pct'; };
      conta1(e.janela.pela_data, dist(pd)); conta1(e.janela.pela_data_mais_encargos, dist(pd + F));
      conta1(e.janela.pelo_lancamento, dist(pl)); conta1(e.janela.pelo_lancamento_mais_encargos, dist(pl + F));
      conta1(e.janela.billId_razao, Tb ? String(Math.round(10 * (D - (C - Cpf)) / Tb) / 10) : 'total_zero');
    }
    for (const c of minhas.filter(t => t.type === 'CREDIT' && op(t) === 'PAGAMENTO'))
      if (minhas.some(d => d.type !== 'CREDIT' && cent(d.amount) === cent(c.amount))) e.credito_pagamento_igual_a_uma_compra++;
    const T = cent(b.totalAmount);
    const perto = (x) => Math.abs(x - T) <= 1;
    let alguma = false;
    if (perto(D - C)) { e.formula.compras_menos_creditos++; alguma = true; }
    if (perto(D - C + F)) { e.formula.mais_encargos++; alguma = true; }
    if (perto(D)) { e.formula.so_compras++; alguma = true; }
    if (perto(D - C - F)) { e.formula.compras_menos_creditos_menos_encargos++; alguma = true; }
    if (perto(D - C + F - P)) { e.formula.mais_encargos_menos_pagamentos++; alguma = true; }
    if (!alguma) {
      e.formula.nenhuma++;
      const dif = T - (D - C);
      conta1(e.diferenca_sinal, dif > 0 ? 'total_maior' : 'total_menor');
      if ((b.financeCharges || []).some(f => Math.abs(cent(f.amount) - Math.abs(dif)) <= 1)) e.diferenca_igual_um_encargo++;
      const ant = ordem[i - 1];
      if (ant) {
        const Pa = (ant.payments || []).reduce((s, p) => s + cent(p.amount), 0);
        if (Math.abs(Pa - Math.abs(dif)) <= 1) e.diferenca_igual_pagamentos_da_anterior++;
        if (Math.abs(cent(ant.totalAmount) - Math.abs(dif)) <= 1) e.diferenca_igual_total_da_anterior++;
      }
    }
  });
  return e;
}

// Terceira sondagem da fase B (25/12): os finais de cartão. A leitura no
// painel (100 dias) mostrou que as compras vêm de um só final por cartão,
// que um segundo final traz só a tarifa e um crédito "PAGAMENTO" igual ao
// total da fatura anterior, e que no Master as compras fecham com o total.
// Aqui, nas faturas do ano: por final (rotulado F1, F2... pelo volume, nunca
// o número), quantas compras e a razão compras ÷ total de cada fatura. O
// cadastro de Contas só diz a qual cartão do app o final pertence (nome da
// conta); o número não sai. Nenhum valor sai: só contagens e razões.
export function rotuloCadastro(nome) {
  const n = String(nome || '').toLowerCase();
  return n.includes('master') ? 'Master' : n.includes('visa') ? 'Visa' : 'outro';
}
export async function finaisDoCadastro(env, chamaBanco = fetch) {
  const mapa = {};
  const SB = env('SUPABASE_URL'), SR = env('SUPABASE_SERVICE_ROLE_KEY');
  if (!SB || !SR) return mapa;
  try {
    const r = await chamaBanco(SB + '/rest/v1/contas?select=nome,cartao_finais&cartao_finais=not.is.null',
      { headers: { apikey: SR, Authorization: 'Bearer ' + SR } });
    if (!r.ok) return mapa;
    for (const c of (await r.json()) || [])
      for (const f of String(c.cartao_finais || '').split(','))
        if (/^\d{4}$/.test(f.trim())) (mapa[f.trim()] = mapa[f.trim()] || []).push(rotuloCadastro(c.nome));
  } catch { /* sem cadastro: o rótulo sai 'nao_lido' */ }
  mapa.__lido = Object.keys(mapa).length > 0;
  return mapa;
}
const emReaisCent = (t) => {
  const r = Number(t && t.amountInAccountCurrency);
  return Number.isFinite(r) && t.amountInAccountCurrency !== null && t.amountInAccountCurrency !== undefined
    ? Math.round(Math.abs(r) * 100) : cent(t && t.amount);
};
const razao = (x, T) => (T ? Math.round(100 * x / T) / 100 : null);
export function estatFinais(txs, bills, hojeISO, cadastro = {}) {
  const posted = txs.filter(t => t && t.status !== 'PENDING');
  const fin = (t) => { const d = String((t.creditCardMetadata || {}).cardNumber == null ? '' : t.creditCardMetadata.cardNumber).replace(/\D/g, ''); return d.length >= 4 ? d.slice(-4) : ''; };
  const op = (t) => String(t.operationType || '');
  const compra = (t) => t.type !== 'CREDIT' && op(t) === 'PAGAMENTO';
  // rótulos pelo volume no ano; o número fica só aqui dentro
  const vol = {};
  for (const t of posted) conta1(vol, fin(t) || 'sem');
  const ordemF = Object.keys(vol).filter(k => k !== 'sem').sort((a, b) => vol[b] - vol[a] || a.localeCompare(b));
  const rot = {}; ordemF.forEach((k, i) => { rot[k] = 'F' + (i + 1); });
  rot[''] = 'sem_final';
  const R = (t) => rot[fin(t)];
  const e = { sem_billId: posted.filter(t => !(t.creditCardMetadata || {}).billId).length,
    billId_desconhecido: posted.filter(t => { const b = (t.creditCardMetadata || {}).billId; return b && !bills.some(x => x.id === b); }).length,
    finais: [], faturas: [],
    resumo: { fechadas_com_transacao: 0, fecha_so_compras: 0, fecha_debitos: 0, fecha_debitos_menos_estornos: 0, fecha_liquido: 0,
              razao_so_compras: {} } };
  for (const k of ordemF.concat(vol.sem ? [''] : [])) {
    const minhas = posted.filter(t => fin(t) === k);
    const ms = minhas.map(t => dia(t.date)).filter(Boolean).sort();
    const cred = {}; minhas.filter(t => t.type === 'CREDIT').forEach(t => conta1(cred, op(t) || '?'));
    const deb = {}; minhas.filter(t => t.type !== 'CREDIT').forEach(t => conta1(deb, op(t) || '?'));
    e.finais.push({ final: rot[k],
      cadastro: k === '' ? '-' : !cadastro.__lido ? 'nao_lido' : (cadastro[k] ? cadastro[k].join('+') : 'nenhum'),
      transacoes: minhas.length, debitos_por_op: deb, creditos_por_op: cred,
      primeiro_mes: ms.length ? ms[0].slice(0, 7) : null, ultimo_mes: ms.length ? ms[ms.length - 1].slice(0, 7) : null });
  }
  const ordem = [...bills].sort((a, b) => String(a.billClosingDate || a.dueDate).localeCompare(String(b.billClosingDate || b.dueDate)));
  ordem.forEach((b, i) => {
    const fecha = dia(b.billClosingDate) || dia(b.dueDate);
    if (!fecha || fecha >= hojeISO) return;
    const minhas = posted.filter(t => (t.creditCardMetadata || {}).billId === b.id);
    if (!minhas.length) return;
    e.resumo.fechadas_com_transacao++;
    const T = cent(b.totalAmount);
    const ant = ordem[i - 1];
    const Tant = ant ? cent(ant.totalAmount) : null;
    const pagAnt = (t) => t.type === 'CREDIT' && op(t) === 'PAGAMENTO' && Tant !== null && Math.abs(emReaisCent(t) - Tant) <= 1;
    const soma = (f) => minhas.filter(f).reduce((s, t) => s + emReaisCent(t), 0);
    const C = soma(compra), D = soma(t => t.type !== 'CREDIT');
    const Est = soma(t => t.type === 'CREDIT' && op(t) === 'ESTORNO');
    const Liq = D - soma(t => t.type === 'CREDIT' && op(t) !== 'PAGAMENTO_FATURA' && !pagAnt(t));
    const perto = (x) => Math.abs(x - T) <= 1;
    if (perto(C)) e.resumo.fecha_so_compras++;
    if (perto(D)) e.resumo.fecha_debitos++;
    if (perto(D - Est)) e.resumo.fecha_debitos_menos_estornos++;
    if (perto(Liq)) e.resumo.fecha_liquido++;
    conta1(e.resumo.razao_so_compras, String(razao(C, T)));
    const porFinal = {};
    for (const t of minhas) {
      const r = R(t);
      const x = porFinal[r] = porFinal[r] || { compras: 0, outros_debitos: 0, creditos: 0, soma_compras: 0 };
      if (compra(t)) { x.compras++; x.soma_compras += emReaisCent(t); }
      else if (t.type !== 'CREDIT') x.outros_debitos++;
      else x.creditos++;
    }
    const linhaF = Object.keys(porFinal).sort().map(r => {
      const x = porFinal[r];
      return r + ' compras ' + x.compras + ' r ' + razao(x.soma_compras, T) + ' outros_deb ' + x.outros_debitos + ' cred ' + x.creditos;
    }).join(' ; ');
    e.faturas.push({ fechamento: fecha.slice(0, 7), total_zero: T === 0,
      por_final: linhaF,
      razao_so_compras: razao(C, T), razao_debitos: razao(D, T), razao_debitos_menos_estornos: razao(D - Est, T),
      razao_liquido: razao(Liq, T),
      credito_pagamento_igual_total_anterior: minhas.filter(pagAnt).length,
      pagamento_fatura: minhas.filter(t => op(t) === 'PAGAMENTO_FATURA').length,
      parcelas: minhas.filter(t => Number((t.creditCardMetadata || {}).totalInstallments) > 1).length,
      moeda_estrangeira: minhas.filter(t => t.amountInAccountCurrency !== null && t.amountInAccountCurrency !== undefined).length,
      encargos_razao: razao((b.financeCharges || []).reduce((s, f) => s + cent(f.amount), 0), T) });
  });
  return e;
}

async function sonda(tipo, env, chamaPluggy, chamaBanco = fetch) {
  if (tipo !== 'cartoes' && tipo !== 'investimentos' && tipo !== 'faturas') return resposta(400, { ok: false, motivo: 'sondagem desconhecida' });
  const ITENS = listaItens(env);
  const out = { versao: VERSAO, tipo, conexoes: [] };
  try {
    const auth = await chamaPluggy('/auth', null, { method: 'POST', body: JSON.stringify({ clientId: env('PLUGGY_CLIENT_ID'), clientSecret: env('PLUGGY_CLIENT_SECRET') }) });
    const apiKey = auth && auth.apiKey;
    if (!apiKey) throw new Error('sem chave de acesso');
    const desde = new Date(Date.now() - 365 * 86400000).toISOString().slice(0, 10);
    for (let i = 0; i < ITENS.length; i++) {
      const cx = { conexao: i + 1 };
      out.conexoes.push(cx);
      try {
        const contas = ((await chamaPluggy('/accounts?itemId=' + encodeURIComponent(ITENS[i]), apiKey)) || {}).results || [];
        cx.contas_por_tipo = {};
        for (const a of contas) conta1(cx.contas_por_tipo, a.type + '/' + a.subtype);
        if (tipo === 'faturas') {
          const cadastro = await finaisDoCadastro(env, chamaBanco);
          let n = 0;
          for (const a of contas.filter(a => a.type === 'CREDIT')) {
            n++;
            const c = { cartao: n };
            try {
              const txs = await lerTransacoes(apiKey, a.id, desde, chamaPluggy);
              const b = await chamaPluggy('/bills?accountId=' + encodeURIComponent(a.id), apiKey);
              c.estat = estatFaturas(txs, (b && b.results) || [], new Date().toISOString().slice(0, 10));
              const fin = estatFinais(txs, (b && b.results) || [], new Date().toISOString().slice(0, 10), cadastro);
              console.log('SONDA FINAIS conexao ' + (i + 1) + ' cartao ' + n + ' ' + JSON.stringify(fin));
            } catch (e) { c.erro = String(e && e.message || e).slice(0, 120); }
            console.log('SONDA conexao ' + (i + 1) + ' ' + JSON.stringify(c));
          }
        } else if (tipo === 'cartoes') {
          cx.cartoes = [];
          const vistos = [];   // por cartão: ids e "data|valor|descrição" (só para contar sobreposição)
          for (const a of contas.filter(a => a.type === 'CREDIT')) {
            const primeiro = !cx.cartoes.length;
            const c = { cartao: cx.cartoes.length + 1, subtipo: a.subtype };
            if (primeiro) c.campos_conta = forma(a);
            let txs = [];
            try { txs = await lerTransacoes(apiKey, a.id, desde, chamaPluggy); c.extrato = estatCartao(txs); }
            catch (e) { c.extrato_erro = String(e && e.message || e).slice(0, 120); }
            if (c.extrato && !primeiro) { delete c.extrato.campos; delete c.extrato.campos_metadata; }
            const ids = new Set(txs.map(t => t.id)), chaves = new Set(txs.map(t => [dia(t.date), t.amount, t.description].join('|')));
            c.sobreposicao = vistos.map((v, j) => ({ com_cartao: j + 1,
              mesmo_id: [...ids].filter(x => v.ids.has(x)).length,
              mesma_data_valor_descricao: [...chaves].filter(x => v.chaves.has(x)).length }));
            vistos.push({ ids, chaves });
            try {
              const b = await chamaPluggy('/bills?accountId=' + encodeURIComponent(a.id), apiKey);
              const bs = (b && b.results) || [];
              const idsF = new Set(bs.map(x => x.id));
              const ligadas = txs.filter(t => t.creditCardMetadata && t.creditCardMetadata.billId);
              c.faturas = { quantidade: bs.length, tem_next: !!(b && b.next), total_paginas: b && b.totalPages,
                transacoes_com_fatura_conhecida: ligadas.filter(t => idsF.has(t.creditCardMetadata.billId)).length,
                transacoes_com_fatura_desconhecida: ligadas.filter(t => !idsF.has(t.creditCardMetadata.billId)).length,
                faturas_sem_transacao: bs.filter(x => !ligadas.some(t => t.creditCardMetadata.billId === x.id)).length };
              if (primeiro) c.faturas.campos = uniaoFormas(bs);
              if (primeiro) c.faturas.campos_encargos = uniaoFormas(bs.flatMap(x => x.financeCharges || []));
              if (primeiro) c.faturas.campos_pagamentos = uniaoFormas(bs.flatMap(x => x.payments || []));
            } catch (e) { c.faturas_erro = String(e && e.message || e).slice(0, 120); }
            cx.cartoes.push(c.cartao);
            console.log('SONDA conexao ' + (i + 1) + ' ' + JSON.stringify(c));
          }
        } else {
          const inv = ((await chamaPluggy('/investments?itemId=' + encodeURIComponent(ITENS[i]) + '&pageSize=500', apiKey)) || {}).results || [];
          cx.investimentos = { quantidade: inv.length, por_tipo: {}, campos: uniaoFormas(inv) };
          for (const x of inv) conta1(cx.investimentos.por_tipo, x.type + '/' + x.subtype);
          const amostra = [];
          for (const x of inv.slice(0, 5)) {
            try { const r = await chamaPluggy('/investments/' + encodeURIComponent(x.id) + '/transactions?pageSize=500', apiKey); amostra.push(...((r && r.results) || [])); }
            catch (e) { cx.movimentos_erro = String(e && e.message || e).slice(0, 120); }
          }
          const porTipo = {}; for (const m of amostra) conta1(porTipo, m.type + '/' + (m.movementType || '-'));
          cx.movimentos = { amostra_de: Math.min(5, inv.length), quantidade: amostra.length, por_tipo: porTipo, campos: uniaoFormas(amostra) };
          console.log('SONDA conexao ' + (i + 1) + ' ' + JSON.stringify(cx));
          delete cx.investimentos.campos; delete cx.movimentos.campos;
        }
      } catch (e) { cx.erro = String(e && e.message || e).slice(0, 120); }
    }
  } catch (e) { out.erro = String(e && e.message || e).slice(0, 120); }
  console.log('SONDA ' + JSON.stringify(out));
  return resposta(200, { ok: true, sonda: tipo, registrada: true, versao: VERSAO });
}

if (typeof Deno !== 'undefined' && typeof Deno.serve === 'function') Deno.serve((req) => trata(req));
