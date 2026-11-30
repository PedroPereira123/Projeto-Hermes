// Contrato do Notion. Nesta versão só a simulação funciona; o provedor real é previsto para a v0.3.
export const NOTION_OPERATIONS = ['listPages', 'getPage', 'getProperties', 'getBlocks', 'listChildPages', 'getReferences', 'getUpdateMetadata', 'syncDocument', 'linkPage']

export class NotionError extends Error {
  constructor(code, message) { super(message); this.name = 'NotionError'; this.code = code }
}

export class RealNotionProvider {}
for (const name of NOTION_OPERATIONS) RealNotionProvider.prototype[name] = async () => { throw new NotionError('not_implemented', 'Integração real com o Notion ainda não implementada.') }

export class MockNotionProvider {
  constructor(state, {canAccess = () => true, pageSize = 50} = {}) { Object.assign(this, {state, canAccess, pageSize}) }
  #docs() { return this.state.docs.filter(d => d.source === 'Notion' && this.canAccess(d)) }
  #doc(pageId) {
    const d = this.#docs().find(d => d.ref.notionPageId === pageId)
    // Sem acesso e inexistente respondem igual, para não revelar a existência da página.
    if (!d) throw new NotionError('not_found', 'Página indisponível.')
    return d
  }
  #summary(d) { return {id: d.ref.notionPageId, title: d.title, updated: d.updated, project: d.p, demo: true} }
  async listPages(project) { return this.#docs().filter(d => d.p === project).map(d => this.#summary(d)) }
  async getPage(id) { return this.#summary(this.#doc(id)) }
  async getProperties(id) { const d = this.#doc(id); return {category: d.category, status: d.status, version: d.version} }
  async getBlocks(id, cursor = 0) {
    const all = this.#doc(id).content.split('\n\n'), end = Number(cursor) + this.pageSize
    return {blocks: all.slice(Number(cursor), end), nextCursor: end < all.length ? end : null}
  }
  async listChildPages(id) { this.#doc(id); return [] }
  async getReferences(id) { const d = this.#doc(id); return this.#docs().filter(x => d.refs.includes(x.id)).map(x => this.#summary(x)) }
  async getUpdateMetadata(id) { const d = this.#doc(id); return {updated: d.updated, revisions: d.revisions} }
  async syncDocument(id) {
    const blocks = []
    for (let cursor = 0; cursor !== null;) { const page = await this.getBlocks(id, cursor); blocks.push(...page.blocks); cursor = page.nextCursor }
    return {...this.#doc(id), content: blocks.join('\n\n'), origin: 'demo'}
  }
  async linkPage(id, {project, node}) {
    const d = this.#doc(id), target = this.state.nodes.find(n => n.id === node)
    if (d.p !== project || target?.p !== project) throw new NotionError('cross_project', 'Vínculo entre projetos não é permitido.')
    return {p: project, node, notionRef: id, doc: d.id, demo: true}
  }
}
