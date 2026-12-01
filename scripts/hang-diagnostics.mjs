// Diagnóstico de processo que não termina (V04-REMEDIATION, REM-001). Carregado com --import só no CI.
// Um timer que não segura o processo ("unref") imprime, em stderr, os recursos ainda ativos se o arquivo de
// teste continuar vivo depois de 90 s. Não encerra nada, não muda tempo limite e não altera o resultado.
const started = Date.now()
const describe = handle => {
  const name = handle?.constructor?.name || typeof handle
  if (name === 'ChildProcess') return name + ' pid=' + handle.pid + ' exit=' + handle.exitCode + ' args=' + JSON.stringify(handle.spawnargs)
  if (name === 'Socket' || name === 'TLSSocket') return name + ' ' + (handle.localAddress || '') + ':' + (handle.localPort || '') + ' → ' + (handle.remoteAddress || '') + ':' + (handle.remotePort || '') + ' destroyed=' + handle.destroyed + ' pipe=' + !!handle._handle?.fd
  if (name === 'Server') return name + ' listening=' + handle.listening + ' address=' + JSON.stringify(handle.address?.())
  if (name === 'Timeout') return name + ' ' + handle._idleTimeout + 'ms ' + String(handle._onTimeout).slice(0, 160).replace(/\s+/g, ' ')
  return name
}
setTimeout(() => {
  const file = process.argv.find(arg => /\.test\.mjs$|test\.mjs$/.test(arg)) || process.argv[1]
  const handles = (process._getActiveHandles?.() || []).map(describe)
  process.stderr.write('[processo-vivo] ' + file + ' ainda ativo após ' + Math.round((Date.now() - started) / 1000) + ' s\n' +
    '  recursos: ' + JSON.stringify(process.getActiveResourcesInfo()) + '\n' + handles.map(h => '  handle: ' + h).join('\n') + '\n')
}, Number(process.env.ATLAS_HANG_DIAGNOSTIC_MS) || 90_000).unref()
