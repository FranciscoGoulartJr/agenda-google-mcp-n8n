# Google Calendar MCP: installation manual

This manual shows how to turn your n8n into an MCP server for Google Calendar and Google Tasks. With it, any compatible MCP client can read, create, update, move, and delete events and tasks, with safety checks in place.

We use it with OpenClaw, but the project does not depend on it. Chapter 8 lists what a client needs.

**Author:** Francisco Goulart. The project is up and running at Zoirós Conexões Inteligentes.
**Version:** 1.1.0, December 26, 2026. **License:** MIT.

The workflows were written in Portuguese, so node names, tool names, placeholders, and response messages are in that language. This manual explains each one.

## Installation summary

The files already contain all the logic, so there is nothing to code. These are the steps that depend on you:

1. **Google:** create your access and enable the two APIs (chapter 4).
2. **n8n:** create the Google credential, the token, and the audit table (chapters 5 and 6).
3. **Core:** import the file, then select the credential in two nodes and the table in one (chapter 7).
4. **MCP:** replace `ID-WORKFLOW-CORE` in the file with a single find and replace, import it, and check the token credential (chapter 7).
5. **Settings:** turn off execution saving in both workflows and publish them. Importing does not carry this setting over (chapter 7).
6. **Client:** add the address and the token to your MCP client (chapter 8).

## 1. What you will build

```
MCP client  ->  n8n: Agenda Google - MCP  ->  n8n: Agenda Google - Core  ->  Google
```

- **MCP client:** the AI program that uses the calendar, such as OpenClaw. MCP is the protocol that connects AI programs to external tools.
- **Agenda Google - MCP:** the workflow that checks the token and offers 14 tools.
- **Agenda Google - Core:** the workflow that validates each request, applies the safety checks, and talks to Google.

The main safety checks:

- Deleting takes two steps: a preview and a confirmation.
- Updating, moving, and deleting require the item's current version, so recent changes are not overwritten.
- Notifying guests requires explicit authorization.
- Repeating a create request with the same identifier does not create duplicates.
- The audit log stores only the time, operation, item ID, and result. To keep n8n from storing calendar content as well, turn off execution saving, as shown in chapter 7.

Confirmations also depend on the agent: it is the one that shows you the preview and waits for your yes. The skill in chapter 11 includes these rules.

## 2. Before you start

You need:

- An n8n instance that your MCP client can reach, with HTTPS if it is on the internet. The project was built on n8n **2.50.12**. Menu names may differ in other versions.
- A Google account with Calendar and Tasks.
- Permission to create credentials, data tables, and workflows in n8n.
- Node.js 18 or later, only for the ready-made tests.

If your n8n runs in queue mode with several webhook replicas, send all `/mcp*` calls to a single replica. Otherwise, the MCP connection will drop often.

## 3. Values you will fill in

The project files contain no real keys or IDs. Each value is replaced by a name in capital letters:

| Name | What to use | Where to get it |
|---|---|---|
| `DOMINIO-N8N` | Your n8n address, without `https://` | In the browser, when you open n8n |
| `ID-CLIENTE` | OAuth client ID | Google Cloud, chapter 4 |
| `CHAVE-SECRETA-CLIENTE` | OAuth client secret | Google Cloud, chapter 4 |
| `CHAVE-API` | Token that protects the service | You generate it, chapter 5 |
| `ID-CREDENCIAL-GOOGLE` | Google credential in n8n | Selected on screen, chapter 7 |
| `ID-CREDENCIAL-BEARER` | Token credential in n8n | Selected on screen, chapter 7 |
| `ID-TABELA-AUDITORIA` | Audit table | Selected on screen, chapter 7 |
| `ID-WORKFLOW-CORE` | ID of the Core workflow | End of the address of the open workflow |
| `ID-WORKFLOW-MCP` | ID of the MCP workflow | End of the address of the open workflow |
| `ENDERECO-INTERNO-N8N` | n8n address as seen by NGINX | Chapter 10 only, optional |
| `IP-DO-CLIENTE` | IP address the MCP client calls from | Chapter 10 only, optional |

`ID-CLIENTE`, `CHAVE-SECRETA-CLIENTE`, and `CHAVE-API` are confidential. Keep them in a password manager. Do not put them in chats, screenshots, Git files, or page addresses.

## 4. Google Cloud

The goal is to get `ID-CLIENTE` and `CHAVE-SECRETA-CLIENTE`.

### 4.1 Copy the n8n redirect address

1. In n8n, create a credential of type **Google OAuth2 API**.
2. Copy the **OAuth Redirect URL**. It looks like this:

```
https://DOMINIO-N8N/rest/oauth2-credential/callback
```

If n8n runs on your own computer, the address starts with `http://localhost:5678`, and Google accepts that format.

Leave the screen open.

### 4.2 Choose the app type

| Situation | Type | Note |
|---|---|---|
| Only your own account will use it | **Personal** | Simplest. Does not expire after 7 days |
| Accounts in the same Google Workspace organization | **Internal** | The project must belong to the organization |
| Accounts outside the organization | **External** | In testing mode, access expires after 7 days |

The personal type cannot be changed later. To switch, create another project.

### 4.3 Personal path, recommended for individual use

1. Sign in with the Google account whose calendar will be used. Only that account will be able to authorize access.
2. Open the [personal mode page](https://console.cloud.google.com/auth/overview/personal).
3. Create a project or choose one that is already in personal mode.
4. For the application type, choose **Web application**.
5. Under authorized redirect URIs, paste the address from step 4.1.
6. Read the terms, accept them if you agree, and continue.
7. Copy the client ID and the client secret. The full secret is not shown again after you close the window.

### 4.4 Internal or external path

1. [Create a project](https://console.cloud.google.com/projectcreate). For the internal type, choose your organization.
2. Open the [authentication platform](https://console.cloud.google.com/auth/overview) and click **Get started**.
3. Enter the app name, support email, audience (internal or external), and contact email.
4. Under **Branding**, add your n8n domain to the authorized domains.
5. If you chose external, add your account as a test user.
6. [Create a client](https://console.cloud.google.com/auth/clients/create) of type **Web application** and paste the address from step 4.1 under authorized redirect URIs.
7. Copy the client ID and the client secret.

For the external type, publishing the app removes the 7-day limit, but Google may show an unverified app warning or ask for verification.

### 4.5 Enable the two APIs

Check at the top of the page that the right project is selected. Then enable:

- [Google Calendar API](https://console.cloud.google.com/apis/library/calendar-json.googleapis.com)
- [Google Tasks API](https://console.cloud.google.com/apis/library/tasks.googleapis.com)

The search also shows the Cloud Tasks API. That is a different product and does not work here.

## 5. Credentials in n8n

### 5.1 Google credential

Go back to the credential you left open in step 4.1 and fill in:

1. **Name:** `Agenda Google MCP`.
2. **Client ID:** your `ID-CLIENTE`.
3. **Client Secret:** your `CHAVE-SECRETA-CLIENTE`.
4. **Scope:** this entire line, including the spaces:

```
https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar.calendarlist.readonly https://www.googleapis.com/auth/calendar.events.freebusy https://www.googleapis.com/auth/tasks
```

5. Click **Sign in with Google**, choose the right account, authorize, and save.

Scopes are the permissions requested from Google. These four cover events, the calendar list, busy times, and tasks.

### 5.2 Service token

Generate a random 32-byte value. On Linux or macOS:

```bash
openssl rand -hex 32
```

On Windows, with Node.js installed:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

This value is your `CHAVE-API`. Store it, then create a **Bearer Auth** credential in n8n named `Agenda Google MCP - Token` and paste the value into the token field.

## 6. Audit table

In n8n, create a data table named `agenda_google_auditoria` with four text columns:

| Column | Content |
|---|---|
| `horario` | When the operation happened |
| `operacao` | Tool name |
| `item_id` | Event or task ID |
| `resultado` | Success or error code |

Titles, descriptions, and guests are not recorded.

## 7. Import the workflows

Import Core first, because MCP needs its ID. If n8n asks whether the file came from an AI tool, click **Skip**.

### 7.1 Agenda Google - Core

![Node diagram of the Agenda Google - Core workflow](../imagens/workflow-core.png)

1. Create a workflow and import the file `workflows/agenda-google-core.json`.
2. Open the nodes **Google com corpo** and **Google sem corpo** and select the `Agenda Google MCP` credential in both.
3. Open the node **Registrar auditoria** and select the table `agenda_google_auditoria`.
4. If you are not in the São Paulo time zone, open the node **Motor** and change the constants `FUSO` (time zone) and `DESLOCAMENTO` (UTC offset) together. The offset is fixed: in places with daylight saving time, adjust it whenever the clocks change.
5. Save and write down the workflow ID, shown at the end of the page address.

What each node does:

| Node | Purpose |
|---|---|
| Entrada (input) | Receives the request from the MCP workflow |
| Motor (engine) | Validates the fields, applies the safety checks, and decides the next call |
| Chamar o Google? (call Google?) | Separates requests that still need Google from those that already have an answer |
| Esperar antes? and Esperar (wait) | Wait before repeating a call refused because of a rate limit |
| Tem corpo? (has a body?) | Separates calls with and without data to send |
| Google com corpo and Google sem corpo (with and without a body) | Make the call and return the result to Motor |
| Auditar? and Registrar auditoria (audit) | Record write operations in the table |
| Responder (reply) | Returns the standard response |

### 7.2 Agenda Google - MCP

![Node diagram of the Agenda Google - MCP workflow](../imagens/workflow-mcp.png)

1. Open `workflows/agenda-google-mcp.json` in a text editor and replace every occurrence of `ID-WORKFLOW-CORE` with the ID you wrote down. There are 14, one per tool.
2. Create another workflow and import the edited file.
3. Open the node **Agenda Google** and check **Authentication: Bearer Auth**. If the `Agenda Google MCP - Token` credential is not already selected, select it.
4. Save and write down the ID of this workflow.

Never use `Authentication: None`, not even for testing. Without authentication, anyone who finds the address controls your calendar.

### 7.3 Configure and publish

Importing through the screen does not carry over the workflow settings. Make these changes by hand:

1. **In both workflows**, open the settings and turn off execution saving: successful, failed, manual, and progress. Otherwise, n8n may store titles, descriptions, and guests in its history.
2. **In Core**, in the option that defines which workflows can call it, choose the list of workflows and enter your `ID-WORKFLOW-MCP`. This step is recommended, but the service works without it.
3. Publish Core, then MCP.

The service address looks like this:

```
https://DOMINIO-N8N/mcp/agenda-google
```

The address with `/mcp-test/` works only while the editor is open. Always use the production address.

## 8. Connect the client

The project is a standard MCP server. Your client must meet three requirements:

- Accept MCP over HTTP, also called Streamable HTTP.
- Send the header `Authorization: Bearer CHAVE-API`.
- Be able to reach the n8n address.

| Where the client runs | What it takes |
|---|---|
| On the same machine or network as n8n | The internal or the public address |
| On another computer or server | n8n on the internet, with HTTPS. Do not restrict the route to the server's IP address |
| In a cloud service | The same, and the service must accept a token in the header. Services that accept only OAuth sign-in do not work with this token |

To add it to any client, use these details:

```
Type:     HTTP (Streamable HTTP)
Address:  https://DOMINIO-N8N/mcp/agenda-google
Header:   Authorization: Bearer CHAVE-API
```

In the examples below, `CHAVE-API` is kept in the environment variable `AGENDA_MCP_TOKEN`, outside shared files.

### OpenClaw, the client we use

Use the snippets in `exemplos/openclaw.json5`. If you already use `tools.allow`, add `agenda-google__*` without deleting what is there. To deny access to an agent, add the same text to its `tools.deny`.

When you create a new tool, add its name to `toolFilter.include`. In version 2026.12.14, that change is what makes the Gateway drop the old list. The command `openclaw mcp reload` is not enough, because it affects only the command line.

### Claude Code

Copy `exemplos/claude-code.mcp.json` to `.mcp.json` in the root of your project, and set the variable `AGENDA_MCP_TOKEN` before you open Claude Code.

### Codex

Add the contents of `exemplos/codex-config.toml` to the file `~/.codex/config.toml`.

So far, real use has been tested only with OpenClaw. The Claude Code and Codex examples follow the official documentation but were not tested in this project. With any client, run the tests in chapter 9.

## 9. Test

### 9.1 Logic, without Google

In the project folder:

```bash
node testes/testar-core.js
```

The expected result is `16 grupos de teste passaram` (16 test groups passed). This test uses a simulated Google.

### 9.2 Live service

Set `AGENDA_MCP_URL` and `AGENDA_MCP_TOKEN` in the terminal and run:

```bash
node testes/testar-mcp.mjs
```

The test is read-only. It checks that calls without a token or with a wrong token are refused, that 14 tools are listed, and that the calendars can be read. `PASSOU` means passed and `FALHOU` means failed.

### 9.3 Full cycle through the agent

Use items with the prefix `[TESTE]`, on a future date and without guests:

1. Ask for tomorrow's events and compare them with Google Calendar.
2. Ask it to create a test event and check the calendar.
3. Ask it to change the time of that event.
4. If you have another calendar, ask it to move the event there.
5. Ask it to delete the event. The agent must show the preview and wait for your yes.
6. Repeat the cycle with a task: create, complete, and delete.
7. Open the audit table and check that it contains no titles.

## 10. Extra protection in NGINX (optional)

If you host n8n yourself, the file `exemplos/nginx.conf` creates a dedicated route with a rate limit. If the MCP client always uses the same IP address, also enable `allow` and `deny`. With them enabled, clients at other addresses are refused, even with the right token.

1. Make a copy of the site's current file.
2. Add both parts of the example and replace `ENDERECO-INTERNO-N8N` and, if you use it, `IP-DO-CLIENTE`.
3. Run `nginx -t`. Continue only if the test passes.
4. Run `nginx -s reload`.
5. Repeat the test in step 9.2.

If NGINX runs in a container, it may see a different IP address instead of the client's. Check the access log before you enable the rule.

## 11. Skill for Claude and OpenAI

The folder `docs/en/skill/agenda-google-mcp` teaches the agent to use the tools safely and to guide the installation. It is written in Markdown, in the open Agent Skills format:

```
agenda-google-mcp/
  SKILL.md                    usage rules, tools, and errors
  references/installation.md  short installation and troubleshooting guide
```

The skill contains no keys and does not replace the connection in chapter 8: the agent needs both. The Portuguese version has the same name, so install only one of them.

| Where | How to install |
|---|---|
| Claude Code | Copy the folder to `~/.claude/skills/` or to the project's `.claude/skills/` |
| Claude, website or app | Compress the folder into a ZIP file and upload it in the plugins or skills area |
| Codex | Copy the folder to `~/.agents/skills/` or to the project's `.agents/skills/` |
| ChatGPT | In **Plugins**, on the **Skills** tab, use the option to upload from your computer. Depends on your plan and on administrator permission |

In the ZIP file, the `agenda-google-mcp` folder must be at the root, with `SKILL.md` inside it. Menus change often. See the help pages for [Claude](https://support.claude.com/en/articles/12512180-use-skills-in-claude) and [ChatGPT](https://help.openai.com/en/articles/20001066-skills-in-chatgpt).

## 12. The 14 tools

| Tool | What it does |
|---|---|
| `agenda_listar_calendarios` | Lists the account's calendars |
| `agenda_listar_eventos` | Lists events by period, text, and calendar |
| `agenda_obter_evento` | Reads an event |
| `agenda_consultar_disponibilidade` | Shows busy times |
| `agenda_criar_evento` | Creates an event |
| `agenda_alterar_evento` | Updates the fields provided |
| `agenda_mover_evento` | Moves an event to another calendar |
| `agenda_excluir_evento` | Deletes an event, with preview and confirmation |
| `tarefas_listar_listas` | Lists the task lists |
| `tarefas_listar` | Lists tasks |
| `tarefas_obter` | Reads a task |
| `tarefas_criar` | Creates a task |
| `tarefas_alterar` | Updates, completes, or reopens a task |
| `tarefas_excluir` | Deletes a task, with preview and confirmation |

Google's limits:

- Only regular events can be moved. For recurring events, only the entire series.
- After a move, the reminders become those of the destination calendar.
- Google Tasks stores the due date but not the time.

## 13. Common problems

| Sign | Likely cause | What to do |
|---|---|---|
| `redirect_uri_mismatch` | The address in Google differs from the one shown in n8n | Copy it again, with no extra space or slash |
| `client_user_mismatch` | Personal mode, signed in with another account | Sign in with the account that created the project |
| `org_internal` | Internal app, with an outside account | Use an account from the organization |
| `access_denied` | Account not listed as a test user | Add the account in Google Cloud |
| Access drops after 7 days | External app in testing mode | See chapter 4 |
| 401 or 403 on every call | Wrong token or blocked IP address | Check `CHAVE-API` and the IP rule |
| 404 | MCP not published, or test address | Publish it and use the production address |
| 429 | Too many calls in a short time | Wait and try again |
| `CREDENCIAL_EXPIRADA` | Google revoked the access | Reconnect the credential in n8n |
| `SEM_PERMISSAO` on everything | API not enabled | Enable both APIs in the right project |
| The new tool does not appear | The client kept the old list | Open a new session. For OpenClaw, see chapter 8 |

## 14. Maintenance

- **Changing the token:** generate another value, update the credential in n8n, and then the client. Between the two steps, calls are refused.
- **Suspected leak:** unpublish the MCP workflow right away, and only then change the token. If the Google secret leaked, create another one in Google Cloud and delete the old one.
- **Updating n8n:** repeat the tests in chapter 9 after the update.
- **Sharing the workflows:** before you send an exported file, replace the IDs and credential names with the names in chapter 3.

## 15. Remove everything

1. Unpublish both workflows in n8n.
2. Remove the server and the token from the MCP client.
3. Remove the app's access in [Google Account connections](https://myaccount.google.com/connections).
4. Delete both credentials in n8n and the OAuth client in Google Cloud.
5. If you used chapter 10, restore the NGINX copy, run `nginx -t`, and reload.

Removing the service does not delete events or tasks.
