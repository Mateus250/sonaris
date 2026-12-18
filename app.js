{
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const BRL = new Intl.NumberFormat('pt-BR', {style:'currency', currency:'BRL'});
const money = n => BRL.format(Number(n) || 0);
const pad = n => String(n).padStart(2, '0');
const dnow = new Date();
const ymNow = `${dnow.getFullYear()}-${pad(dnow.getMonth() + 1)}`;
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const ymShift = (ym, k) => { const [y, m] = ym.split('-').map(Number); const d = new Date(y, m - 1 + k, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
const ymLabel = (ym, opt = {month:'long', year:'numeric'}) => { const [y, m] = ym.split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString('pt-BR', opt); };
const brDate = s => { const p = String(s || '').split('-'); return p.length === 3 ? `${p[2]}/${p[1]}` : ''; };

const INST = [['Violão','var(--i1)'],['Guitarra','var(--i2)'],['Contrabaixo','var(--i3)'],['Teclado','var(--i4)'],['Piano','var(--i5)'],['Bateria','var(--i6)'],['Canto','var(--i7)'],['Violino','var(--i8)'],['Flauta','var(--i9)'],['Saxofone','var(--i10)'],['Outro','var(--i11)']];
const COR = Object.fromEntries(INST);
const cor = i => COR[i] || COR.Outro;
const ORIG = ['Igreja','Indicação','Redes sociais','Outro'];
const ORIGC = {'Igreja':'var(--i2)','Indicação':'var(--amb)','Redes sociais':'var(--i7)','Outro':'var(--i11)'};
const DIAS = ['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
const TURNOS = ['Manhã','Tarde','Noite'];
const STATUS = {ativo:'Ativo', espera:'Lista de espera', inativo:'Inativo'};
const stOf = a => STATUS[a.status] ? a.status : 'ativo';

const S = {alunos:[], pags:[], cfg:{mensalidade:50}, ready:false, view:'painel', mes:ymNow, q:'', fi:'', fs:'todos', edit:null, ro:false};
const CFG = window.ESCOLA_CONFIG || {};
const valor = a => (typeof a.valor === 'number' && a.valor >= 0) ? a.valor : S.cfg.mensalidade;
const initials = n => String(n || '?').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
const arr = v => Array.isArray(v) ? v.filter(x => typeof x === 'string') : [];

/* ---------- toast ---------- */
let tt;
function toast(msg, action, fn) {
  const t = $('#toast');
  t.innerHTML = '';
  const s = document.createElement('span'); s.textContent = msg; t.append(s);
  if (action) { const b = document.createElement('button'); b.type = 'button'; b.textContent = action; b.onclick = () => { t.classList.remove('on'); fn(); }; t.append(b); }
  t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), action ? 6000 : 3200);
}

/* ---------- writes ---------- */
async function w(fn) {
  if (!sess) { showLogin(); return false; }
  try { await fn(); return true; }
  catch (e) {
    console.error(e);
    if (e?.code === 'auth') { toast('Seu usuário ou senha mudou. Entre de novo.'); sair(); }
    else toast('Não consegui salvar na planilha. Confira a internet e tente de novo.');
    return false;
  }
}

/* ---------- count up ---------- */
function countTo(el, v, fmt) {
  const from = Number(el.dataset.v || 0); el.dataset.v = v;
  if (from === v || matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = fmt(v); return; }
  const t0 = performance.now(), dur = 700;
  const step = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - (1 - k) ** 3; el.textContent = fmt(from + (v - from) * e); if (k < 1) requestAnimationFrame(step); else el.textContent = fmt(v); };
  requestAnimationFrame(step);
}
const int = n => String(Math.round(n));

/* ---------- donut ---------- */
function donut(host, items, label, totalText) {
  const R = 80, C = 2 * Math.PI * R;
  const sum = items.reduce((s, i) => s + i.v, 0);
  const first = !host.dataset.drawn; host.dataset.drawn = 1;
  if (!sum) {
    host.innerHTML = `<div class="donutbox"><div class="dwrap"><svg viewBox="0 0 220 220" aria-hidden="true"><circle r="${R}" cx="110" cy="110" fill="none" stroke="var(--soft)" stroke-width="30"/></svg><div class="dc"><span>${esc(label)}</span><b>${esc(totalText)}</b></div></div><div class="empty"><b>Nada por aqui ainda</b>Cadastre alunos ativos para o gráfico aparecer.</div></div>`;
    return;
  }
  let acc = 0;
  const gap = items.length > 1 ? 2.5 : 0;
  const segs = items.map((it, k) => { const len = C * it.v / sum; const s = `<circle class="seg" data-k="${k}" r="${R}" cx="110" cy="110" style="stroke:${it.c}" stroke-dashoffset="${-acc}" stroke-dasharray="${first ? 0 : Math.max(len - gap, .01)} ${C}" data-len="${Math.max(len - gap, .01)}"><title>${esc(it.n)}</title></circle>`; acc += len; return s; }).join('');
  const leg = items.map((it, k) => `<li data-k="${k}" tabindex="0"><i style="background:${it.c}"></i><span>${esc(it.n)}</span><b>${esc(it.t)}</b><em>${Math.round(it.v / sum * 1000) / 10}%</em></li>`).join('').replace(/(\d)\.(\d)%/g, '$1,$2%');
  host.innerHTML = `<div class="donutbox"><div class="dwrap"><svg viewBox="0 0 220 220" role="img" aria-label="${esc(label)}">${segs}</svg><div class="dc"><span></span><b></b></div></div><ul class="leg">${leg}</ul></div>`;
  const box = host.firstElementChild, cs = host.querySelector('.dc span'), cb = host.querySelector('.dc b');
  const center = k => { if (k == null) { cs.textContent = label; cb.textContent = totalText; } else { const it = items[k]; cs.textContent = it.n; cb.textContent = it.t; } };
  center(null);
  const hl = k => { box.classList.toggle('dim', k != null); host.querySelectorAll('[data-k]').forEach(e => e.classList.toggle('hl', k != null && e.dataset.k == k)); center(k); };
  let pinned = null;
  host.querySelectorAll('[data-k]').forEach(e => {
    e.addEventListener('mouseenter', () => hl(+e.dataset.k));
    e.addEventListener('mouseleave', () => hl(pinned));
    e.addEventListener('focus', () => hl(+e.dataset.k));
    e.addEventListener('blur', () => hl(pinned));
    e.addEventListener('click', () => { pinned = pinned === +e.dataset.k ? null : +e.dataset.k; hl(pinned); });
  });
  if (first) requestAnimationFrame(() => requestAnimationFrame(() => host.querySelectorAll('.seg').forEach(s => s.setAttribute('stroke-dasharray', `${s.dataset.len} ${C}`))));
}

/* ---------- bars ---------- */
function bars(host, rows, emptyMsg) {
  if (!rows.length) { host.innerHTML = `<div class="empty">${esc(emptyMsg)}</div>`; return; }
  const max = Math.max(1, ...rows.map(r => r.v));
  const first = !host.dataset.drawn; host.dataset.drawn = 1;
  host.innerHTML = rows.map(r => `<div class="bar"><span>${esc(r.n)}</span><span class="bt"><i style="background:${r.c};${first ? '' : 'width:' + (r.v / max * 100) + '%'}" data-w="${r.v / max * 100}"></i></span><b>${esc(r.t ?? r.v)}</b></div>`).join('');
  if (first) requestAnimationFrame(() => requestAnimationFrame(() => host.querySelectorAll('i').forEach(i => i.style.width = i.dataset.w + '%')));
}

/* ---------- painel ---------- */
function renderPainel() {
  const ativos = S.alunos.filter(a => stOf(a) === 'ativo');
  const espera = S.alunos.filter(a => stOf(a) === 'espera');
  const prev = ativos.reduce((s, a) => s + valor(a), 0);
  const recM = S.pags.filter(p => p.mes === ymNow);
  const rec = recM.reduce((s, p) => s + (Number(p.valor) || 0), 0);
  countTo($('#k-ativos'), ativos.length, int);
  $('#k-ativos-s').textContent = S.alunos.length ? `${S.alunos.length} cadastrados no total` : 'nenhum cadastrado ainda';
  countTo($('#k-prev'), prev, money);
  $('#k-prev-s').textContent = `${money(prev * 12)} em 12 meses`;
  $('#k-rec-l').textContent = `Recebido em ${ymLabel(ymNow, {month:'long'})}`;
  countTo($('#k-rec'), rec, money);
  $('#k-rec-s').textContent = ativos.length ? `${recM.length} de ${ativos.length} pagaram` : '\u00a0';
  countTo($('#k-esp'), espera.length, int);

  const g = {};
  ativos.forEach(a => { const i = COR[a.instrumento] ? a.instrumento : 'Outro'; g[i] = (g[i] || 0) + valor(a); });
  const items = Object.entries(g).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([n, v]) => ({n, v, c:cor(n), t:money(v)}));
  donut($('#d-inst'), items, 'Total por mês', money(prev));

  bars($('#b-orig'), ORIG.map(o => ({n:o, v:ativos.filter(a => (ORIG.includes(a.origem) ? a.origem : 'Outro') === o).length, c:ORIGC[o]})).filter(r => r.v), 'Os gráficos aparecem quando houver alunos ativos.');
  const disp = S.alunos.filter(a => stOf(a) !== 'inativo');
  bars($('#b-turno'), TURNOS.map(t => ({n:t, v:disp.filter(a => arr(a.turnos).includes(t)).length, c:'var(--amb)'})).filter(r => r.v), 'Marque turnos no cadastro dos alunos.');
  bars($('#b-dias'), DIAS.map(t => ({n:t, v:disp.filter(a => arr(a.dias).includes(t)).length, c:'var(--i2)'})).filter(r => r.v), '');
  if (!disp.some(a => arr(a.dias).length)) $('#b-dias').innerHTML = '';

  const rc = [...S.alunos].sort((a, b) => (b.criadoEm || 0) - (a.criadoEm || 0)).slice(0, 6);
  $('#recent').innerHTML = rc.length ? rc.map(a => `<li><span class="av" style="--c:${cor(a.instrumento)};width:38px;height:38px;font-size:14px">${esc(initials(a.nome))}</span><span><span class="nm">${esc(a.nome)}</span><small>${esc(a.instrumento || 'Sem instrumento')} · ${esc(STATUS[stOf(a)])}</small></span></li>`).join('') : `<li class="empty" style="display:block"><b>Nenhum aluno ainda</b>Vá em Alunos e toque em “Novo aluno”.</li>`;
}

/* ---------- alunos ---------- */
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function filtered() {
  const q = norm(S.q);
  return S.alunos.filter(a => (S.fs === 'todos' || stOf(a) === S.fs) && (!S.fi || (COR[a.instrumento] ? a.instrumento : 'Outro') === S.fi) && (!q || norm([a.nome, a.indicacao, a.instrumento, a.telefone, a.origem, a.obs].join(' ')).includes(q))).sort((a, b) => String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR'));
}
function waLink(tel) { let d = String(tel || '').replace(/\D/g, ''); if (d.length < 10) return ''; if (d.length <= 11) d = '55' + d; return 'https://wa.me/' + d; }
function renderAlunos() {
  const list = filtered();
  const host = $('#lista');
  if (!S.ready && !S.alunos.length) { host.innerHTML = `<div class="empty card" style="grid-column:1/-1"><b>Carregando alunos…</b></div>`; $('#count').textContent = ''; return; }
  $('#count').textContent = `${list.length} ${list.length === 1 ? 'aluno' : 'alunos'}${list.length !== S.alunos.length ? ' de ' + S.alunos.length : ''}`;
  if (!list.length) {
    host.innerHTML = S.alunos.length ? `<div class="empty card" style="grid-column:1/-1"><b>Ninguém encontrado</b>Tente outra busca ou filtro.</div>` : `<div class="empty card" style="grid-column:1/-1"><b>Nenhum aluno cadastrado</b>Comece pelo primeiro aluno da escola.<div style="margin-top:14px"><button class="btn pri" type="button" data-new>Cadastrar primeiro aluno</button></div></div>`;
    return;
  }
  host.innerHTML = list.map((a, i) => {
    const st = stOf(a), wa = waLink(a.telefone);
    const disp = [...arr(a.dias), ...arr(a.turnos)];
    return `<article class="card al" style="--c:${cor(a.instrumento)};--i:${Math.min(i, 14)}">
      <div class="ah"><div class="av">${esc(initials(a.nome))}</div><div><h3>${esc(a.nome)}</h3><div class="meta"><span class="pill">${esc(a.instrumento || 'Sem instrumento')}</span><span class="st st-${st}">${STATUS[st]}</span>${typeof a.idade === 'number' ? `<span>${esc(a.idade)} anos</span>` : ''}</div></div></div>
      <dl>
        <dt>Origem</dt><dd>${esc(a.origem || '—')}${a.indicacao ? ' · ' + esc(a.indicacao) : ''}</dd>
        <dt>Horários</dt><dd>${disp.length ? `<span class="chips">${disp.map(d => `<span class="chip">${esc(d)}</span>`).join('')}</span>` : '—'}</dd>
        <dt>Mensalidade</dt><dd>${money(valor(a))}${typeof a.valor === 'number' ? ' <span style="color:var(--mut);font-size:13px">(especial)</span>' : ''}</dd>
        ${a.telefone ? `<dt>Telefone</dt><dd>${esc(a.telefone)}</dd>` : ''}
        ${a.obs ? `<dt>Obs.</dt><dd>${esc(a.obs)}</dd>` : ''}
      </dl>
      <div class="acts">${wa ? `<a class="ib wa" href="${esc(wa)}" target="_blank" rel="noopener">WhatsApp</a>` : ''}<button class="ib" type="button" data-edit="${esc(a.id)}">Editar</button><button class="ib del" type="button" data-del="${esc(a.id)}" aria-label="Excluir ${esc(a.nome)}">Excluir</button></div>
    </article>`;
  }).join('');
}

/* ---------- financeiro ---------- */
function renderFin() {
  const mes = S.mes;
  $('#mlabel').textContent = ymLabel(mes).replace(/^./, c => c.toUpperCase());
  const inp = $('#cfg-valor'); if (document.activeElement !== inp) inp.value = S.cfg.mensalidade;
  const pm = S.pags.filter(p => p.mes === mes);
  const byId = Object.fromEntries(pm.map(p => [p.alunoId, p]));
  const rows = S.alunos.filter(a => stOf(a) === 'ativo' || byId[a.id]);
  const orf = pm.filter(p => !S.alunos.some(a => a.id === p.alunoId));
  const prev = rows.reduce((s, a) => s + (byId[a.id] ? Number(byId[a.id].valor) || 0 : valor(a)), 0) + orf.reduce((s, p) => s + (Number(p.valor) || 0), 0);
  const rec = pm.reduce((s, p) => s + (Number(p.valor) || 0), 0);
  const pen = Math.max(0, prev - rec);
  const pagos = rows.filter(a => byId[a.id]).length + orf.length, tot = rows.length + orf.length;
  countTo($('#f-prev'), prev, money); $('#f-prev-s').textContent = `${tot} ${tot === 1 ? 'mensalidade' : 'mensalidades'}`;
  countTo($('#f-rec'), rec, money); $('#f-rec-s').textContent = `${pagos} ${pagos === 1 ? 'pagamento' : 'pagamentos'}`;
  countTo($('#f-pen'), pen, money); $('#f-pen-s').textContent = `${tot - pagos} ${tot - pagos === 1 ? 'aluno pendente' : 'alunos pendentes'}`;
  const pct = prev ? Math.round(rec / prev * 100) : 0;
  requestAnimationFrame(() => $('#f-bar').style.width = Math.min(100, pct) + '%');
  $('#f-bar-l').textContent = prev ? `${pct}% recebido` : '';
  const host = $('#pays');
  if (!tot) host.innerHTML = `<div class="empty"><b>Sem mensalidades neste mês</b>Só os alunos com situação “Ativo” entram aqui.</div>`;
  else {
    const sorted = [...rows].sort((a, b) => (!!byId[a.id] - !!byId[b.id]) || String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR'));
    host.innerHTML = sorted.map(a => { const p = byId[a.id]; return `<div class="pay${p ? ' ok' : ''}"><span class="av" style="--c:${cor(a.instrumento)}">${esc(initials(a.nome))}</span><span><b>${esc(a.nome)}</b><small>${esc(a.instrumento || 'Sem instrumento')}${p ? ' · pago em ' + esc(brDate(p.pagoEm)) : ''}</small></span><span class="v">${money(p ? p.valor : valor(a))}</span><button class="sw" type="button" data-pay="${esc(a.id)}" aria-pressed="${p ? 'true' : 'false'}" aria-label="${p ? 'Desmarcar pagamento de ' : 'Marcar como pago: '}${esc(a.nome)}">${p ? 'Pago' : 'Pagar'}</button></div>`; }).join('')
      + orf.map(p => `<div class="pay ok"><span class="av" style="--c:var(--i11)">${esc(initials(p.nome))}</span><span><b>${esc(p.nome || 'Aluno excluído')}</b><small>cadastro excluído · pago em ${esc(brDate(p.pagoEm))}</small></span><span class="v">${money(p.valor)}</span><span></span></div>`).join('');
  }
  donut($('#d-pago'), [{n:'Pago', v:rec, c:'var(--i2)', t:money(rec)}, {n:'Pendente', v:pen, c:'var(--amb)', t:money(pen)}].filter(i => i.v > 0), 'Previsto', money(prev));
  const months = [5, 4, 3, 2, 1, 0].map(k => ymShift(mes, -k));
  const sums = months.map(m => S.pags.filter(p => p.mes === m).reduce((s, p) => s + (Number(p.valor) || 0), 0));
  const mx = Math.max(1, ...sums);
  const hist = $('#hist'); const first = !hist.dataset.drawn; hist.dataset.drawn = 1;
  hist.innerHTML = months.map((m, k) => `<div class="hc${m === mes ? ' cur' : ''}"><b>${sums[k] ? esc(money(sums[k]).replace(',00', '')) : '—'}</b><i data-h="${sums[k] / mx * 100}" style="${first ? '' : 'height:' + (sums[k] / mx * 100) + '%'}"></i><span>${esc(ymLabel(m, {month:'short'}).replace('.', ''))}</span></div>`).join('');
  if (first) requestAnimationFrame(() => requestAnimationFrame(() => hist.querySelectorAll('i').forEach(i => i.style.height = i.dataset.h + '%')));
}

function burst(el) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = el.getBoundingClientRect(), cols = ['#F2A541', '#C46F0A', '#8DBCC4', '#F3EBDC', '#164A57'];
  for (let k = 0; k < 16; k++) {
    const d = document.createElement('i'); d.className = 'dot';
    const a = Math.random() * Math.PI * 2, dist = 40 + Math.random() * 50;
    d.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;background:${cols[k % 5]};--x:${Math.cos(a) * dist}px;--y:${Math.sin(a) * dist - 20}px`;
    document.body.append(d); setTimeout(() => d.remove(), 900);
  }
}

/* ---------- render / router ---------- */
function render() {
  if (S.view === 'painel') renderPainel();
  else if (S.view === 'alunos') renderAlunos();
  else renderFin();
}
function route() {
  const v = location.hash.slice(1);
  S.view = ['painel', 'alunos', 'financeiro'].includes(v) ? v : 'painel';
  document.querySelectorAll('.view').forEach(e => e.classList.toggle('on', e.id === 'v-' + S.view));
  document.querySelectorAll('nav a').forEach(a => a.dataset.v === S.view ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  render();
}
addEventListener('hashchange', route);

/* ---------- form ---------- */
const fi = $('#fi'); INST.forEach(([n]) => fi.add(new Option(n, n)));
$('#f-inst').innerHTML = INST.map(([n]) => `<option>${n}</option>`).join('');
$('#f-orig').innerHTML = ORIG.map(n => `<option>${n}</option>`).join('');
$('#f-st').innerHTML = Object.entries(STATUS).map(([k, n]) => `<label><input type="radio" name="st" id="st-${k}" value="${k}"><span>${n}</span></label>`).join('');
$('#f-dias').innerHTML = DIAS.map((d, k) => `<label><input type="checkbox" id="d-${k}" value="${d}"><span>${d}</span></label>`).join('');
$('#f-turnos').innerHTML = TURNOS.map((d, k) => `<label><input type="checkbox" id="t-${k}" value="${d}"><span>${d}</span></label>`).join('');

let lastFocus = null;
function openForm(a) {
  lastFocus = document.activeElement;
  S.edit = a ? a.id : null;
  $('#m-title').textContent = a ? 'Editar aluno' : 'Novo aluno';
  $('#m-save').textContent = a ? 'Salvar alterações' : 'Salvar aluno';
  $('#f-nome').value = a?.nome || '';
  $('#f-inst').value = a && COR[a.instrumento] ? a.instrumento : 'Violão';
  $('#f-idade').value = typeof a?.idade === 'number' ? a.idade : '';
  $('#f-tel').value = a?.telefone || '';
  $('#f-valor').value = typeof a?.valor === 'number' ? a.valor : '';
  $('#f-valor').placeholder = 'Padrão: ' + money(S.cfg.mensalidade);
  $('#f-orig').value = a && ORIG.includes(a.origem) ? a.origem : 'Igreja';
  $('#f-ind').value = a?.indicacao || '';
  $('#f-obs').value = a?.obs || '';
  $('#st-' + (a ? stOf(a) : 'ativo')).checked = true;
  DIAS.forEach((d, k) => $('#d-' + k).checked = arr(a?.dias).includes(d));
  TURNOS.forEach((d, k) => $('#t-' + k).checked = arr(a?.turnos).includes(d));
  $('#modal').classList.add('on');
  setTimeout(() => $('#f-nome').focus(), 60);
}
function closeForm() { $('#modal').classList.remove('on'); S.edit = null; lastFocus?.focus?.(); }
$('#m-cancel').onclick = closeForm;
$('#modal').addEventListener('mousedown', e => { if (e.target.id === 'modal') closeForm(); });
addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('#confirm').classList.contains('on')) $('#confirm').classList.remove('on'); else if ($('#modal').classList.contains('on')) closeForm(); } });

$('#form').addEventListener('submit', async e => {
  e.preventDefault();
  const nome = $('#f-nome').value.trim();
  if (!nome) { $('#f-nome').focus(); toast('Escreva o nome do aluno.'); return; }
  const num = v => v === '' ? null : (Number.isFinite(+v) ? +v : null);
  const old = S.edit ? S.alunos.find(a => a.id === S.edit) : null;
  const data = {
    nome, instrumento: $('#f-inst').value, idade: num($('#f-idade').value), telefone: $('#f-tel').value.trim(),
    valor: num($('#f-valor').value), origem: $('#f-orig').value, indicacao: $('#f-ind').value.trim(),
    status: document.querySelector('input[name=st]:checked')?.value || 'ativo',
    dias: DIAS.filter((d, k) => $('#d-' + k).checked), turnos: TURNOS.filter((d, k) => $('#t-' + k).checked),
    obs: $('#f-obs').value.trim(), criadoEm: old?.criadoEm || Date.now(), atualizadoEm: Date.now()
  };
  const btn = $('#m-save'); btn.disabled = true;
  const ok = await w(() => api.saveAluno(old?.id, data));
  btn.disabled = false;
  if (ok) { const was = !!old; closeForm(); $('#form').reset(); toast(was ? 'Cadastro atualizado' : `${nome} entrou na escola!`); if (!was) burst($('#novo')); }
});

/* ---------- actions ---------- */
$('#novo').onclick = () => openForm(null);
document.addEventListener('click', async e => {
  const t = e.target.closest('[data-edit],[data-del],[data-pay],[data-new]');
  if (!t) return;
  if (t.dataset.new !== undefined) return openForm(null);
  if (t.dataset.edit) { const a = S.alunos.find(x => x.id === t.dataset.edit); if (a) openForm(a); return; }
  if (t.dataset.del) {
    const a = S.alunos.find(x => x.id === t.dataset.del); if (!a) return;
    $('#c-text').textContent = `${a.nome} sai da lista de alunos. Os pagamentos já registrados continuam no histórico.`;
    $('#confirm').classList.add('on'); $('#c-yes').focus();
    $('#c-yes').onclick = async () => {
      $('#confirm').classList.remove('on');
      if (await w(() => api.delAluno(a.id))) toast(`${a.nome} foi excluído`, 'Desfazer', () => w(() => api.restoreAluno(a)));
    };
    return;
  }
  if (t.dataset.pay) {
    const a = S.alunos.find(x => x.id === t.dataset.pay); if (!a) return;
    const id = `${S.mes}_${a.id}`, p = S.pags.find(x => x.id === id);
    t.disabled = true;
    if (p) {
      if (await w(() => api.unpay(id))) toast(`Pagamento de ${a.nome} desmarcado`, 'Desfazer', () => w(() => api.pay(p)));
    } else {
      if (await w(() => api.pay({id, alunoId:a.id, nome:a.nome, instrumento:a.instrumento || '', mes:S.mes, valor:valor(a), pagoEm:today()}))) { burst(t); toast(`${a.nome}: ${money(valor(a))} recebido ♪`); }
    }
    t.disabled = false;
  }
});
$('#c-no').onclick = () => $('#confirm').classList.remove('on');
$('#q').addEventListener('input', e => { S.q = e.target.value; renderAlunos(); });
$('#fi').addEventListener('change', e => { S.fi = e.target.value; renderAlunos(); });
$('#fs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.fs = b.dataset.s; $('#fs').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); renderAlunos(); });
$('#mprev').onclick = () => { S.mes = ymShift(S.mes, -1); renderFin(); };
$('#mnext').onclick = () => { S.mes = ymShift(S.mes, 1); renderFin(); };
$('#cfg-valor').addEventListener('change', async e => {
  const v = Number(e.target.value);
  if (!Number.isFinite(v) || v < 0) { e.target.value = S.cfg.mensalidade; return; }
  if (v === S.cfg.mensalidade) return;
  const old = S.cfg.mensalidade; S.cfg.mensalidade = v; renderFin();
  if (await w(() => api.setCfg(v))) toast(`Mensalidade padrão agora é ${money(v)}`); else { S.cfg.mensalidade = old; renderFin(); }
});
$('#copiar').addEventListener('click', async () => {
  const head = ['Nome','Instrumento','Situação','Origem','Igreja / Quem indicou','Dias','Turnos','Telefone','Idade','Mensalidade','Observações'];
  const rows = filtered().map(a => [a.nome, a.instrumento, STATUS[stOf(a)], a.origem, a.indicacao, arr(a.dias).join(', '), arr(a.turnos).join(', '), a.telefone, a.idade ?? '', String(valor(a)).replace('.', ','), a.obs].map(v => String(v ?? '').replace(/[\t\n]/g, ' ')));
  try { await navigator.clipboard.writeText([head, ...rows].map(r => r.join('\t')).join('\n')); toast(`${rows.length} alunos copiados — é só colar numa planilha`); }
  catch { toast('Não consegui copiar neste navegador.'); }
});

/* ---------- piano ---------- */
const kb = $('#kb'); const WN = 21, KW = 840 / WN; let svg = '';
const wOff = [0, 2, 4, 5, 7, 9, 11], bOff = {0:1, 1:3, 3:6, 4:8, 5:10};
for (let k = 0; k < WN; k++) { const o = Math.floor(k / 7), n = k % 7; svg += `<rect class="w" x="${k * KW}" y="0" width="${KW}" height="64" rx="3" data-s="${o * 12 + wOff[n]}"/>`; }
for (let k = 0; k < WN; k++) { const o = Math.floor(k / 7), n = k % 7; if (n in bOff && k < WN - 1) svg += `<rect class="b" x="${(k + 1) * KW - KW * .3}" y="0" width="${KW * .6}" height="38" rx="3" data-s="${o * 12 + bOff[n]}"/>`; }
kb.innerHTML = svg;
let ac = null;
function play(s) {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = 'triangle'; o.frequency.value = 261.63 * 2 ** ((s - 12) / 12);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 1.2);
  } catch {}
}
kb.addEventListener('pointerdown', e => { const r = e.target.closest('rect'); if (!r) return; r.classList.add('on'); setTimeout(() => r.classList.remove('on'), 220); play(+r.dataset.s); });

/* ---------- conexão ---------- */
function conn() {}

/* ---------- Google Sheets (Apps Script) ---------- */
const SESS = 'sonaris_sessao';
let sess = null;
try { sess = JSON.parse(localStorage.getItem(SESS) || 'null'); } catch { sess = null; }
const pronto = () => CFG.apiUrl && !/COLE_AQUI/.test(CFG.apiUrl);
let seq = 0;          // conta as alterações locais, para uma leitura antiga não apagar uma alteração nova
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const lista = v => Array.isArray(v) ? v : String(v || '').split(',').map(x => x.trim()).filter(Boolean);
const numOuNulo = v => v === '' || v == null || !Number.isFinite(Number(v)) ? null : Number(v);
const toAluno = r => ({id:String(r.id), nome:String(r.nome ?? ''), instrumento:String(r.instrumento ?? ''), idade:numOuNulo(r.idade), telefone:String(r.telefone ?? ''), valor:numOuNulo(r.valor), origem:String(r.origem ?? ''), indicacao:String(r.indicacao ?? ''), status:String(r.status || 'ativo'), dias:lista(r.dias), turnos:lista(r.turnos), obs:String(r.obs ?? ''), criadoEm:Date.parse(r.criado_em) || 0});
const fromAluno = a => ({id:a.id, nome:a.nome, instrumento:a.instrumento, idade:a.idade ?? '', telefone:a.telefone, valor:a.valor ?? '', origem:a.origem, indicacao:a.indicacao, status:a.status, dias:arr(a.dias).join(', '), turnos:arr(a.turnos).join(', '), obs:a.obs, criado_em:new Date(a.criadoEm || Date.now()).toISOString(), atualizado_em:new Date().toISOString()});
const toPag = r => ({id:String(r.id), alunoId:String(r.aluno_id ?? ''), nome:String(r.nome ?? ''), instrumento:String(r.instrumento ?? ''), mes:String(r.mes ?? ''), valor:Number(r.valor) || 0, pagoEm:String(r.pago_em ?? '')});

function aplicar(d) {
  S.alunos = (d.alunos || []).map(toAluno).filter(a => a.id && a.nome);
  S.pags = (d.pagamentos || []).map(toPag).filter(p => p.id && p.mes);
  const m = Number(d.config?.mensalidade);
  if (d.config && d.config.mensalidade !== '' && Number.isFinite(m)) S.cfg.mensalidade = m;
  S.ready = true; render();
}
async function chamar(acao, extra = {}, cred = sess) {
  const comeco = seq;
  const r = await fetch(CFG.apiUrl, {method:'POST', body:JSON.stringify({acao, usuario:cred?.usuario, senha:cred?.senha, ...extra})});
  const j = await r.json();
  if (!j.ok) { const e = new Error(j.erro || 'erro'); e.code = j.codigo; throw e; }
  if (j.dados && comeco === seq) aplicar(j.dados);
  return j;
}
// muda a tela na hora e confirma na planilha; se der erro, desfaz
async function otimista(mudar, acao, extra) {
  const antes = {a:S.alunos, p:S.pags, c:S.cfg.mensalidade};
  mudar(); seq++; render();
  const meu = seq;
  try {
    const j = await chamar(acao, extra);
    if (j.dados && meu === seq) aplicar(j.dados);
  } catch (e) {
    if (meu === seq) { S.alunos = antes.a; S.pags = antes.p; S.cfg.mensalidade = antes.c; render(); }
    throw e;
  }
}
const api = {
  saveAluno: (id, a) => { const row = {...a, id:id || uid()}; return otimista(() => { S.alunos = [...S.alunos.filter(x => x.id !== row.id), row]; }, 'salvarAluno', {aluno:fromAluno(row)}); },
  restoreAluno: a => api.saveAluno(a.id, a),
  delAluno: id => otimista(() => { S.alunos = S.alunos.filter(x => x.id !== id); }, 'excluirAluno', {id}),
  pay: p => otimista(() => { S.pags = [...S.pags.filter(x => x.id !== p.id), p]; }, 'pagar', {pagamento:{id:p.id, aluno_id:p.alunoId, nome:p.nome, instrumento:p.instrumento, mes:p.mes, valor:p.valor, pago_em:p.pagoEm}}),
  unpay: id => otimista(() => { S.pags = S.pags.filter(x => x.id !== id); }, 'despagar', {id}),
  setCfg: v => otimista(() => { S.cfg.mensalidade = v; }, 'config', {mensalidade:v})
};
async function load() {
  if (!sess) return;
  try { await chamar('tudo'); }
  catch (e) { if (e?.code === 'auth') sair(); else console.error(e); }
}
// a planilha não avisa mudanças sozinha: o app confere a cada 30 s e quando você volta para a aba
setInterval(() => { if (!document.hidden && sess) load(); }, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && sess && S.ready) load(); });

/* ---------- login ---------- */
function showLogin(msg) {
  $('#login').classList.add('on');
  $('#l-msg').textContent = msg || '';
  setTimeout(() => $('#l-user').focus(), 60);
}
function sair() {
  sess = null; try { localStorage.removeItem(SESS); } catch {}
  $('#userbox').hidden = true; S.alunos = []; S.pags = []; S.ready = false; render();
  showLogin();
}
function entrar(nome) {
  $('#login').classList.remove('on');
  $('#who').textContent = nome;
  $('#userbox').hidden = false;
}
$('#l-form').addEventListener('submit', async e => {
  e.preventDefault();
  if (!pronto()) return;
  const usuario = $('#l-user').value.trim().toLowerCase(), senha = $('#l-pass').value;
  if (!usuario || !senha) { $('#l-msg').textContent = 'Preencha usuário e senha.'; return; }
  const b = $('#l-btn'); b.disabled = true; b.textContent = 'Entrando…'; $('#l-msg').textContent = '';
  try {
    const j = await chamar('login', {}, {usuario, senha});
    sess = {usuario, senha, nome:j.nome || usuario};
    try { localStorage.setItem(SESS, JSON.stringify(sess)); } catch {}
    $('#l-pass').value = '';
    entrar(sess.nome);
  } catch (err) {
    $('#l-msg').textContent = err?.code === 'auth' ? 'Usuário ou senha incorretos.' : 'Não consegui falar com a planilha. Confira a internet e o link no config.js.';
  }
  b.disabled = false; b.textContent = 'Entrar';
});
$('#sair').onclick = sair;

route();
if (!pronto()) showLogin('Falta colar o link do Apps Script no arquivo config.js (veja o README).');
else if (sess) { entrar(sess.nome || sess.usuario); load(); }
else showLogin();
}
