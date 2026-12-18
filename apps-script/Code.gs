/**
 * SONARIS — "banco de dados" na planilha do Google.
 * Cole este arquivo em: Planilha > Extensões > Apps Script (apague o que estiver lá).
 * Depois rode a função "preparar" uma vez e implante como App da Web (veja o README).
 *
 * Abas que ele cria e usa (não renomeie as abas nem os títulos das colunas):
 *   Alunos, Pagamentos, Config, Professores
 */

const ABAS = {
  Alunos:      ['id', 'nome', 'instrumento', 'idade', 'telefone', 'valor', 'origem', 'indicacao', 'status', 'dias', 'turnos', 'obs', 'criado_em', 'atualizado_em'],
  Pagamentos:  ['id', 'aluno_id', 'nome', 'instrumento', 'mes', 'valor', 'pago_em', 'registrado_por', 'criado_em'],
  Config:      ['chave', 'valor'],
  Professores: ['usuario', 'senha', 'nome']
};
// colunas que precisam ficar como texto (senão a planilha transforma "2026-12" em data, por exemplo)
const TEXTO = {
  Alunos:      ['id', 'telefone', 'dias', 'turnos', 'criado_em', 'atualizado_em'],
  Pagamentos:  ['id', 'aluno_id', 'mes', 'pago_em', 'criado_em'],
  Config:      ['chave'],
  Professores: ['usuario', 'senha']
};

/* ---------- entrada ---------- */
function doGet() {
  return saida({ok: true, app: 'SONARIS', mensagem: 'A API está funcionando. Use o app para acessar os dados.'});
}

function doPost(e) {
  let pedido;
  try { pedido = JSON.parse(e.postData.contents); }
  catch (err) { return saida({ok: false, erro: 'Pedido inválido'}); }
  try { return saida(atender(pedido)); }
  catch (err) { return saida({ok: false, erro: String(err && err.message || err)}); }
}

function saida(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- ações ---------- */
function atender(p) {
  preparar();
  const prof = autenticar(p.usuario, p.senha);
  if (!prof) return {ok: false, codigo: 'auth', erro: 'Usuário ou senha incorretos'};
  const quem = prof.nome || prof.usuario;

  if (p.acao === 'login') return {ok: true, nome: quem, dados: tudo()};
  if (p.acao === 'tudo')  return {ok: true, dados: tudo()};

  const trava = LockService.getScriptLock();
  trava.waitLock(20000);
  try {
    switch (p.acao) {
      case 'salvarAluno': {
        const a = p.aluno || {};
        if (!a.id || !String(a.nome || '').trim()) throw new Error('Aluno sem nome');
        salvar('Alunos', a);
        break;
      }
      case 'excluirAluno':
        remover('Alunos', p.id);
        break;
      case 'pagar': {
        const pg = p.pagamento || {};
        if (!pg.id || !pg.mes) throw new Error('Pagamento inválido');
        pg.registrado_por = quem;
        pg.criado_em = new Date().toISOString();
        salvar('Pagamentos', pg);
        break;
      }
      case 'despagar':
        remover('Pagamentos', p.id);
        break;
      case 'config': {
        const v = Number(p.mensalidade);
        if (!isFinite(v) || v < 0) throw new Error('Valor inválido');
        salvarConfig('mensalidade', v);
        break;
      }
      default:
        return {ok: false, erro: 'Ação desconhecida'};
    }
    SpreadsheetApp.flush();
  } finally {
    trava.releaseLock();
  }
  return {ok: true, dados: tudo()};
}

/* ---------- preparar a planilha (rode uma vez pelo editor) ---------- */
function preparar() {
  const ss = SpreadsheetApp.getActive();
  Object.keys(ABAS).forEach(function (nome) {
    let aba = ss.getSheetByName(nome);
    if (aba && aba.getLastRow() > 0) return;
    if (!aba) aba = ss.insertSheet(nome);
    const cols = ABAS[nome];
    aba.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold').setBackground('#0E3640').setFontColor('#F3EBDC');
    aba.setFrozenRows(1);
    (TEXTO[nome] || []).forEach(function (c) {
      const i = cols.indexOf(c) + 1;
      aba.getRange(1, i, aba.getMaxRows(), 1).setNumberFormat('@');
    });
    if (nome === 'Config') aba.appendRow(['mensalidade', 50]);
  });
  const sobra = ss.getSheetByName('Página1') || ss.getSheetByName('Sheet1');
  if (sobra && sobra.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(sobra);
}

/* ---------- leitura ---------- */
function ler(nome) {
  const aba = SpreadsheetApp.getActive().getSheetByName(nome);
  const v = aba.getDataRange().getValues();
  if (v.length < 2) return [];
  const cab = v[0].map(String);
  const tz = Session.getScriptTimeZone();
  return v.slice(1).filter(function (l) { return String(l[0]).trim() !== ''; }).map(function (l) {
    const o = {};
    cab.forEach(function (c, i) {
      const x = l[i];
      o[c] = x instanceof Date ? Utilities.formatDate(x, tz, 'yyyy-MM-dd') : x;
    });
    return o;
  });
}

function tudo() {
  const cfg = {};
  ler('Config').forEach(function (l) { cfg[l.chave] = l.valor; });
  return {alunos: ler('Alunos'), pagamentos: ler('Pagamentos'), config: cfg};
}

function autenticar(usuario, senha) {
  const u = String(usuario || '').trim().toLowerCase();
  if (!u || !senha) return null;
  const achou = ler('Professores').filter(function (p) {
    return String(p.usuario).trim().toLowerCase() === u && String(p.senha) === String(senha);
  });
  return achou.length ? achou[0] : null;
}

/* ---------- escrita ---------- */
// evita que um texto começando com = + - @ vire fórmula na planilha
function seguro(x) {
  if (typeof x === 'string' && /^[=+\-@]/.test(x)) return "'" + x;
  return x == null ? '' : x;
}

function linhaDe(aba, id) {
  const n = aba.getLastRow();
  if (n < 2) return -1;
  const ids = aba.getRange(2, 1, n - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(id)) return i + 2;
  return -1;
}

function salvar(nome, obj) {
  const aba = SpreadsheetApp.getActive().getSheetByName(nome);
  const cols = ABAS[nome];
  const linha = [cols.map(function (c) { return seguro(obj[c]); })];
  const r = linhaDe(aba, obj.id);
  if (r > 0) aba.getRange(r, 1, 1, cols.length).setValues(linha);
  else aba.getRange(aba.getLastRow() + 1, 1, 1, cols.length).setValues(linha);
}

function remover(nome, id) {
  const aba = SpreadsheetApp.getActive().getSheetByName(nome);
  const r = linhaDe(aba, id);
  if (r > 0) aba.deleteRow(r);
}

function salvarConfig(chave, valor) {
  const aba = SpreadsheetApp.getActive().getSheetByName('Config');
  const r = linhaDe(aba, chave);
  if (r > 0) aba.getRange(r, 2).setValue(valor);
  else aba.appendRow([chave, valor]);
}
