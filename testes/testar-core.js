// Testa a lógica do workflow Core contra um Google simulado, sem rede nem credenciais.
// Uso: node testes/testar-core.js
const fs = require('fs'), assert = require('assert');
const PASTA = require('path').join(__dirname, '../workflows/');
const wf = JSON.parse(fs.readFileSync(PASTA + 'agenda-google-core.json', 'utf8'));
const N = Object.fromEntries(wf.nodes.map((n) => [n.name, n]));
const code = (n) => new Function('$', '$input', N[n].parameters.jsCode);
const fMotor = code('Motor'), fResp = code('Responder');
let mov = {}, ev = {}, tk = {}, log = [], falhas = [], v = 1;
const novo = () => { mov = {}; ev = {}; tk = {}; log = []; falhas = []; };
const ok = (body, statusCode = 200) => ({ statusCode, body });
const er = (statusCode, reason) => ({ statusCode, body: { error: { code: statusCode, errors: [{ reason }], message: 'segredo-bruto-do-google' } } });
const et = () => `"${v++}"`;
function google(q) {
  log.push(q);
  if (falhas.length) { const f = falhas.shift(); if (f) { if (f.aplicar) aplicar(q); return f.r; } }
  return aplicar(q);
}
function aplicar(q) {
  const u = new URL('http://x' + q.path), p = u.pathname.split('/').map(decodeURIComponent), m = q.method;
  if (q.api === 'tarefas') {
    if (p[1] === 'users') return ok({ items: [{ id: 'L', title: 'Lista' }] });
    const id = p[4];
    if (m === 'POST') { const t = { id: 't' + v, etag: et(), status: 'needsAction', ...q.body }; tk[t.id] = t; return ok(t); }
    if (!id) return ok({ items: Object.values(tk) });
    if (!tk[id]) return er(404, 'notFound');
    if (m === 'DELETE') { delete tk[id]; return ok('', 204); }
    if (m === 'PATCH') Object.assign(tk[id], q.body, { etag: et() });
    return ok(tk[id]);
  }
  if (p[1] === 'users' && p[4]) { const c = { 'z@g': { id: 'z@g', summary: 'Z', accessRole: 'owner' }, 'l@g': { id: 'l@g', accessRole: 'reader' }, 'a@b.com': { id: 'a@b.com', primary: true, accessRole: 'owner' } }[p[4] === 'primary' ? 'a@b.com' : p[4]]; return c ? ok(c) : er(404, 'notFound'); }
  if (p[1] === 'users') return ok({ items: [{ id: 'a@b.com', summary: 'P', primary: true, accessRole: 'owner' }] });
  if (p[1] === 'freeBusy') return ok({ calendars: { primary: { busy: [{ start: 'a', end: 'b' }] }, x: { errors: [{}] } } });
  const id = p[4];
  if (p[5] === 'move') { const d = u.searchParams.get('destination'); if (!ev[id]) return er(404, 'notFound'); const x = ev[id]; delete ev[id]; mov[d + '/' + id] = x; x.etag = et(); x.reminders = { useDefault: true }; return ok(x); }
  if (p[2] !== 'primary' && mov[p[2] + '/' + id]) return ok(mov[p[2] + '/' + id]);
  if (m === 'POST') { if (ev[q.body.id]) return er(409, 'duplicate'); ev[q.body.id] = { ...q.body, status: 'confirmed', etag: et() }; return ok(ev[q.body.id]); }
  if (!id) return ok({ items: Object.values(ev), nextPageToken: 'pg2' });
  if (!ev[id]) return er(404, 'notFound');
  if (m !== 'GET' && q.headers['If-Match'] !== ev[id].etag) return er(412, 'conditionNotMet');
  if (m === 'DELETE') { ev[id].status = 'cancelled'; return ok('', 204); }
  if (m === 'PATCH') { const lim = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? Object.fromEntries(Object.entries(o).filter(([, x]) => x !== null)) : o); const b = { ...q.body }; if (b.start) b.start = lim({ ...ev[id].start, ...b.start }); if (b.end) b.end = lim({ ...ev[id].end, ...b.end }); Object.assign(ev[id], b, { etag: et() }); }
  return ok(ev[id]);
}
let ultimaAuditoria;
function chamar(operacao, e = {}) {
  const runs = []; ultimaAuditoria = null;
  const $ = () => ({ all: (saida, i) => { if (i >= runs.length) throw new Error('sem execução'); return runs[i].saida === saida ? [{ json: runs[i].json }] : []; } });
  // Copia para garantir que o estado sobrevive à serialização do n8n.
  let ent = { operacao, ...e };
  for (let i = 0; i < 25; i++) {
    const json = JSON.parse(JSON.stringify(fMotor($, { first: () => ({ json: ent }) })[0].json));
    runs.push({ saida: json.fase === 'chamar' ? 0 : 1, json });
    if (json.fase === 'fim') { if (json.auditar) ultimaAuditoria = json.auditoria; const r = fResp($, {})[0].json; assert(!JSON.stringify(r).includes('segredo-bruto')); return r; }
    ent = JSON.parse(JSON.stringify(google(json.req)));
  }
  throw new Error('laço sem fim');
}
let n = 0;
const T = (nome, f) => { novo(); try { f(); n++; } catch (x) { console.log('FALHOU', nome, '\n', x.message); process.exitCode = 1; } };
const cod = (r) => (r.ok ? 'ok' : r.erro.codigo);
const base = { id_requisicao: 'teste-0001', titulo: '[TESTE-MCP] A', inicio: '2027-01-10T14:00:00-03:00', fim: '2027-01-10T15:00:00-03:00' };
const cria = (x = {}) => { const r = chamar('agenda_criar_evento', { ...base, ...x }); assert.equal(cod(r), 'ok', JSON.stringify(r)); return r.dados; };

T('operação fora da lista', () => { for (const o of ['x', 'constructor', '__proto__', '']) assert.equal(cod(chamar(o)), 'ENTRADA_INVALIDA'); assert.equal(log.length, 0); });
T('ciclo com horário', () => {
  const a = cria(); assert.match(a.id, /^[0-9a-v]{5,1024}$/); assert(log[0].path.includes('sendUpdates=none'));
  assert.deepEqual(log[0].body.start, { dateTime: base.inicio, timeZone: 'America/Sao_Paulo' });
  const l = chamar('agenda_obter_evento', { evento_id: a.id }).dados;
  const b = chamar('agenda_alterar_evento', { evento_id: a.id, etag: l.etag, titulo: 'B', descricao: '' });
  assert.equal(b.dados.titulo, 'B'); assert.deepEqual(log.at(-1).body, { summary: 'B' });
  const p = chamar('agenda_excluir_evento', { evento_id: a.id }); assert.equal(cod(p), 'CONFIRMACAO_NECESSARIA'); assert.equal(p.erro.previa.titulo, 'B'); assert.equal(ev[a.id].status, 'confirmed');
  assert.equal(cod(chamar('agenda_excluir_evento', { evento_id: a.id, confirmar: 'true', etag: l.etag })), 'CONFLITO_VERSAO'); assert.equal(ev[a.id].status, 'confirmed');
  assert.equal(cod(chamar('agenda_excluir_evento', { evento_id: a.id, confirmar: 'true' })), 'ENTRADA_INVALIDA');
  assert.equal(cod(chamar('agenda_excluir_evento', { evento_id: a.id, confirmar: 'true', etag: p.erro.previa.etag })), 'ok'); assert.equal(ev[a.id].status, 'cancelled');
  assert.deepEqual(ultimaAuditoria, { operacao: 'agenda_excluir_evento', item_id: a.id, resultado: 'ok' });
  assert.equal(cod(chamar('agenda_criar_evento', base)), 'ENTRADA_INVALIDA');
});
T('dia inteiro', () => {
  const a = cria({ inicio: '2027-01-10', fim: '' }); assert.deepEqual(log[0].body.end, { date: '2027-01-11' }); assert.equal(a.fim, '2027-01-10');
  const b = chamar('agenda_alterar_evento', { evento_id: a.id, etag: a.etag, fim: '2027-01-12' }).dados; assert.equal(b.inicio, '2027-01-10'); assert.equal(b.fim, '2027-01-12');
  const c = chamar('agenda_alterar_evento', { evento_id: a.id, etag: b.etag, inicio: base.inicio, fim: base.fim }).dados; assert.equal(c.dia_inteiro, false);
});
T('datas inválidas', () => { for (const x of [{ inicio: '2027-02-30' }, { inicio: '2027-01-10T14:00:00' }, { fim: '' }, { fim: '2027-01-10T13:00:00-03:00' }, { inicio: '2027-01-10' }, { id_requisicao: '' }]) assert.equal(cod(chamar('agenda_criar_evento', { ...base, ...x })), 'ENTRADA_INVALIDA'); assert.equal(log.length, 0); });
T('sem duplicar', () => { const a = cria(), r = chamar('agenda_criar_evento', base); assert.equal(r.dados.id, a.id); assert.match(r.avisos[0], /duplicado/); assert.equal(Object.keys(ev).length, 1); assert.match(chamar('agenda_criar_evento', { ...base, titulo: 'Z' }).avisos[0], /Nada foi criado/); });
T('criação com falha após gravar', () => { falhas = [{ aplicar: true, r: er(503, 'backendError') }]; const r = chamar('agenda_criar_evento', base); assert.equal(cod(r), 'ok'); assert.equal(Object.keys(ev).length, 1); });
T('série', () => {
  const s = cria({ recorrencia: 'FREQ=WEEKLY;COUNT=3' }); ev.oc_1 = { ...ev[s.id], id: 'oc_1', etag: et(), recurringEventId: s.id }; delete ev.oc_1.recurrence;
  const o = chamar('agenda_obter_evento', { evento_id: 'oc_1' }).dados;
  assert.equal(cod(chamar('agenda_alterar_evento', { evento_id: 'oc_1', etag: o.etag, titulo: 'X' })), 'ALCANCE_OBRIGATORIO');
  assert.equal(cod(chamar('agenda_excluir_evento', { evento_id: 'oc_1' })), 'ALCANCE_OBRIGATORIO');
  assert.equal(cod(chamar('agenda_alterar_evento', { evento_id: 'oc_1', etag: o.etag, titulo: 'X', alcance: 'serie' })), 'ENTRADA_INVALIDA');
  assert.equal(cod(chamar('agenda_alterar_evento', { evento_id: 'oc_1', etag: o.etag, titulo: 'X', alcance: 'ocorrencia' })), 'ok');
  assert.equal(ev.oc_1.summary, 'X'); assert.equal(ev[s.id].summary, base.titulo);
  const p = chamar('agenda_excluir_evento', { evento_id: 'oc_1', alcance: 'serie' }); assert.equal(p.erro.previa.evento_id, s.id);
  assert.equal(cod(chamar('agenda_excluir_evento', { evento_id: 'oc_1', alcance: 'serie', confirmar: 'true', etag: p.erro.previa.etag })), 'ENTRADA_INVALIDA');
  assert.equal(cod(chamar('agenda_excluir_evento', { evento_id: s.id, alcance: 'serie', confirmar: 'true', etag: p.erro.previa.etag })), 'ok');
});
T('mover', () => {
  const mv = (a, x = {}) => chamar('agenda_mover_evento', { evento_id: a.id, etag: a.etag, calendario_destino: 'z@g', ...x });
  const a = cria();
  for (const [x, c] of [[{ calendario_destino: '' }, 'ENTRADA_INVALIDA'], [{ calendario_destino: 'primary' }, 'ENTRADA_INVALIDA'], [{ calendario_destino: 'a@b.com' }, 'ENTRADA_INVALIDA'], [{ calendario_destino: 'l@g' }, 'SEM_PERMISSAO'], [{ calendario_destino: 'n@g' }, 'NAO_ENCONTRADO'], [{ etag: '' }, 'ENTRADA_INVALIDA'], [{ etag: 'velho' }, 'CONFLITO_VERSAO']]) assert.equal(cod(mv(a, x)), c, JSON.stringify(x));
  assert(ev[a.id]); assert(!log.some((q) => q.path.includes('/move')));
  const r = mv(a); assert.equal(cod(r), 'ok'); assert.equal(r.dados.calendario, 'z@g'); assert.match(r.avisos[1], /de nenhum para padrao/); assert(!ev[a.id]); assert(mov['z@g/' + a.id]); assert(log.at(-1).path.endsWith('/move?destination=z%40g&sendUpdates=none'));
  assert.deepEqual(ultimaAuditoria, { operacao: 'agenda_mover_evento', item_id: a.id, resultado: 'ok' });
  const b = cria({ id_requisicao: 'mover-0002' }); falhas = [null, null, { aplicar: true, r: er(503, 'x') }]; assert.equal(cod(mv(b)), 'ok'); assert(mov['z@g/' + b.id]);
  const d = cria({ id_requisicao: 'mover-0003' }); falhas = [null, null, { r: er(403, 'forbidden') }]; assert.equal(cod(mv(d)), 'SEM_PERMISSAO'); assert(ev[d.id]);
  const g = cria({ id_requisicao: 'mover-0004', convidados: 'a@b.com', notificar_convidados: 'true' }); assert.equal(cod(mv(g)), 'CONVIDADOS_NAO_AUTORIZADOS'); assert(ev[g.id]); assert.equal(cod(mv(g, { notificar_convidados: 'true' })), 'ok');
  const n = cria({ id_requisicao: 'mover-0005', tipo: 'foco' }); assert.equal(cod(mv(n)), 'TIPO_NAO_SUPORTADO');
  const s = cria({ id_requisicao: 'mover-0006', recorrencia: 'FREQ=DAILY;COUNT=2' }); assert.equal(cod(mv(s)), 'ALCANCE_OBRIGATORIO');
  ev.o1 = { ...ev[s.id], id: 'o1', etag: '"o"', recurringEventId: s.id }; delete ev.o1.recurrence; assert.equal(cod(mv({ id: 'o1', etag: 'o' }, { alcance: 'ocorrencia' })), 'ENTRADA_INVALIDA'); assert.equal(cod(mv(s, { alcance: 'serie' })), 'ok');
});
T('convidados', () => {
  assert.equal(cod(chamar('agenda_criar_evento', { ...base, convidados: 'a@b.com' })), 'CONVIDADOS_NAO_AUTORIZADOS'); assert.equal(log.length, 0);
  const a = cria({ convidados: 'a@b.com', notificar_convidados: 'true' }); assert(log[0].path.includes('sendUpdates=all'));
  ev[a.id].attendees[0].responseStatus = 'accepted';
  assert.equal(cod(chamar('agenda_alterar_evento', { evento_id: a.id, etag: a.etag, adicionar_convidados: 'c@d.com' })), 'CONVIDADOS_NAO_AUTORIZADOS');
  const r = chamar('agenda_alterar_evento', { evento_id: a.id, etag: a.etag, titulo: 'N' }); assert.equal(r.avisos.length, 1); assert(log.at(-1).path.includes('sendUpdates=none'));
  chamar('agenda_alterar_evento', { evento_id: a.id, etag: r.dados.etag, adicionar_convidados: 'c@d.com', notificar_convidados: 'true' });
  assert.deepEqual(ev[a.id].attendees, [{ email: 'a@b.com', responseStatus: 'accepted' }, { email: 'c@d.com' }]);
});
T('tipos', () => {
  const a = cria({ tipo: 'aniversario', inicio: '2028-02-29', fim: '' }); assert.match(log[0].body.recurrence[0], /BYMONTHDAY=-1/);
  assert.equal(cod(chamar('agenda_alterar_evento', { evento_id: a.id, etag: a.etag, alcance: 'serie', local: 'x' })), 'TIPO_NAO_SUPORTADO');
  assert.equal(cod(chamar('agenda_criar_evento', { ...base, tipo: 'gmail' })), 'TIPO_NAO_SUPORTADO');
  falhas = [{ r: er(400, 'eventTypeRestriction') }]; assert.equal(cod(chamar('agenda_criar_evento', { ...base, id_requisicao: 'outro-0001', tipo: 'foco' })), 'TIPO_NAO_SUPORTADO'); assert.equal(Object.keys(ev).length, 1);
});
T('limpar campos', () => { const a = cria({ descricao: 'd', local: 'l' }); const r = chamar('agenda_alterar_evento', { evento_id: a.id, etag: a.etag, limpar_campos: 'descricao' }).dados; assert.equal(r.descricao, ''); assert.equal(r.local, 'l'); assert.equal(cod(chamar('agenda_alterar_evento', { evento_id: a.id, etag: r.etag, local: 'z', limpar_campos: 'local' })), 'ENTRADA_INVALIDA'); });
T('repetição e erros', () => {
  falhas = [{ r: er(429, 'rateLimitExceeded') }, { r: er(403, 'userRateLimitExceeded') }]; assert.equal(cod(chamar('agenda_listar_calendarios')), 'ok'); assert.equal(log.length, 3);
  log = []; falhas = Array(3).fill({ r: er(500, 'x') }); assert.equal(cod(chamar('agenda_listar_calendarios')), 'ERRO_GOOGLE'); assert.equal(log.length, 3);
  falhas = Array(3).fill({ r: er(429, 'x') }); assert.equal(cod(chamar('agenda_listar_calendarios')), 'LIMITE_GOOGLE');
  log = []; falhas = [{ r: er(403, 'forbidden') }]; assert.equal(cod(chamar('agenda_listar_calendarios')), 'SEM_PERMISSAO'); assert.equal(log.length, 1);
  falhas = [{ r: { error: { message: 'invalid_grant: Token has been expired' } } }]; assert.equal(cod(chamar('agenda_listar_calendarios')), 'CREDENCIAL_EXPIRADA');
  log = []; falhas = [{ r: er(500, 'x') }]; const t = chamar('tarefas_criar', { titulo: 'T' }); assert.equal(cod(t), 'ERRO_GOOGLE'); assert.equal(t.erro.repetivel, false); assert.equal(log.length, 1);
});
T('conflito entre ler e gravar', () => { const a = cria(); falhas = [null, { r: er(412, 'conditionNotMet') }]; assert.equal(cod(chamar('agenda_alterar_evento', { evento_id: a.id, etag: a.etag, titulo: 'Q' })), 'CONFLITO_VERSAO'); });
T('caminho e busca', () => {
  for (const id of ['..', '.', 'a/b', 'http://x', 'a?b=1']) assert.equal(cod(chamar('agenda_obter_evento', { evento_id: id })), 'ENTRADA_INVALIDA', id);
  const r = chamar('agenda_listar_eventos', { inicio: '2027-01-10', fim: '2027-01-10' }); assert.equal(r.proxima_pagina, 'pg2'); assert.deepEqual(r.dados.periodo, { inicio: '2027-01-10T00:00:00-03:00', fim: '2027-01-11T00:00:00-03:00' });
  assert.equal(cod(chamar('agenda_listar_eventos', { pagina: 'pg2' })), 'ENTRADA_INVALIDA');
  const d = chamar('agenda_consultar_disponibilidade', { calendarios: 'primary,x' }); assert.equal(d.dados.calendarios.length, 1); assert.equal(d.avisos.length, 1);
});
T('tarefas', () => {
  const a = chamar('tarefas_criar', { titulo: '[TESTE-MCP] T', prazo: '2027-01-10T15:00:00-03:00' }); assert.equal(a.dados.prazo, '2027-01-10'); assert.match(a.avisos[0], /hora não foi salva/);
  const b = chamar('tarefas_alterar', { tarefa_id: a.dados.id, etag: a.dados.etag, situacao: 'concluida' }).dados; assert.equal(b.situacao, 'concluida');
  assert.equal(cod(chamar('tarefas_alterar', { tarefa_id: b.id, etag: a.dados.etag, titulo: 'x' })), 'CONFLITO_VERSAO');
  const c = chamar('tarefas_alterar', { tarefa_id: b.id, etag: b.etag, situacao: 'pendente' }).dados; assert.equal(c.situacao, 'pendente');
  tk[c.id].assignmentInfo = {}; const p = chamar('tarefas_excluir', { tarefa_id: c.id }); assert.match(p.erro.mensagem, /original/);
  assert.equal(cod(chamar('tarefas_excluir', { tarefa_id: c.id, confirmar: 'true', etag: 'velho' })), 'CONFLITO_VERSAO'); assert(tk[c.id]);
  assert.equal(cod(chamar('tarefas_excluir', { tarefa_id: c.id, confirmar: 'true', etag: p.erro.previa.etag })), 'ok'); assert(!tk[c.id]);
});
const mcp = JSON.parse(fs.readFileSync(PASTA + 'agenda-google-mcp.json', 'utf8'));
T('MCP', () => {
  assert.equal(mcp.nodes.filter((x) => x.type.endsWith('toolWorkflow')).length, 14); assert.equal(Object.keys(mcp.connections).length, 14);
  assert.equal(mcp.nodes.find((x) => x.type.endsWith('mcpTrigger')).parameters.authentication, 'bearerAuth');
  const ent = new Set(N.Entrada.parameters.workflowInputs.values.map((x) => x.name));
  for (const f of mcp.nodes.filter((x) => x.type.endsWith('toolWorkflow'))) for (const k of Object.keys(f.parameters.workflowInputs.value)) { assert(ent.has(k)); assert(k === 'operacao' || N.Motor.parameters.jsCode.includes(k), k); }
});
console.log(n, 'grupos de teste passaram');
