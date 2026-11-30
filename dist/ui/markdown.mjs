// Markdown seguro: todo texto é escapado antes de virar HTML; só links http(s) e rotas internas.
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]))

function inline(text) {
  const codes = []
  return esc(text.replace(/`([^`]+)`/g, (_, c) => '\u0000' + (codes.push(c) - 1) + '\u0000'))
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (all, label, url) => /^(https?:\/\/|#\/)/.test(url)
      ? '<a href="' + url + '"' + (url[0] === '#' ? '' : ' target="_blank" rel="noopener noreferrer"') + '>' + label + '</a>' : label)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|\s)_([^_]+)_(?=\s|$)/g, '$1<em>$2</em>')
    .replace(/\u0000(\d+)\u0000/g, (_, i) => '<code>' + esc(codes[i]) + '</code>')
}

const cells = line => line.replace(/^\||\|$/g, '').split('|').map(c => c.trim())

export function renderMarkdown(source, prefix = 'sec') {
  const lines = String(source || '').replace(/\r/g, '').split('\n'), out = [], toc = []
  const special = /^(#{1,6} |```|>|\s*[-*] |\s*\d+\. |\|)/
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) { i++; continue }
    let m
    if (line.startsWith('```')) {
      const lang = line.slice(3).trim(), body = []
      for (i++; i < lines.length && !lines[i].startsWith('```'); i++) body.push(lines[i])
      i++
      out.push((lang === 'mermaid' ? '<p><small>Diagrama exibido como código-fonte.</small></p>' : '') + '<pre><code>' + esc(body.join('\n')) + '</code></pre>')
    } else if ((m = line.match(/^(#{1,6}) (.*)/))) {
      const level = m[1].length, id = prefix + '-' + toc.length
      if (level > 1) toc.push({id, level, text: m[2]})
      out.push('<h' + level + (level > 1 ? ' id="' + id + '"' : '') + '>' + inline(m[2]) + '</h' + level + '>')
      i++
    } else if (line.startsWith('|') && /^\|[\s:|-]+\|$/.test(lines[i + 1] || '')) {
      const head = cells(line), rows = []
      for (i += 2; (lines[i] || '').startsWith('|'); i++) rows.push(cells(lines[i]))
      out.push('<div class="tablewrap"><table><thead><tr>' + head.map(c => '<th>' + inline(c) + '</th>').join('') + '</tr></thead><tbody>' + rows.map(r => '<tr>' + r.map(c => '<td>' + inline(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>')
    } else if (line.startsWith('>')) {
      const body = []
      for (; (lines[i] || '').startsWith('>'); i++) body.push(lines[i].replace(/^>\s?/, ''))
      out.push('<blockquote>' + inline(body.join(' ')) + '</blockquote>')
    } else if (/^\s*([-*]|\d+\.) /.test(line)) {
      const ordered = /^\s*\d+\. /.test(line), marker = ordered ? /^\s*\d+\. / : /^\s*[-*] /, items = []
      for (; marker.test(lines[i] || ''); i++) items.push(lines[i].replace(marker, ''))
      const tag = ordered ? 'ol' : 'ul'
      out.push('<' + tag + '>' + items.map(x => '<li>' + inline(x) + '</li>').join('') + '</' + tag + '>')
    } else {
      const body = [line]
      for (i++; i < lines.length && lines[i].trim() && !special.test(lines[i]); i++) body.push(lines[i])
      out.push('<p>' + inline(body.join(' ')) + '</p>')
    }
  }
  return {html: out.join('\n'), toc}
}
