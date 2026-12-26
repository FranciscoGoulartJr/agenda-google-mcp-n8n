# Agenda Google MCP: manual de instalação

Este manual mostra como transformar o seu n8n em um servidor MCP para o Google Calendar e o Google Tasks. Com ele, qualquer cliente MCP compatível pode consultar, criar, alterar, mover e excluir eventos e tarefas, com travas de segurança.

Nós o usamos com o OpenClaw, mas o projeto não depende dele. O capítulo 8 traz os requisitos do cliente.

**Autor:** Francisco Goulart. O projeto funciona e está em atividade na Zoirós Conexões Inteligentes.
**Versão:** 1.1.0, de 26/12/2026. **Licença:** MIT.

## Resumo da instalação

Os arquivos já trazem toda a lógica: você não programa nada. Estes são os ajustes que dependem de você:

1. **Google:** crie o seu acesso e ative as duas APIs (capítulo 4).
2. **n8n:** crie a credencial do Google, o token e a tabela de auditoria (capítulos 5 e 6).
3. **Core:** importe o arquivo, escolha a credencial em dois nós e a tabela em um (capítulo 7).
4. **MCP:** troque `ID-WORKFLOW-CORE` no arquivo com um único "localizar e substituir", importe e confira a credencial do token (capítulo 7).
5. **Configurações:** desligue o salvamento de execuções nos dois workflows e publique. A importação não traz essa opção (capítulo 7).
6. **Cliente:** cadastre o endereço e o token no seu cliente MCP (capítulo 8).

## 1. O que você vai montar

```
Cliente MCP  ->  n8n: Agenda Google - MCP  ->  n8n: Agenda Google - Core  ->  Google
```

- **Cliente MCP:** o programa de IA que usa a agenda, por exemplo, o OpenClaw. MCP é o protocolo que liga programas de IA a ferramentas externas.
- **Agenda Google - MCP:** workflow que confere o token e oferece 14 ferramentas.
- **Agenda Google - Core:** workflow que valida cada pedido, aplica as travas e fala com o Google.

As travas principais:

- Excluir exige duas etapas: uma prévia e a confirmação.
- Alterar, mover e excluir exigem a versão atual do item, para não desfazer uma mudança recente.
- Avisar convidados exige autorização explícita.
- Repetir um pedido de criação com o mesmo identificador não cria itens duplicados.
- A auditoria guarda só horário, operação, ID do item e resultado. Para que o n8n também não guarde o conteúdo da agenda, desligue o salvamento de execuções, como mostra o capítulo 7.

As confirmações dependem também do agente: é ele que mostra a prévia e espera o seu sim. A skill do capítulo 11 traz essas regras.

## 2. Antes de começar

Você precisa de:

- Um n8n que o seu cliente MCP consiga acessar, com HTTPS se estiver na internet. O projeto foi feito no n8n **2.50.12**. Em outras versões, os nomes dos menus podem mudar.
- Uma conta Google com Calendar e Tasks.
- Permissão para criar credenciais, tabelas de dados e workflows no n8n.
- Node.js 18 ou mais novo, só para os testes prontos.

Se o seu n8n usa modo fila com várias réplicas de webhook, envie todas as chamadas de `/mcp*` para uma única réplica. Sem isso, a conexão MCP cai com frequência.

## 3. Valores que você vai preencher

Os arquivos do projeto não trazem chaves nem IDs reais. No lugar de cada valor há um nome em letras maiúsculas:

| Nome | O que colocar | Onde você consegue |
|---|---|---|
| `DOMINIO-N8N` | Endereço do seu n8n, sem `https://` | No navegador, ao abrir o n8n |
| `ID-CLIENTE` | ID do cliente OAuth | Google Cloud, capítulo 4 |
| `CHAVE-SECRETA-CLIENTE` | Chave secreta do cliente OAuth | Google Cloud, capítulo 4 |
| `CHAVE-API` | Token que protege o serviço | Você gera, capítulo 5 |
| `ID-CREDENCIAL-GOOGLE` | Credencial Google no n8n | Escolhida na tela, capítulo 7 |
| `ID-CREDENCIAL-BEARER` | Credencial do token no n8n | Escolhida na tela, capítulo 7 |
| `ID-TABELA-AUDITORIA` | Tabela de auditoria | Escolhida na tela, capítulo 7 |
| `ID-WORKFLOW-CORE` | ID do workflow Core | Final do endereço do workflow aberto |
| `ID-WORKFLOW-MCP` | ID do workflow MCP | Final do endereço do workflow aberto |
| `ENDERECO-INTERNO-N8N` | Endereço do n8n visto pelo NGINX | Só no capítulo 10, opcional |
| `IP-DO-CLIENTE` | IP de onde o cliente MCP chama | Só no capítulo 10, opcional |

`ID-CLIENTE`, `CHAVE-SECRETA-CLIENTE` e `CHAVE-API` são confidenciais. Guarde-os em um gerenciador de senhas. Não os coloque em chat, captura de tela, arquivo do Git ou endereço de página.

## 4. Google Cloud

O objetivo é obter `ID-CLIENTE` e `CHAVE-SECRETA-CLIENTE`.

### 4.1 Copie o endereço de retorno do n8n

1. No n8n, crie uma credencial do tipo **Google OAuth2 API**.
2. Copie o valor de **OAuth Redirect URL**. Ele tem este formato:

```
https://DOMINIO-N8N/rest/oauth2-credential/callback
```

Se o n8n roda no seu próprio computador, o endereço começa com `http://localhost:5678`, e o Google aceita esse formato.

Deixe a tela aberta.

### 4.2 Escolha o tipo de aplicativo

| Situação | Tipo | Observação |
|---|---|---|
| Só a sua própria conta vai usar | **Pessoal** | Mais simples. Não expira em 7 dias |
| Contas da mesma organização do Google Workspace | **Interno** | O projeto precisa estar na organização |
| Contas de fora da organização | **Externo** | Em modo de teste, o acesso expira em 7 dias |

O tipo pessoal não pode ser trocado depois. Para mudar, crie outro projeto.

### 4.3 Caminho pessoal, recomendado para uso individual

1. Entre com a conta Google cuja agenda será usada. Só ela poderá autorizar o acesso.
2. Abra a [página do modo pessoal](https://console.cloud.google.com/auth/overview/personal).
3. Crie um projeto ou escolha um que já esteja no modo pessoal.
4. Em tipo de aplicativo, escolha **Aplicativo da Web**.
5. Em URIs de redirecionamento autorizados, cole o endereço do passo 4.1.
6. Leia e aceite os termos, se concordar, e continue.
7. Copie o ID do cliente e a chave secreta. A chave completa não aparece de novo depois que a janela é fechada.

### 4.4 Caminho interno ou externo

1. [Crie um projeto](https://console.cloud.google.com/projectcreate). Para o tipo interno, escolha a sua organização.
2. Abra a [plataforma de autenticação](https://console.cloud.google.com/auth/overview) e clique em **Começar**.
3. Informe o nome do app, o e-mail de suporte, o público (interno ou externo) e o e-mail de contato.
4. Em **Branding**, inclua o domínio do seu n8n nos domínios autorizados.
5. Se escolheu externo, inclua a sua conta em usuários de teste.
6. [Crie um cliente](https://console.cloud.google.com/auth/clients/create) do tipo **Aplicativo da Web** e cole o endereço do passo 4.1 nos URIs de redirecionamento autorizados.
7. Copie o ID do cliente e a chave secreta.

No tipo externo, publicar o app encerra o limite de 7 dias, mas o Google pode mostrar um aviso de app não verificado ou pedir verificação.

### 4.5 Ative as duas APIs

Confira no topo da página se o projeto certo está selecionado. Depois ative:

- [Google Calendar API](https://console.cloud.google.com/apis/library/calendar-json.googleapis.com)
- [Google Tasks API](https://console.cloud.google.com/apis/library/tasks.googleapis.com)

A busca também mostra a Cloud Tasks API. Ela é outro produto e não serve aqui.

## 5. Credenciais no n8n

### 5.1 Credencial do Google

Volte à credencial aberta no passo 4.1 e preencha:

1. **Nome:** `Agenda Google MCP`.
2. **Client ID:** o seu `ID-CLIENTE`.
3. **Client Secret:** a sua `CHAVE-SECRETA-CLIENTE`.
4. **Scope:** esta linha inteira, com os espaços:

```
https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar.calendarlist.readonly https://www.googleapis.com/auth/calendar.events.freebusy https://www.googleapis.com/auth/tasks
```

5. Clique em **Sign in with Google**, escolha a conta certa, autorize e salve.

Os escopos são as permissões pedidas ao Google. Estes quatro cobrem eventos, lista de agendas, horários ocupados e tarefas.

### 5.2 Token do serviço

Gere um valor aleatório de 32 bytes. No Linux ou no macOS:

```bash
openssl rand -hex 32
```

No Windows, com o Node.js instalado:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Esse valor é a sua `CHAVE-API`. Guarde-o e crie no n8n uma credencial do tipo **Bearer Auth** com o nome `Agenda Google MCP - Token`, colando o valor no campo do token.

## 6. Tabela de auditoria

No n8n, crie uma tabela de dados chamada `agenda_google_auditoria` com quatro colunas de texto:

| Coluna | Conteúdo |
|---|---|
| `horario` | Quando a operação aconteceu |
| `operacao` | Nome da ferramenta |
| `item_id` | ID do evento ou da tarefa |
| `resultado` | Sucesso ou código do erro |

Títulos, descrições e convidados não são gravados.

## 7. Importar os workflows

Importe primeiro o Core, porque o MCP precisa do ID dele. Se o n8n perguntar se o arquivo veio de uma ferramenta de IA, clique em **Skip**.

### 7.1 Agenda Google - Core

![Diagrama de nós do workflow Agenda Google - Core](imagens/workflow-core.png)

1. Crie um workflow e importe o arquivo `workflows/agenda-google-core.json`.
2. Abra os nós **Google com corpo** e **Google sem corpo** e escolha a credencial `Agenda Google MCP` nos dois.
3. Abra o nó **Registrar auditoria** e escolha a tabela `agenda_google_auditoria`.
4. Se o seu fuso não for o de São Paulo, abra o nó **Motor** e troque juntas as constantes `FUSO` e `DESLOCAMENTO`. O deslocamento é fixo: em lugares com horário de verão, ajuste-o quando o horário mudar.
5. Salve e anote o ID do workflow, que aparece no final do endereço da página.

O que cada nó faz:

| Nó | Função |
|---|---|
| Entrada | Recebe o pedido do workflow MCP |
| Motor | Valida os campos, aplica as travas e decide a próxima chamada |
| Chamar o Google? | Separa quem ainda precisa do Google de quem já tem resposta |
| Esperar antes? e Esperar | Aguardam antes de repetir uma chamada recusada por limite |
| Tem corpo? | Separa chamadas com e sem dados a enviar |
| Google com corpo e Google sem corpo | Fazem a chamada e devolvem o resultado ao Motor |
| Auditar? e Registrar auditoria | Registram as gravações na tabela |
| Responder | Devolve a resposta padrão |

### 7.2 Agenda Google - MCP

![Diagrama de nós do workflow Agenda Google - MCP](imagens/workflow-mcp.png)

1. Abra `workflows/agenda-google-mcp.json` em um editor de texto e troque todas as ocorrências de `ID-WORKFLOW-CORE` pelo ID anotado. São 14, uma por ferramenta.
2. Crie outro workflow e importe o arquivo alterado.
3. Abra o nó **Agenda Google** e confira **Authentication: Bearer Auth**. Se a credencial `Agenda Google MCP - Token` não aparecer escolhida, escolha-a.
4. Salve e anote o ID deste workflow.

Nunca use `Authentication: None`, nem para testar. Sem autenticação, quem descobrir o endereço controla a sua agenda.

### 7.3 Configurar e publicar

A importação pela tela não traz as configurações do workflow. Faça estes ajustes à mão:

1. **Nos dois workflows**, abra as configurações e desligue o salvamento de execuções: com sucesso, com falha, manuais e de progresso. Sem isso, o n8n pode guardar títulos, descrições e convidados no histórico.
2. **No Core**, na opção que define quais workflows podem chamá-lo, escolha a lista de workflows e informe o seu `ID-WORKFLOW-MCP`. Este passo é recomendado, mas o serviço funciona sem ele.
3. Publique o Core e depois o MCP.

O endereço do serviço fica assim:

```
https://DOMINIO-N8N/mcp/agenda-google
```

O endereço com `/mcp-test/` só funciona com o editor aberto. Use sempre o de produção.

## 8. Conectar o cliente

O projeto é um servidor MCP comum. O seu cliente precisa atender a três requisitos:

- Aceitar MCP por HTTP, também chamado de Streamable HTTP.
- Enviar o cabeçalho `Authorization: Bearer CHAVE-API`.
- Conseguir acessar o endereço do n8n.

| Onde o cliente roda | O que é preciso |
|---|---|
| Na mesma máquina ou rede do n8n | O endereço interno ou o público |
| Em outro computador ou servidor | n8n na internet, com HTTPS. Não restrinja a rota ao IP do servidor |
| Em um serviço na nuvem | O mesmo, e o serviço precisa aceitar token no cabeçalho. Os que só aceitam login OAuth não funcionam com este token |

Para cadastrar em qualquer cliente, use estes dados:

```
Tipo:       HTTP (Streamable HTTP)
Endereço:   https://DOMINIO-N8N/mcp/agenda-google
Cabeçalho:  Authorization: Bearer CHAVE-API
```

Nos exemplos a seguir, a `CHAVE-API` fica na variável de ambiente `AGENDA_MCP_TOKEN`, fora dos arquivos compartilhados.

### OpenClaw, o cliente que usamos

Use os trechos de `exemplos/openclaw.json5`. Se você já usa `tools.allow`, acrescente `agenda-google__*` sem apagar o que existe. Para negar o acesso a um agente, inclua o mesmo texto em `tools.deny` dele.

Ao criar uma ferramenta nova, acrescente o nome dela em `toolFilter.include`. Na versão 2026.12.14, é essa mudança que faz o Gateway abandonar a lista antiga. O comando `openclaw mcp reload` não basta, porque vale só para a linha de comando.

### Claude Code

Copie `exemplos/claude-code.mcp.json` para `.mcp.json`, na raiz do seu projeto, e defina a variável `AGENDA_MCP_TOKEN` antes de abrir o Claude Code.

### Codex

Acrescente o conteúdo de `exemplos/codex-config.toml` ao arquivo `~/.codex/config.toml`.

Até agora, o uso real foi testado só com o OpenClaw. Os exemplos do Claude Code e do Codex seguem a documentação oficial, mas não foram testados neste projeto. Em qualquer cliente, faça os testes do capítulo 9.

## 9. Testar

### 9.1 Lógica, sem Google

Na pasta do projeto:

```bash
node testes/testar-core.js
```

O resultado esperado é `16 grupos de teste passaram`. Esse teste usa um Google simulado.

### 9.2 Serviço no ar

Defina `AGENDA_MCP_URL` e `AGENDA_MCP_TOKEN` no terminal e rode:

```bash
node testes/testar-mcp.mjs
```

O teste só lê. Ele confere a recusa sem token e com token errado, a lista de 14 ferramentas e a leitura dos calendários.

### 9.3 Ciclo completo pelo agente

Use itens com o prefixo `[TESTE]`, em data futura e sem convidados:

1. Peça os compromissos de amanhã e compare com o Google Calendar.
2. Peça para criar um evento de teste e confira na agenda.
3. Peça para mudar o horário desse evento.
4. Se tiver outra agenda, peça para mover o evento para ela.
5. Peça para excluir. O agente deve mostrar a prévia e esperar o seu sim.
6. Repita o ciclo com uma tarefa: criar, concluir e excluir.
7. Abra a tabela de auditoria e confira que não há títulos.

## 10. Proteção extra no NGINX (opcional)

Para quem hospeda o n8n, o arquivo `exemplos/nginx.conf` cria uma rota própria com limite de chamadas. Se o cliente MCP usa sempre o mesmo IP, ative também o `allow` e o `deny`. Com eles ativos, clientes em outros endereços são recusados, mesmo com o token certo.

1. Faça uma cópia do arquivo atual do site.
2. Inclua as duas partes do exemplo e troque `ENDERECO-INTERNO-N8N` e, se for usar, `IP-DO-CLIENTE`.
3. Rode `nginx -t`. Só continue se o teste passar.
4. Rode `nginx -s reload`.
5. Repita o teste do passo 9.2.

Se o NGINX roda em contêiner, ele pode ver outro IP no lugar do IP do cliente. Confira no log de acesso antes de ativar a regra.

## 11. Skill para Claude e OpenAI

A pasta `docs/skill/agenda-google-mcp` ensina o agente a usar as ferramentas com segurança e a orientar a instalação. Ela é escrita em Markdown, no formato aberto Agent Skills:

```
agenda-google-mcp/
  SKILL.md                    regras de uso, ferramentas e erros
  references/instalacao.md    guia curto de instalação e diagnóstico
```

A skill não contém chaves e não substitui a conexão do capítulo 8: o agente precisa das duas.

| Onde | Como instalar |
|---|---|
| Claude Code | Copie a pasta para `~/.claude/skills/` ou para `.claude/skills/` do projeto |
| Claude, no site ou aplicativo | Compacte a pasta em ZIP e envie na área de plugins ou de skills |
| Codex | Copie a pasta para `~/.agents/skills/` ou para `.agents/skills/` do projeto |
| ChatGPT | Em **Plugins**, aba **Skills**, use a opção de enviar do computador. Depende do plano e da permissão do administrador |

No ZIP, a pasta `agenda-google-mcp` deve ficar na raiz, com o `SKILL.md` dentro dela. Os menus mudam com frequência. Consulte a ajuda do [Claude](https://support.claude.com/en/articles/12512180-use-skills-in-claude) e do [ChatGPT](https://help.openai.com/en/articles/20001066-skills-in-chatgpt).

## 12. As 14 ferramentas

| Ferramenta | O que faz |
|---|---|
| `agenda_listar_calendarios` | Lista as agendas da conta |
| `agenda_listar_eventos` | Lista eventos por período, texto e agenda |
| `agenda_obter_evento` | Lê um evento |
| `agenda_consultar_disponibilidade` | Mostra horários ocupados |
| `agenda_criar_evento` | Cria um evento |
| `agenda_alterar_evento` | Altera os campos informados |
| `agenda_mover_evento` | Move um evento para outra agenda |
| `agenda_excluir_evento` | Exclui um evento, com prévia e confirmação |
| `tarefas_listar_listas` | Lista as listas de tarefas |
| `tarefas_listar` | Lista tarefas |
| `tarefas_obter` | Lê uma tarefa |
| `tarefas_criar` | Cria uma tarefa |
| `tarefas_alterar` | Altera, conclui ou reabre uma tarefa |
| `tarefas_excluir` | Exclui uma tarefa, com prévia e confirmação |

Limites do Google:

- Só eventos comuns podem ser movidos. Em eventos que se repetem, só a série inteira.
- Ao mover, os lembretes passam a ser os da agenda de destino.
- O Google Tasks guarda a data do prazo, mas não o horário.

## 13. Problemas comuns

| Sinal | Causa provável | O que fazer |
|---|---|---|
| `redirect_uri_mismatch` | O endereço no Google difere do mostrado no n8n | Copie de novo, sem espaço nem barra a mais |
| `client_user_mismatch` | Modo pessoal, com login em outra conta | Entre com a conta que criou o projeto |
| `org_internal` | App interno, com conta de fora | Use uma conta da organização |
| `access_denied` | Conta fora dos usuários de teste | Inclua a conta no Google Cloud |
| O acesso cai depois de 7 dias | App externo em modo de teste | Veja o capítulo 4 |
| 401 ou 403 em toda chamada | Token errado ou IP bloqueado | Confira a `CHAVE-API` e a regra de IP |
| 404 | MCP não publicado ou endereço de teste | Publique e use o endereço de produção |
| 429 | Chamadas demais em pouco tempo | Espere e repita |
| `CREDENCIAL_EXPIRADA` | O Google revogou o acesso | Reconecte a credencial no n8n |
| `SEM_PERMISSAO` em tudo | API desativada | Ative as duas APIs no projeto certo |
| A ferramenta nova não aparece | O cliente guardou a lista antiga | Abra uma sessão nova. No OpenClaw, veja o capítulo 8 |

## 14. Manutenção

- **Trocar o token:** gere outro valor, atualize a credencial no n8n e depois o cliente. Entre os dois passos, as chamadas são recusadas.
- **Suspeita de vazamento:** despublique o workflow MCP na hora e só então troque o token. Se a chave do Google vazou, crie outra no Google Cloud e apague a antiga.
- **Atualizar o n8n:** repita os testes do capítulo 9 depois da atualização.
- **Compartilhar os workflows:** antes de enviar um arquivo exportado, troque os IDs e nomes de credenciais pelos nomes do capítulo 3.

## 15. Remover tudo

1. Despublique os dois workflows no n8n.
2. Retire o servidor e o token do cliente MCP.
3. Remova o acesso do app em [conexões da Conta Google](https://myaccount.google.com/connections).
4. Apague as duas credenciais do n8n e o cliente OAuth no Google Cloud.
5. Se usou o capítulo 10, restaure a cópia do NGINX, rode `nginx -t` e recarregue.

Remover o serviço não apaga eventos nem tarefas.
