(() => {
  'use strict';
  const CHAVE = 'orcamento-demo-v1';
  const reais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const CATEGORIAS = { mercado: 'Alimentação', supermercado: 'Alimentação', comida: 'Alimentação', almoço: 'Alimentação', restaurante: 'Alimentação', ifood: 'Alimentação', uber: 'Transporte', ônibus: 'Transporte', gasolina: 'Transporte', combustível: 'Transporte', aluguel: 'Moradia', luz: 'Moradia', água: 'Moradia', internet: 'Moradia', farmácia: 'Saúde', remédio: 'Saúde', consulta: 'Saúde', curso: 'Educação', livro: 'Educação', cinema: 'Lazer', netflix: 'Lazer', salário: 'Salário', freela: 'Renda extra' };
  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  let lancs = carregar();

  function carregar() { try { return JSON.parse(localStorage.getItem(CHAVE)) || []; } catch (e) { return []; } }
  function salvar() { try { localStorage.setItem(CHAVE, JSON.stringify(lancs)); } catch (e) { /* sem persistência */ } }

  // Interpreta "gastei 50 reais com mercado" / "recebi 3000 de salário". Sem IA paga: regras simples.
  function interpretar(texto) {
    const t = norm(String(texto || '').trim());
    if (!t) return { erro: 'Escreva um lançamento, por exemplo: gastei 50 reais com mercado.' };
    const m = t.match(/(\d+(?:[.,]\d{1,2})?)/);
    if (!m) return { erro: 'Não encontrei o valor. Inclua um número, como 50 ou 12,90.' };
    const valor = Math.round(parseFloat(m[1].replace(',', '.')) * 100);
    if (!(valor > 0)) return { erro: 'O valor deve ser maior que zero.' };
    const receita = /\b(recebi|receita|ganhei|entrou|salario|salário|freela)\b/.test(t);
    const despesa = /\b(gastei|paguei|comprei|despesa|saiu)\b/.test(t);
    if (!receita && !despesa) return { erro: 'Diga se foi gasto ou recebimento: "gastei" ou "recebi".' };
    let categoria = 'Outros';
    for (const [chave, cat] of Object.entries(CATEGORIAS)) { if (t.includes(norm(chave))) { categoria = cat; break; } }
    const descricao = t.replace(m[1], '').replace(/\b(gastei|paguei|comprei|recebi|reais|reas|rs|r|com|de|em|no|na)\b/g, '').replace(/\s+/g, ' ').trim();
    return { lancamento: { tipo: receita ? 'receita' : 'despesa', valor, categoria, descricao: descricao || categoria, data: new Date().toLocaleDateString('pt-BR') } };
  }

  function desenhar() {
    const receitas = lancs.filter((l) => l.tipo === 'receita').reduce((a, l) => a + l.valor, 0);
    const despesas = lancs.filter((l) => l.tipo === 'despesa').reduce((a, l) => a + l.valor, 0);
    document.getElementById('receitas').textContent = reais.format(receitas / 100);
    document.getElementById('despesas').textContent = reais.format(despesas / 100);
    document.getElementById('saldo').textContent = reais.format((receitas - despesas) / 100);
    const cat = {};
    lancs.filter((l) => l.tipo === 'despesa').forEach((l) => { cat[l.categoria] = (cat[l.categoria] || 0) + l.valor; });
    const ul = document.getElementById('categorias'); ul.replaceChildren();
    Object.entries(cat).sort((a, b) => b[1] - a[1]).forEach(([c, v]) => { const li = document.createElement('li'); li.textContent = c + ': ' + reais.format(v / 100); ul.append(li); });
    if (!Object.keys(cat).length) { const li = document.createElement('li'); li.textContent = 'Sem despesas registradas.'; ul.append(li); }
    const lista = document.getElementById('lista'); lista.replaceChildren();
    lancs.forEach((l, i) => {
      const li = document.createElement('li');
      const span = document.createElement('span');
      span.textContent = l.data + ' · ' + (l.tipo === 'receita' ? '+' : '−') + reais.format(l.valor / 100) + ' · ' + l.categoria + ' · ' + l.descricao;
      const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Excluir';
      b.addEventListener('click', () => { lancs.splice(i, 1); salvar(); desenhar(); });
      li.append(span, b); lista.append(li);
    });
    document.getElementById('vazio').hidden = lancs.length > 0;
  }

  function msg(t, erro) { const el = document.getElementById('msg'); el.textContent = t; el.className = 'demo-msg' + (erro ? ' erro' : ''); }

  function registrar(texto) {
    const r = interpretar(texto);
    if (r.erro) { msg(r.erro, true); return; }
    lancs.unshift(r.lancamento); salvar(); desenhar();
    msg((r.lancamento.tipo === 'receita' ? 'Receita' : 'Despesa') + ' registrada em ' + r.lancamento.categoria + '.');
    document.getElementById('texto').value = '';
  }

  document.getElementById('registrar').addEventListener('click', () => registrar(document.getElementById('texto').value));
  document.getElementById('texto').addEventListener('keydown', (e) => { if (e.key === 'Enter') registrar(e.target.value); });
  document.getElementById('zerar').addEventListener('click', () => { if (!confirm('Apagar todos os lançamentos desta demonstração?')) return; lancs = []; salvar(); desenhar(); });

  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  const botao = document.getElementById('microfone');
  if (!Rec) { botao.disabled = true; msg('Reconhecimento de voz indisponível neste navegador. Use o campo de texto.', true); }
  else {
    const rec = new Rec(); rec.lang = 'pt-BR'; rec.interimResults = false;
    botao.addEventListener('click', () => { msg('Ouvindo… diga o lançamento.'); try { rec.start(); } catch (e) { msg('Aguarde e tente de novo.', true); } });
    rec.addEventListener('result', (ev) => { const fala = ev.results[0][0].transcript; document.getElementById('texto').value = fala; registrar(fala); });
    rec.addEventListener('error', () => msg('Não consegui ouvir. Verifique o microfone e tente de novo.', true));
  }
  desenhar();
})();
