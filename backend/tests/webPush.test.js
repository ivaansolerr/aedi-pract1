const test = require('node:test');
const assert = require('node:assert/strict');
const https = require('node:https');
const { createECDH, randomBytes } = require('node:crypto');
const request = require('supertest');
const webPush = require('web-push');

const vapid = webPush.generateVAPIDKeys();
process.env.VAPID_SUBJECT = 'mailto:push@example.test';
process.env.VAPID_PUBLIC_KEY = vapid.publicKey;
process.env.VAPID_PRIVATE_KEY = vapid.privateKey;

const app = require('../src/app');
const { cleanDb } = require('../src/config/db');
const { deliverNotifications } = require('../src/services/webPushService');

const client = request(app);
const password = 'PruebasPush25!';
const subscriptionPath = '/api/push/subscription';

test.beforeEach(cleanDb);

async function account(name) {
  const email = `${name}@example.test`;
  await client.post('/api/auth/register').send({ name, email, password }).expect(201);
  const login = await client.post('/api/auth/login').send({ email, password }).expect(200);
  return { token: login.body.token, id: login.body.user.id };
}

function device(name) {
  const ecdh = createECDH('prime256v1');
  return {
    endpoint: `https://fcm.googleapis.com/fcm/send/${name}`,
    keys: { p256dh: ecdh.generateKeys().toString('base64url'), auth: randomBytes(16).toString('base64url') }
  };
}

function status(user, subscription) {
  return client.post(`${subscriptionPath}/status`).auth(user.token, { type: 'bearer' }).send({ endpoint: subscription.endpoint });
}

function register(user, subscription) {
  return client.put(subscriptionPath).auth(user.token, { type: 'bearer' }).send(subscription);
}

test('el registro push es autenticado, idempotente y limitado al dispositivo y su cuenta', async () => {
  const owner = await account('dueña');
  const visitor = await account('otra');
  const first = device('uno');
  const second = device('dos');
  await client.put(subscriptionPath).send(first).expect(401);
  const config = await client.get('/api/push/config').auth(owner.token, { type: 'bearer' }).expect(200);
  assert.deepEqual(config.body, { publicKey: vapid.publicKey });
  await register(owner, { ...first, endpoint: 'https://localhost/push' }).expect(400);
  await register(owner, first).expect(204);
  await register(owner, first).expect(204);
  await register(owner, second).expect(204);
  await client.delete(subscriptionPath).auth(visitor.token, { type: 'bearer' }).send({ endpoint: first.endpoint }).expect(204);
  await status(owner, first).expect(200, { active: true });
  await register(visitor, first).expect(204);
  await status(owner, first).expect(200, { active: false });
  await status(visitor, first).expect(200, { active: true });
  await client.delete(subscriptionPath).auth(visitor.token, { type: 'bearer' }).send({ endpoint: first.endpoint }).expect(204);
  await status(visitor, first).expect(200, { active: false });
  await status(owner, second).expect(200, { active: true });
});

test('solo envía a seguidores ajenos, limpia los endpoints expirados y conserva el comentario ante errores', { timeout: 10000 }, async (t) => {
  const author = await account('autora');
  const follower = await account('seguidora');
  const outsider = await account('visitante');
  const { body: { work } } = await client.post('/api/works').auth(author.token, { type: 'bearer' }).send({
    title: 'Dune', type: 'book', genre: 'Ficción', release_year: 1965, duration: '300 páginas', synopsis: 'Sinopsis.'
  }).expect(201);
  const { body: { debate } } = await client.post(`/api/works/${work.id}/debates`)
    .auth(author.token, { type: 'bearer' }).send({ title: 'Adaptaciones', description: 'Sobre los libros.' }).expect(201);
  const follow = `/api/debates/${debate.id}/subscription`;
  await client.get(follow).expect(401);
  await client.get(follow).auth(follower.token, { type: 'bearer' }).expect(200, { subscribed: false });
  for (const user of [author, follower, follower]) {
    await client.put(follow).auth(user.token, { type: 'bearer' }).expect(200, { subscribed: true });
  }
  const expired = device('expired');
  const retry = device('retry');
  for (const [user, push] of [[author, device('author')], [outsider, device('outsider')], [follower, expired], [follower, retry]]) {
    await register(user, push).expect(204);
  }
  const sent = [];
  await deliverNotifications(debate.id, author.id, async ({ endpoint }, body) => {
    assert.deepEqual(JSON.parse(body), { debateId: debate.id });
    sent.push(endpoint);
    throw Object.assign(new Error('Respuesta simulada del proveedor'), { statusCode: endpoint === expired.endpoint ? 410 : 503 });
  });
  assert.deepEqual(sent.sort(), [expired.endpoint, retry.endpoint].sort());
  await status(follower, expired).expect(200, { active: false });
  await status(follower, retry).expect(200, { active: true });
  let confirmAttempt;
  const attempted = new Promise((resolve) => { confirmAttempt = resolve; });
  t.mock.method(https, 'request', () => {
    confirmAttempt();
    throw new Error('Transporte no disponible');
  });
  await client.post(`/api/debates/${debate.id}/comments`).auth(author.token, { type: 'bearer' }).send({ content: 'Otro comentario' }).expect(201);
  await attempted;
  const detail = await client.get(`/api/debates/${debate.id}`).expect(200);
  assert.equal(detail.body.debate.comments[0].content, 'Otro comentario');
  const notifications = await client.get('/api/notifications').auth(follower.token, { type: 'bearer' }).expect(200);
  assert.equal(notifications.body.notifications.length, 1);
  await client.delete(follow).auth(follower.token, { type: 'bearer' }).expect(200, { subscribed: false });
  await client.delete(follow).auth(follower.token, { type: 'bearer' }).expect(200, { subscribed: false });
});
