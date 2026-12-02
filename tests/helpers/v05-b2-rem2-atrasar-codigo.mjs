// B2R-02 (teste): reproduz de forma determinística a janela entre a linha "Dados em" e a linha do código de configuração,
// atrasando só a escrita desta última no stdout do processo sintético do servidor.
const write = process.stdout.write.bind(process.stdout)
process.stdout.write = (chunk, ...rest) => {
  if (String(chunk).includes('Código de configuração')) { setTimeout(() => write(chunk, ...rest), 400); return true }
  return write(chunk, ...rest)
}
