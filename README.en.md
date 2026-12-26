# Google Calendar MCP for n8n

[Versão em português](README.md)

Turn your n8n into an MCP server for Google Calendar and Google Tasks. Any compatible MCP client can read, create, update, move, and delete events and tasks.

**Start with the [installation manual](docs/en/INSTALLATION-MANUAL.md)**, also available as a [PDF](docs/en/INSTALLATION-MANUAL.pdf).

```
MCP client  ->  n8n: Agenda Google - MCP  ->  n8n: Agenda Google - Core  ->  Google
```

![Node diagram of the Core workflow](docs/imagens/workflow-core.png)

## What it does

- Offers 14 calendar and task tools, protected by a token.
- Requires a preview and a confirmation before deleting.
- Notifies guests only with authorization.
- Avoids creating duplicates and overwriting recent changes.
- Logs write operations without storing titles or descriptions.

## How to use it

Import the two workflows into your n8n, create your credentials, make the few changes listed in the manual's summary, and add the address to your client. There is nothing to code.

The client must accept MCP over HTTP with a Bearer token in the header and be able to reach the n8n address. We use OpenClaw (version 2026.12.14), the only client tested so far. The project was built on n8n 2.50.12.

## What is in each folder

| Folder | Contents |
|---|---|
| `docs/` | Manual in Markdown and PDF, node diagrams, and skill, in Portuguese |
| `docs/en/` | Manual and skill for Claude and OpenAI, in English |
| `workflows/` | The two workflows to import into n8n |
| `exemplos/` | Configuration for OpenClaw, Claude Code, Codex, and NGINX |
| `testes/` | Logic test, without Google, and live service test |

The files contain no keys. The values you need to fill in appear in capital letters, such as `ID-CLIENTE` and `CHAVE-API`. The full list is in chapter 3 of the manual. Node names, tool names, and response messages are in Portuguese, and the manual explains them.

## Author and license

Created by Francisco Goulart. Up and running at Zoirós Conexões Inteligentes.

Released under the [MIT license](LICENSE). This project is not affiliated with Google or n8n.
