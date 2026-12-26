# Agenda Google MCP para n8n

[English version](README.en.md)

Transforme o seu n8n em um servidor MCP para o Google Calendar e o Google Tasks. Qualquer cliente MCP compatível pode consultar, criar, alterar, mover e excluir eventos e tarefas.

**Comece pelo [manual de instalação](docs/MANUAL-DE-INSTALACAO.md)**, também em [PDF](docs/MANUAL-DE-INSTALACAO.pdf).

```
Cliente MCP  ->  n8n: Agenda Google - MCP  ->  n8n: Agenda Google - Core  ->  Google
```

![Diagrama de nós do workflow Core](docs/imagens/workflow-core.png)

## O que ele faz

- Oferece 14 ferramentas de agenda e tarefas, protegidas por token.
- Exige prévia e confirmação antes de excluir.
- Só avisa convidados com autorização.
- Evita criar itens duplicados e sobrescrever mudanças recentes.
- Registra as gravações sem guardar títulos nem descrições.

## Como usar

Importe os dois workflows no seu n8n, crie as suas credenciais, faça os poucos ajustes do resumo do manual e cadastre o endereço no seu cliente. Você não programa nada.

O cliente precisa aceitar MCP por HTTP com token Bearer no cabeçalho e conseguir acessar o endereço do n8n. Nós usamos o OpenClaw (versão 2026.12.14), o único cliente testado até agora. O projeto foi feito no n8n 2.50.12.

## O que há em cada pasta

| Pasta | Conteúdo |
|---|---|
| `docs/` | Manual em Markdown e PDF, diagramas de nós e skill para Claude e OpenAI |
| `docs/en/` | Manual e skill em inglês |
| `workflows/` | Os dois workflows para importar no n8n |
| `exemplos/` | Configuração do OpenClaw, Claude Code, Codex e NGINX |
| `testes/` | Teste da lógica, sem Google, e teste do serviço no ar |

Os arquivos não trazem chaves. Os valores que você precisa preencher aparecem em maiúsculas, como `ID-CLIENTE` e `CHAVE-API`. A lista completa está no capítulo 3 do manual.

## Autoria e licença

Criado por Francisco Goulart. Funciona e está em atividade na Zoirós Conexões Inteligentes.

Distribuído sob a [licença MIT](LICENSE). Este projeto não é afiliado ao Google nem ao n8n.
