// Reporter auxiliar (V04-REMEDIATION, REM-001): aponta arquivos de teste que não terminam.
// O runner do Node segura a saída dos testes internos até os arquivos anteriores terminarem, mas
// os eventos de início e fim de cada arquivo chegam em tempo real. Não interrompe nada e não muda
// tempo limite: só registra, em stderr, quais arquivos continuam em execução depois de 60 s.
const started = new Map()
const slow = 60_000
let reported = 0

const name = key => key.replace(/\\/g, '/').replace(/^.*?\/(?=tests\/|test\.mjs)/, '')
const watchdog = setInterval(() => {
  const now = Date.now()
  const stuck = [...started].filter(([, since]) => now - since >= slow)
  if (!stuck.length || now - reported < 30_000) return
  reported = now
  process.stderr.write('[progresso] em execução há mais de 60 s: ' +
    stuck.map(([file, since]) => name(file) + ' (' + Math.round((now - since) / 1000) + ' s)').join(', ') + '\n')
}, 5_000)
watchdog.unref()

export default async function * progress(source) {
  for await (const event of source) {
    const {file, nesting, name: title} = event.data ?? {}
    if (!file || nesting !== 0) continue
    // Nível 0 inclui o próprio arquivo (nome igual ao caminho) e seus testes de primeiro nível.
    const slash = value => String(value).replace(/\\/g, '/')
    const key = slash(file).endsWith(slash(title)) ? file : file + ' › ' + title
    if (event.type === 'test:dequeue' && !started.has(key)) started.set(key, Date.now())
    if (event.type === 'test:complete') started.delete(key)
  }
  clearInterval(watchdog)
  yield ''
}
