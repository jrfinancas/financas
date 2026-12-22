/* ============================================================
   reserva.js — meses de reserva e regra dos 10% do líquido
   v2026.12.22-a

   Especificação: claude/regra-dos-10-e-meses-de-reserva.md (19/dez/2026),
   com as escolhas do Roberto em 20/dez:
     1. o 13º entra na regra dos 10%;
     2. o adiantamento conta uma vez só, no holerite do fechamento do mês,
        sobre o líquido do mês inteiro (adiantamento + saldo);
     3. IR e INSS retidos no holerite (inclusive os do 13º) ficam FORA do
        gasto mensal da reserva: somem junto com o salário;
     4. gasto = média dos últimos 6 meses fechados (decisão dele na conversa
        com o Claude do chat, 20/dez, depois da primeira versão com 3 meses
        e a média do ano: 6 meses cobre o período na empresa atual);
     5. liquidez por ativo, pré-marcada pelo tipo e corrigida por ele no ✎.
   A rescisão fica inteira fora da regra (decisão dele, 19/dez).

   O dia de hoje em São Paulo também mora aqui (JRReserva.hojeSP), para
   Lançamentos, Investimentos, Contas, Faturas e E-mails usarem o mesmo.

   Este arquivo é a ÚNICA cópia destas regras. Investimentos e Lançamentos
   chamam JRReserva. O saldo das contas também mora aqui: a tela Contas usa
   JRReserva.movimentosContas, para não haver uma segunda conta de saldo.

   Tudo aqui é função pura: recebe as linhas já lidas do banco e devolve
   números. Nada lê nem grava no banco.
   ============================================================ */
'use strict';
(function (raiz) {

  // ---------- Dia de hoje em São Paulo (22/dez/2026) ----------
  // A ÚNICA fonte do "hoje" das telas que gravam data ou calculam saldo.
  // O dia UTC (toISOString) vira o dia seguinte entre 21h e meia-noite em
  // São Paulo: lançamento nascia datado de amanhã (e ficava fora do saldo) e
  // a posição dos Investimentos era gravada com a data de amanhã.
  // Se o navegador não souber o fuso, cai no dia UTC (o comportamento antigo).
  function hojeSP() {
    try { return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }); }
    catch (e) { return new Date().toISOString().slice(0, 10); }
  }

  // ---------- Saldo das contas (antes só em contas.html) ----------
  // Regras: conta comum -> entrada soma, despesa subtrai, transferência sai.
  //         cartão de crédito -> saldo é DÍVIDA: despesa soma, estorno e
  //         pagamento de fatura subtraem.
  // txs: lançamentos desde a data de partida mais antiga, com
  // date, account, amount, type, is_fatura_payment, fatura_cartao.
  function movimentosContas(contas, txs, hoje) {
    const mov = {}, aVencer = {};
    const acha = id => contas.find(x => x.id === id);
    const isCartao = id => { const c = acha(id); return !!(c && c.tipo === 'cartao'); };
    for (const t of txs) {
      const cc = acha(t.account);
      if (cc && cc.data_encerramento && t.date > cc.data_encerramento) continue; // após o encerramento, ignora
      if (t.date > hoje) {            // parcelas futuras: fora do saldo, mostradas à parte
        if (t.type !== 'income' && !t.is_fatura_payment) aVencer[t.account] = (aVencer[t.account] || 0) + parseFloat(t.amount || 0);
        continue;
      }
      const val = parseFloat(t.amount || 0);
      const base = (cc || {}).data_base || '2026-05-01';
      // Pagamento de fatura: sai da conta de origem E abate a dívida do cartão
      if (t.is_fatura_payment) {
        if (t.date >= base) mov[t.account] = (mov[t.account] || 0) - val;
        if (t.fatura_cartao) {
          const bc = (acha(t.fatura_cartao) || {}).data_base || '2026-05-01';
          if (t.date >= bc) mov[t.fatura_cartao] = (mov[t.fatura_cartao] || 0) - val;
        }
        continue;
      }
      if (!cc) continue;
      if (t.date < base) continue;
      if (isCartao(t.account)) {
        mov[t.account] = (mov[t.account] || 0) + (t.type === 'income' ? -val : val);
      } else {
        if (t.type === 'income') mov[t.account] = (mov[t.account] || 0) + val;
        else mov[t.account] = (mov[t.account] || 0) - val;   // despesa e transferência saem
      }
    }
    return { mov, aVencer };
  }
  function saldoConta(c, mov) {
    const temBase = c.data_base != null && c.saldo_base != null;
    return temBase ? (parseFloat(c.saldo_base || 0) + (mov[c.id] || 0)) : parseFloat(c.saldo_inicial || 0);
  }

  // ---------- Gasto mensal ----------
  // Mesmo critério do Dashboard (despesa, sem a categoria transferência:
  // aplicação, amortização e pagamento de fatura ficam fora), menos o IR e o
  // INSS retidos no holerite (escolha 3 do Roberto, 20/dez).
  const RETIDO_FOLHA = ['ir_folha', 'inss_folha', 'ir_13', 'inss_13'];
  function contaNoGasto(t) {
    if (t.type !== 'expense') return false;
    if (t.category === 'transferencia') return false;
    if (t.is_payslip && RETIDO_FOLHA.includes(t.subcategory)) return false;
    return true;
  }
  function mesAnterior(ym, n) {
    let [y, m] = ym.split('-').map(Number);
    m -= n; while (m < 1) { m += 12; y--; }
    return y + '-' + String(m).padStart(2, '0');
  }
  // txs: despesas dos últimos meses (a função filtra). Média dos últimos
  // N meses FECHADOS (o mês corrente não conta). Devolve também as despesas
  // SEM CATEGORIA do período: entram no gasto, mas em 20/dez a maioria delas
  // era aplicação e movimento entre contas lançados sem categoria, então a
  // tela avisa para o Roberto classificar.
  const MESES_GASTO = 6;
  function gastoMensal(txs, hoje, n) {
    n = n || MESES_GASTO;
    const mesHoje = hoje.slice(0, 7);
    const meses = []; for (let k = n; k >= 1; k--) meses.push(mesAnterior(mesHoje, k));
    const porMes = {}; let semCat = 0, nSemCat = 0;
    for (const t of txs) {
      if (!contaNoGasto(t)) continue;
      const ym = String(t.date || '').slice(0, 7);
      if (!meses.includes(ym)) continue;
      const v = parseFloat(t.amount || 0);
      porMes[ym] = (porMes[ym] || 0) + v;
      if (!t.category) { semCat += v; nSemCat++; }
    }
    const r2 = v => Math.round(v * 100) / 100;
    const soma = meses.reduce((s, ym) => s + (porMes[ym] || 0), 0);
    return { valor: r2(soma / n), meses: meses, n: n, porMes: porMes,
      semCategoria: { n: nSemCat, valor: r2(semCat) } };
  }

  // ---------- Liquidez dos ativos ----------
  const LIQUIDEZ = {
    diaria: 'Resgate diário',
    diaria_marcacao: 'Resgate diário a preço de mercado',
    vencimento: 'Resgate só no vencimento'
  };
  // Sugestão pelo tipo (escolha 5): usada só na pré-marcação e como valor
  // inicial no cadastro. O que vale é o que está gravado no ativo.
  function liquidezPorTipo(tipo) {
    if (tipo === 'tesouro' || tipo === 'acao') return 'diaria_marcacao';
    if (tipo === 'poupanca' || tipo === 'fundo') return 'diaria';
    if (['cdb', 'lca_lci', 'cra_cri', 'debenture'].includes(tipo)) return 'vencimento';
    return null; // 'outro': ele escolhe
  }

  // ---------- O que dá para resgatar ----------
  // ativos: os abertos (ativo=true). contas: com tipo e saldo já calculado
  // (campo saldo). margem: a do Fluxo de Caixa, neste aparelho.
  function reserva(ativos, contas, margem, hoje) {
    const r2 = v => Math.round(v * 100) / 100;
    let diaria = 0, marcacao = 0, vencido = 0, presos = 0;
    const semLiquidez = [];
    for (const a of ativos) {
      if (a.ativo === false) continue;
      const v = parseFloat(a.valor_atual || 0);
      const venc = a.vencimento ? String(a.vencimento).slice(0, 10) : '';
      if (a.liquidez === 'diaria') diaria += v;
      else if (a.liquidez === 'diaria_marcacao') marcacao += v;
      else if (a.liquidez === 'vencimento') {
        if (venc && venc <= hoje) vencido += v;  // já venceu: o dinheiro está liberado
        else presos += v;
      } else semLiquidez.push({ id: a.id, nome: a.nome, valor: v });
    }
    let poupInv = 0, correntes = 0, cartoes = 0, previdencia = 0;
    for (const c of contas) {
      if (c.data_encerramento) continue;
      const s = parseFloat(c.saldo || 0);
      // Previdência (PGBL/VGBL) não é reserva: o resgate só vale depois da
      // carência do plano e, no PGBL, o IR incide sobre o valor total.
      // A conta é do tipo investimento; reconhecida pelo nome. 20/dez, pedido
      // do Roberto. Fica fora da conta e aparece em linha própria.
      if (ehPrevidencia(c)) { previdencia += s; continue; }
      if (c.tipo === 'poupanca' || c.tipo === 'investimento') poupInv += s;
      else if (c.tipo === 'corrente' || c.tipo === 'dinheiro') correntes += s;
      else if (c.tipo === 'cartao') cartoes += s;      // dívida: positivo = devendo
      // 'internacional' (Wise) fica fora até a moeda estrangeira existir no app
    }
    const m = Math.max(0, parseFloat(margem) || 0);
    const correntesLivre = Math.max(0, correntes - m);
    const divida = Math.max(0, cartoes);
    const total = Math.max(0, diaria + marcacao + vencido + poupInv + correntesLivre - divida);
    return {
      total: r2(total), diaria: r2(diaria), marcacao: r2(marcacao), vencido: r2(vencido),
      presos: r2(presos), poupInv: r2(poupInv), correntes: r2(correntes),
      correntesLivre: r2(correntesLivre), margem: r2(m), cartoes: r2(divida), previdencia: r2(previdencia),
      semLiquidez: semLiquidez
    };
  }
  function ehPrevidencia(c) {
    return /previd|pgbl|vgbl/i.test(String(c.id || '') + ' ' + String(c.nome || ''));
  }
  function meses(total, gasto) {
    if (!(gasto > 0)) return null;
    return Math.round(total / gasto * 10) / 10;
  }

  // ---------- Regra dos 10% ----------
  // O "Líquido" da tela do holerite é bruto menos TODOS os descontos, e o
  // adiantamento (salarial ou 1ª parcela do 13º) entra como desconto. Então
  // aquele número é só o saldo do fim do mês. O líquido do mês inteiro soma
  // o adiantamento de volta (escolha 2: conta uma vez, no fechamento).
  // inc/ded: linhas {lbl, amt}. adiantRotulos: os rótulos que são adiantamento.
  function liquidoDoMes(inc, ded, adiantRotulos) {
    const soma = l => l.reduce((s, x) => s + (Math.abs(parseFloat(x.amt)) || 0), 0);
    const ad = ded.filter(x => adiantRotulos.includes(x.lbl));
    const liquido = soma(inc) - soma(ded) + soma(ad);
    return Math.round(liquido * 100) / 100;
  }
  function dezPorCento(liquido) {
    if (!(liquido > 0)) return 0;
    return Math.round(liquido * 10) / 100;   // 10%, em centavos
  }
  // Holerite de rescisão: o memo começa com 'Holerite Rescisão'.
  function ehRescisao(memo) { return /^Holerite Rescis[aã]o\b/i.test(String(memo || '')); }
  // O adiantamento abatido fica escrito no memo da linha de entrada pelo
  // próprio app: '(líquido de adiantamento de R$ 1.234,56)' ou
  // '(líquido de 1ª parcela de R$ ...)'.
  function abatidoNoMemo(memo) {
    let s = 0;
    const re = /l[ií]quido de (?:adiantamento|1\u00aa parcela) de R\$ ([\d.]+,\d{2})/g;
    let m;
    while ((m = re.exec(String(memo || '')))) s += parseFloat(m[1].replace(/\./g, '').replace(',', '.')) || 0;
    return s;
  }
  // Meta do ano: 10% do líquido de todos os holerites do ano (data de
  // pagamento), fora os de rescisão. aplicacoes: lançamentos de aplicação do
  // ano feitos pelo módulo de Investimentos (memo 'Aplicação - ...').
  function metaDoAno(holerites, aplicacoes, ano) {
    let liquido = 0;
    for (const t of holerites) {
      if (!t.is_payslip || String(t.date || '').slice(0, 4) !== ano) continue;
      if (ehRescisao(t.memo)) continue;
      const v = parseFloat(t.amount || 0);
      if (t.type === 'income') liquido += v + abatidoNoMemo(t.memo);
      else if (t.type === 'expense') liquido -= v;
    }
    const aplicado = aplicacoes
      .filter(t => String(t.date || '').slice(0, 4) === ano && t.type === 'expense'
        && t.category === 'transferencia' && /^Aplica[cç][aã]o - /.test(String(t.memo || '')))
      .reduce((s, t) => s + parseFloat(t.amount || 0), 0);
    const r2 = v => Math.round(v * 100) / 100;
    const meta = r2(Math.max(0, liquido) * 0.10);
    return { liquido: r2(liquido), meta: meta, aplicado: r2(aplicado),
      falta: r2(Math.max(0, meta - aplicado)), pct: meta > 0 ? Math.min(100, Math.round(aplicado / meta * 100)) : null };
  }

  const api = { hojeSP, movimentosContas, saldoConta, contaNoGasto, gastoMensal, ehPrevidencia, MESES_GASTO, LIQUIDEZ, liquidezPorTipo,
    reserva, meses, liquidoDoMes, dezPorCento, ehRescisao, abatidoNoMemo, metaDoAno, RETIDO_FOLHA };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  raiz.JRReserva = api;
})(typeof window !== 'undefined' ? window : globalThis);
