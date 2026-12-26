# Install and troubleshoot Agenda Google MCP

A short guide for helping someone through the installation. The full walkthrough is in `docs/en/INSTALLATION-MANUAL.md`, in the project repository.

## Limits for whoever is guiding

- The Google sign-in, the client secret, and the token belong to the person. Do not ask for these values in the conversation, and do not type them on the person's behalf.
- Never leave the MCP trigger with `Authentication = None`, not even for testing.
- Do not change existing workflows, credentials, or routes without authorization.
- Take one step at a time and check the result before the next.

## Parts

```
Any compatible MCP client -> n8n "Agenda Google - MCP" -> n8n "Agenda Google - Core" -> Google
```

The MCP workflow checks the token and offers the tools. Core validates the requests, applies the safety checks, and talks to Google.

## Steps

1. **Google Cloud:** create an OAuth client of type web application. If only the person's own account will use it, prefer personal mode (<https://console.cloud.google.com/auth/overview/personal>). Enable the Google Calendar API and the Google Tasks API.
2. **Redirect URI:** copy it from the n8n credential. It ends in `/rest/oauth2-credential/callback`.
3. **n8n, Google credential:** type **Google OAuth2 API**, with these scopes on one line:

```
https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar.calendarlist.readonly https://www.googleapis.com/auth/calendar.events.freebusy https://www.googleapis.com/auth/tasks
```

4. **n8n, token:** a **Bearer Auth** credential with a random value of 32 bytes or more.
5. **n8n, audit:** a data table named `agenda_google_auditoria`, with the text columns `horario`, `operacao`, `item_id`, and `resultado`.
6. **Core:** import `workflows/agenda-google-core.json`, then select the Google credential in the two HTTP nodes and the table in the audit node.
7. **MCP:** replace `ID-WORKFLOW-CORE` with the Core ID in the file `workflows/agenda-google-mcp.json`, import it, and select the Bearer credential in the trigger.
8. **Settings:** importing through the screen does not carry them over. In both workflows, turn off execution saving. In Core, allow calls only from the MCP workflow.
9. **Publishing:** publish Core, then MCP.
10. **Client:** any client works if it accepts MCP over HTTP with a Bearer token and can reach n8n. Add the URL `https://DOMINIO-N8N/mcp/agenda-google` with the header `Authorization: Bearer CHAVE-API`.
11. **Test:** run `testes/testar-mcp.mjs`. Then run a full cycle with `[TESTE]` items, on a future date and without guests.

## Troubleshooting

| Sign | Likely cause | What to do |
|---|---|---|
| `redirect_uri_mismatch` | The URI in Google differs from the one shown in n8n | Copy it again, with no extra space or slash |
| `client_user_mismatch` | Personal mode, signed in with another account | Sign in with the account that created the project |
| `org_internal` | Internal app, with an account outside the organization | Use an account from the organization or another audience type |
| `access_denied` | External app in testing, with an unlisted account | Add the account as a test user |
| Access drops after 7 days | External app in testing mode | See the Google step in the manual |
| 401 or 403 on every call | Different token, or route blocked by IP address | Check the token and the IP rule |
| 404 | MCP workflow not published, or test URL | Publish it and use the production URL |
| `CREDENCIAL_EXPIRADA` | Google revoked the access | Reconnect the credential in n8n |
| `SEM_PERMISSAO` on everything | API not enabled | Enable both APIs in the right project |
| The new tool does not appear | The client kept the old list | Reconnect the server or open a new session |
| The connection drops with n8n in queue mode | Several webhook replicas | Send `/mcp*` to a single replica |
