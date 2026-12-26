# Instalar e diagnosticar o Agenda Google MCP

Guia curto para orientar uma pessoa. O passo a passo completo está em `docs/MANUAL-DE-INSTALACAO.md`, no repositório do projeto.

## Limites de quem orienta

- O login no Google, a chave secreta e o token são da pessoa. Não peça esses valores na conversa e não os digite por ela.
- Nunca deixe o gatilho MCP com `Authentication = None`, nem para testar.
- Não altere workflows, credenciais ou rotas que já existam sem autorização.
- Avance uma etapa por vez e confira o resultado antes da próxima.

## Peças

```
Qualquer cliente MCP compatível -> n8n "Agenda Google - MCP" -> n8n "Agenda Google - Core" -> Google
```

O workflow MCP confere o token e oferece as ferramentas. O Core valida os pedidos, aplica as travas e fala com o Google.

## Etapas

1. **Google Cloud:** crie o cliente OAuth do tipo aplicativo da Web. Para uso só da própria conta, prefira o modo pessoal (<https://console.cloud.google.com/auth/overview/personal>). Ative a Google Calendar API e a Google Tasks API.
2. **URI de redirecionamento:** copie da credencial do n8n. Termina em `/rest/oauth2-credential/callback`.
3. **n8n, credencial Google:** tipo **Google OAuth2 API**, com estes escopos em uma linha:

```
https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar.calendarlist.readonly https://www.googleapis.com/auth/calendar.events.freebusy https://www.googleapis.com/auth/tasks
```

4. **n8n, token:** credencial **Bearer Auth** com um valor aleatório de 32 bytes ou mais.
5. **n8n, auditoria:** tabela de dados `agenda_google_auditoria`, com as colunas de texto `horario`, `operacao`, `item_id` e `resultado`.
6. **Core:** importe `workflows/agenda-google-core.json`, escolha a credencial Google nos dois nós HTTP e a tabela no nó de auditoria.
7. **MCP:** troque `ID-WORKFLOW-CORE` pelo ID do Core no arquivo `workflows/agenda-google-mcp.json`, importe e escolha a credencial Bearer no gatilho.
8. **Configurações:** a importação pela tela não as traz. Nos dois workflows, desligue o salvamento de execuções. No Core, permita chamadas só do workflow MCP.
9. **Publicação:** publique o Core e depois o MCP.
10. **Cliente:** serve qualquer um que aceite MCP por HTTP com token Bearer e alcance o n8n. Cadastre a URL `https://DOMINIO-N8N/mcp/agenda-google` com o cabeçalho `Authorization: Bearer CHAVE-API`.
11. **Teste:** rode `testes/testar-mcp.mjs`. Depois faça um ciclo completo com itens `[TESTE]`, em data futura e sem convidados.

## Diagnóstico

| Sinal | Causa provável | O que fazer |
|---|---|---|
| `redirect_uri_mismatch` | O URI no Google difere do mostrado no n8n | Copie de novo, sem espaço nem barra a mais |
| `client_user_mismatch` | Modo pessoal, com login em outra conta | Entre com a conta que criou o projeto |
| `org_internal` | App interno, com conta de fora da organização | Use uma conta da organização ou outro tipo de público |
| `access_denied` | App externo em teste, com conta fora da lista | Inclua a conta em usuários de teste |
| Acesso cai depois de 7 dias | App externo em modo de teste | Veja a etapa do Google no manual |
| 401 ou 403 em toda chamada | Token diferente ou rota bloqueada por IP | Confira o token e a regra de IP |
| 404 | Workflow MCP não publicado ou URL de teste | Publique e use a URL de produção |
| `CREDENCIAL_EXPIRADA` | O Google revogou o acesso | Reconecte a credencial no n8n |
| `SEM_PERMISSAO` em tudo | API não ativada | Ative as duas APIs no projeto certo |
| A ferramenta nova não aparece | O cliente guardou a lista antiga | Reconecte o servidor ou abra uma sessão nova |
| Conexão cai com n8n em modo fila | Várias réplicas de webhook | Envie `/mcp*` a uma única réplica |
