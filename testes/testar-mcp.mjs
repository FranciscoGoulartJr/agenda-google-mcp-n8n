// Confere o serviço no ar: recusa sem token, aceita com token e lista as ferramentas.
// Só lê. Uso, com Node.js 18 ou mais novo:
//   AGENDA_MCP_URL=https://DOMINIO-N8N/mcp/agenda-google AGENDA_MCP_TOKEN=... node testes/testar-mcp.mjs
const url = process.env.AGENDA_MCP_URL, token = process.env.AGENDA_MCP_TOKEN;
if (!url || !token) { console.error('Defina AGENDA_MCP_URL e AGENDA_MCP_TOKEN.'); process.exit(2); }

let sessao, id = 1, falhas = 0;
const enviar = (corpo, chave) => fetch(url, {
  method: 'POST',
  headers: {
    'content-type': 'application/json', accept: 'application/json, text/event-stream',
    ...(chave ? { authorization: `Bearer ${chave}` } : {}), ...(sessao ? { 'mcp-session-id': sessao } : {}),
  },
  body: JSON.stringify(corpo),
});
async function chamar(method, params) {
  const r = await enviar({ jsonrpc: '2.0', id: id++, method, params }, token);
  sessao = r.headers.get('mcp-session-id') || sessao;
  const t = await r.text(), linha = t.split('\n').find((l) => l.startsWith('data:'));
  try { return JSON.parse(linha ? linha.slice(5) : t); } catch { throw new Error(`HTTP ${r.status}: ${t.slice(0, 200)}`); }
}
const conferir = (nome, certo, detalhe = '') => { if (!certo) falhas++; console.log(certo ? 'PASSOU' : 'FALHOU', nome, detalhe); };

const inicio = { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'teste-agenda', version: '1' } };
for (const [nome, chave] of [['sem token', ''], ['com token errado', 'errado']]) {
  const r = await enviar({ jsonrpc: '2.0', id: id++, method: 'initialize', params: inicio }, chave);
  conferir(`recusa ${nome}`, r.status === 401 || r.status === 403, `HTTP ${r.status}`);
}
try {
  await chamar('initialize', inicio);
  await enviar({ jsonrpc: '2.0', method: 'notifications/initialized' }, token);
  const { tools } = (await chamar('tools/list', {})).result;
  conferir('lista 14 ferramentas', tools.length === 14, `${tools.length} encontradas`);
  const r = await chamar('tools/call', { name: 'agenda_listar_calendarios', arguments: { pagina: '' } });
  const texto = r.result?.content?.[0]?.text || JSON.stringify(r);
  // Mostra só o código do erro: a resposta tem nomes de agendas e e-mails.
  conferir('lê os calendários', /"ok"\s*:\s*true/.test(texto), /"codigo"\s*:\s*"([A-Z_]+)"/.exec(texto)?.[1] || '');
} catch (e) { conferir('conversa com o serviço', false, e.message); }
process.exitCode = falhas ? 1 : 0;
