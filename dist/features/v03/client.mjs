export async function memoryRequest(route, {project, source, body, params, signal} = {}) {
  const query = new URLSearchParams({project, ...(source ? {source} : {}), ...params})
  const endpoint = route === 'session' ? '/api/session' : '/api/memory/' + route + '?' + query
  const response = await fetch(endpoint, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {'x-atlas-request': '1', ...(body === undefined ? {} : {'Content-Type': 'application/json'})},
    body: body === undefined ? undefined : JSON.stringify(body), signal
  })
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) {
    const message = data?.error?.message || 'Servidor local do Atlas indisponível.'
    throw Object.assign(Error(message), {status: response.status, code: data?.error?.code})
  }
  return data
}
