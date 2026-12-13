/* ============================================================
   regras.js — regras de subcategoria por fornecedor
   v2026.12.13-a

   Uma regra diz: "lançamento NOVO deste fornecedor nasce com esta
   categoria e esta subcategoria". Ex.: Polonis -> Saúde / Nutricionista.

   - A regra mora na tabela public.regras_fornecedor (criada em 13/dez,
     fechada: RLS + policy jr_authenticated, sem nenhum privilégio para
     anon). Quem mexe nela é a tela Fornecedores.
   - Ela só PREENCHE o formulário. O Roberto continua podendo trocar
     antes de gravar. O histórico não é tocado: decisão dele em 13/dez.
   - Esta é a ÚNICA cópia da regra de casamento. Lançamentos, E-mails e
     Conciliação chamam JRRegras.para(nome). Não copiar a lógica para
     dentro das telas (ver "a lição que custou mais caro" na regra do IR).

   Casamento: pelo nome sem o "(2/3)" das parcelas, sem acento, sem
   pontuação, sem espaço e em minúsculas ("Body Tech" = "BodyTech").
   Igualdade exata da chave; não usa "parecido", para não aplicar regra
   de um fornecedor em outro.

   Sem sessão ou com a leitura falhando, não há regra: o formulário
   funciona como antes. Zero linhas aqui é normal (nenhuma regra ligada),
   ao contrário da tabela categorias — o pior caso é não pré-preencher.
   ============================================================ */
'use strict';
window.JRRegras = (function () {
  const SB = 'https://tggtktjblunlbsjbhlls.supabase.co';
  let porChave = {};          // chave -> regra ativa
  let carregou = false, erro = null, _prom = null;
  const ouvintes = [];

  function chave(nome) {
    return String(nome == null ? '' : nome)
      .replace(/\s*\(\d+\s*\/\s*\d+\)\s*$/, '')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, '');
  }

  function headers() {
    if (window.JRAuth && JRAuth.headers) return JRAuth.headers();
    return null;
  }

  async function carregar(forcar) {
    if (_prom && !forcar) return _prom;
    _prom = (async function () {
      const h = headers();
      if (!h) { erro = 'sem auth.js'; return false; }
      try {
        const r = await fetch(SB + '/rest/v1/regras_fornecedor?select=fornecedor,chave,categoria,subcategoria,ativo&ativo=eq.true&limit=5000', { headers: h });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const linhas = await r.json();
        const m = {};
        (linhas || []).forEach(function (x) { if (x && x.chave && x.categoria) m[x.chave] = x; });
        porChave = m; carregou = true; erro = null;
        ouvintes.forEach(function (f) { try { f(); } catch (e) {} });
        return true;
      } catch (e) {
        erro = e.message || String(e); porChave = {}; carregou = false;
        console.warn('regras_fornecedor:', erro);
        return false;
      }
    })();
    return _prom;
  }

  // Regra ativa do fornecedor, ou null.
  function para(nome) {
    const k = chave(nome);
    return k && porChave[k] ? porChave[k] : null;
  }

  // Chamado quando as regras chegam (a tela pode ter montado antes).
  function aoCarregar(f) { if (typeof f === 'function') ouvintes.push(f); }

  // Texto curto para mostrar embaixo do campo.
  function rotulo(r, rotuloSub) {
    if (!r) return '';
    return '📌 Regra do fornecedor: ' + (rotuloSub || r.subcategoria || r.categoria);
  }

  return {
    chave, carregar, para, aoCarregar, rotulo,
    estado: function () { return { carregou, erro, total: Object.keys(porChave).length }; },
    VERSION: 'v2026.12.13-a'
  };
})();
