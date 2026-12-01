// S1 — Prepara a homologação com clientes reais: credencial artificial por cliente, protegida por DPAPI,
// e configuração MCP sem segredo (só caminhos). Uso: node client-setup.mjs <pasta isolada>
import {mkdirSync, rmSync, writeFileSync} from 'node:fs'
import {join, dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {randomBytes, createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'

const here = dirname(fileURLToPath(import.meta.url))
const work = process.argv[2]; rmSync(work, {recursive: true, force: true})
const coreDir = join(work, 'core'); mkdirSync(coreDir, {recursive: true})
const sha = s => createHash('sha256').update(s).digest('hex')
const future = new Date(Date.now() + 864e5).toISOString()
const creds = [], configs = {}
for (const client of ['claude-code', 'codex']) {
  const dir = join(work, 'adapter-' + client); mkdirSync(dir)
  const token = 'hag_' + randomBytes(32).toString('base64url'), entropy = randomBytes(16).toString('base64')
  writeFileSync(join(dir, 'entropy'), entropy)
  spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `Add-Type -AssemblyName System.Security; [IO.File]::WriteAllBytes($env:B,[Security.Cryptography.ProtectedData]::Protect([Text.Encoding]::UTF8.GetBytes($env:T),[Convert]::FromBase64String($env:E),'CurrentUser'))`], {env: {...process.env, B: join(dir, 'token.dpapi'), T: token, E: entropy}})
  creds.push({id: 'cred-' + client, agent: 'agente-demo-' + client, hash: sha(token), expires: future})
  configs[client] = {command: process.execPath, args: [join(here, 'adapter.mjs')], env: {HERMES_CORE_PORT_FILE: join(coreDir, 'port'), HERMES_ADAPTER_DIR: dir, HERMES_TOKEN_DPAPI: join(dir, 'token.dpapi'), HERMES_TOKEN_ENTROPY: join(dir, 'entropy')}}
}
writeFileSync(join(coreDir, 'credentials.json'), JSON.stringify(creds))
// Claude Code: arquivo passado por --mcp-config (não altera ~/.claude.json nem .mcp.json de projeto).
writeFileSync(join(work, 'claude-mcp.json'), JSON.stringify({mcpServers: {hermes_spike: {type: 'stdio', ...configs['claude-code']}}}, null, 1))
// Codex: sobreposições -c por invocação (não altera ~/.codex/config.toml).
const toml = v => JSON.stringify(v)
const c = configs.codex
const codexArgs = ['-c', 'mcp_servers.hermes_spike.command=' + toml(c.command), '-c', 'mcp_servers.hermes_spike.args=[' + c.args.map(toml).join(',') + ']',
  '-c', 'mcp_servers.hermes_spike.env={' + Object.entries(c.env).map(([k, v]) => k + '=' + toml(v)).join(',') + '}']
writeFileSync(join(work, 'codex-args.json'), JSON.stringify(codexArgs))
console.log(JSON.stringify({coreDir, claudeConfig: join(work, 'claude-mcp.json'), codexArgs: join(work, 'codex-args.json'), secretInConfig: false}))
