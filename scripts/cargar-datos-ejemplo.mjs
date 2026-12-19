import { parseArgs } from 'node:util';
import { debates, workPrefix, works } from './datos-ejemplo.mjs';

const defaultApi = 'http://127.0.0.1:4000/api';

function apiUrl(value, allowRemote) {
  const url = new URL(value);
  const local = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
  if (url.pathname !== '/api' && url.pathname !== '/api/') {
    throw new Error('La URL de la API debe terminar en /api.');
  }
  if (url.username || url.password || url.search || url.hash) {
    throw new Error('Usa una URL de API sin credenciales, parámetros ni fragmento.');
  }
  if (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) {
    throw new Error('Usa HTTPS para una API remota.');
  }
  if (!local && !allowRemote) {
    throw new Error('La API remota requiere --permitir-remoto y autorización previa.');
  }
  return url.origin + '/api';
}

function testAccount(key, name) {
  const prefix = 'EJEMPLO_' + key.toUpperCase();
  const email = process.env[prefix + '_EMAIL']?.trim().toLowerCase();
  const password = process.env[prefix + '_PASSWORD'];
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password || password.length < 8) {
    throw new Error(`Configura ${prefix}_EMAIL y ${prefix}_PASSWORD (mínimo 8 caracteres).`);
  }
  return { name, email, password };
}

function apiClient(base) {
  return async (path, { body, token, expected = [200] } = {}) => {
    const method = body === undefined ? 'GET' : 'POST';
    const headers = { Accept: 'application/json' };
    if (method === 'POST') headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = 'Bearer ' + token;
    const endpoint = method + ' ' + path.split('?')[0];
    let response;
    try {
      response = await fetch(base + path, {
        method,
        headers,
        body: JSON.stringify(body),
        redirect: 'error',
        signal: AbortSignal.timeout(15000),
      });
    } catch {
      throw new Error(`${endpoint}: sin respuesta. Si se aplicó alguna alta, la siguiente ejecución la reutilizará.`);
    }
    if (!expected.includes(response.status)) {
      throw new Error(`${endpoint}: HTTP ${response.status}.`);
    }
    if (response.status === 401 || response.status === 409) {
      await response.body?.cancel();
      return { status: response.status };
    }
    try {
      return { status: response.status, data: await response.json() };
    } catch {
      throw new Error(`${endpoint}: la respuesta no es JSON válido.`);
    }
  };
}

async function signIn(api, account, allowRegister, counts) {
  const body = { email: account.email, password: account.password };
  let result = await api('/auth/login', { body, expected: [200, 401] });
  let registered = false;
  if (result.status === 401 && allowRegister) {
    const register = await api('/auth/register', {
      body: { ...body, name: account.name },
      expected: [201, 409],
    });
    registered = register.status === 201;
    result = await api('/auth/login', { body, expected: [200, 401] });
  }
  if (result.status !== 200 || !result.data?.token || !result.data.user?.id) {
    throw new Error(`No se pudo iniciar sesión como ${account.name}. Revisa las variables de esa cuenta.`);
  }
  counts[registered ? 'created' : 'existing']++;
  return { id: result.data.user.id, token: result.data.token };
}

function matchingRecord(records, matches, label) {
  const found = records.filter(matches);
  if (found.length > 1) {
    throw new Error(`Hay varias coincidencias para "${label}". Revisa los duplicados antes de repetir la carga.`);
  }
  return found[0];
}

async function loadExamples(api, accounts, totals) {
  const query = new URLSearchParams({ title: workPrefix.trim() });
  const { data: catalogue } = await api('/works?' + query);
  const savedWorks = new Map();

  for (const work of works) {
    let saved = matchingRecord(catalogue.works, (current) =>
      current.title.toLowerCase() === work.title.toLowerCase() &&
      current.type === work.type && current.release_year === work.release_year, work.title);
    if (saved) {
      totals.obras.existing++;
    } else {
      const { data } = await api('/works', { body: work, token: accounts.alba.token, expected: [201] });
      saved = data.work;
      totals.obras.created++;
    }
    savedWorks.set(work.title, saved.id);
  }

  const debatesByWork = new Map();
  for (const example of debates) {
    const workId = savedWorks.get(workPrefix + example.work);
    const author = accounts[example.author];
    const title = workPrefix + example.title;
    if (!debatesByWork.has(workId)) {
      const { data } = await api('/works/' + workId);
      debatesByWork.set(workId, data.work.debates);
    }
    const existing = matchingRecord(debatesByWork.get(workId), (current) =>
      current.title === title && current.user_id === author.id, title);
    let debateId;
    let comments;
    if (existing) {
      const { data } = await api('/debates/' + existing.id);
      debateId = existing.id;
      comments = data.debate.comments;
      totals.debates.existing++;
    } else {
      const { data } = await api(`/works/${workId}/debates`, {
        body: { title, description: example.description },
        token: author.token,
        expected: [201],
      });
      debateId = data.debate.id;
      comments = [];
      totals.debates.created++;
    }

    const otherAuthor = example.author === 'alba' ? accounts.bruno : accounts.alba;
    for (const [index, content] of example.comments.entries()) {
      const commenter = index === 0 ? otherAuthor : author;
      if (comments.some((comment) => comment.user_id === commenter.id && comment.content === content)) {
        totals.comentarios.existing++;
      } else {
        await api(`/debates/${debateId}/comments`, {
          body: { content },
          token: commenter.token,
          expected: [201],
        });
        totals.comentarios.created++;
      }
    }
  }
}

async function main() {
  const { values } = parseArgs({
    options: {
      api: { type: 'string', default: defaultApi },
      'crear-usuarios': { type: 'boolean' },
      'permitir-remoto': { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  if (values.help) {
    console.log(`Uso: node scripts/cargar-datos-ejemplo.mjs [--api URL] [--crear-usuarios] [--permitir-remoto]
API por defecto: ${defaultApi}
Credenciales: EJEMPLO_ALBA_EMAIL, EJEMPLO_ALBA_PASSWORD, EJEMPLO_BRUNO_EMAIL y EJEMPLO_BRUNO_PASSWORD.`);
    return;
  }

  const base = apiUrl(values.api, values['permitir-remoto']);
  const alba = testAccount('alba', 'Alba (ejemplo)');
  const bruno = testAccount('bruno', 'Bruno (ejemplo)');
  if (alba.email === bruno.email) throw new Error('Utiliza dos cuentas de prueba distintas.');

  const api = apiClient(base);
  const totals = Object.fromEntries(
    ['usuarios', 'obras', 'debates', 'comentarios'].map((name) => [name, { created: 0, existing: 0 }])
  );
  console.log('API: ' + base);
  const accounts = {
    alba: await signIn(api, alba, values['crear-usuarios'], totals.usuarios),
    bruno: await signIn(api, bruno, values['crear-usuarios'], totals.usuarios),
  };
  await loadExamples(api, accounts, totals);
  for (const [name, count] of Object.entries(totals)) {
    console.log(`${name}: ${count.created} altas, ${count.existing} existentes.`);
  }
}

main().catch((error) => {
  console.error('Carga interrumpida: ' + error.message);
  process.exitCode = 1;
});
