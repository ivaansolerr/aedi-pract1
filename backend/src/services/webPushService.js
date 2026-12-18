const webPush = require('web-push');
const subscriptions = require('../models/pushSubscriptionModel');

const vapidDetails = {
  subject: process.env.VAPID_SUBJECT?.trim(),
  publicKey: process.env.VAPID_PUBLIC_KEY?.trim(),
  privateKey: process.env.VAPID_PRIVATE_KEY?.trim()
};

function validateVapid() {
  if (!Object.values(vapidDetails).every(Boolean)) return false;
  try {
    webPush.setVapidDetails(vapidDetails.subject, vapidDetails.publicKey, vapidDetails.privateKey);
    return true;
  } catch {
    return false;
  }
}

const configured = validateVapid();
const providers = [
  'fcm.googleapis.com',
  'updates.push.services.mozilla.com',
  '.push.services.mozilla.com',
  '.push.apple.com',
  '.notify.windows.com'
];

function validateEndpoint(value) {
  if (typeof value !== 'string' || value.length > 4096 || !URL.canParse(value)) return null;
  const url = new URL(value);
  const supported = providers.some((host) => host.startsWith('.') ? url.hostname.endsWith(host) : url.hostname === host);
  if (!supported || url.protocol !== 'https:' || url.username || url.password || url.port || url.hash) return null;
  return url.href;
}

function validKey(value, size) {
  return typeof value === 'string' && /^[A-Za-z0-9_-]+={0,2}$/.test(value) &&
    value.length <= Math.ceil(size / 3) * 4 && Buffer.from(value, 'base64url').length === size;
}

function validateSubscription(input) {
  const endpoint = validateEndpoint(input?.endpoint);
  if (!endpoint || !validKey(input?.keys?.p256dh, 65) || !validKey(input?.keys?.auth, 16)) return null;
  if (Buffer.from(input.keys.p256dh, 'base64url')[0] !== 4) return null;
  return { endpoint, keys: { p256dh: input.keys.p256dh, auth: input.keys.auth } };
}

async function deliverNotifications(debateId, authorId, send = webPush.sendNotification) {
  const targets = await subscriptions.findForDebate(debateId, authorId);
  const payload = JSON.stringify({ debateId });
  // Bound parallel outbound connections even when a debate has many subscribers.
  for (let index = 0; index < targets.length; index += 10) {
    await Promise.allSettled(targets.slice(index, index + 10).map(async (target) => {
      if (!validateEndpoint(target.endpoint)) return;
      try {
        await send({ endpoint: target.endpoint, keys: { p256dh: target.p256dh, auth: target.auth } },
          payload, { vapidDetails, timeout: 5000, TTL: 300 });
      } catch (error) {
        if ([404, 410].includes(error?.statusCode)) await subscriptions.removeExpired(target.id);
      }
    }));
  }
}

function notify(debateId, authorId) {
  if (configured) void deliverNotifications(debateId, authorId).catch(() => {
    console.warn('No se pudo consultar la lista de destinatarios Web Push.');
  });
}

module.exports = {
  publicKey: configured ? vapidDetails.publicKey : null,
  validateEndpoint,
  validateSubscription,
  deliverNotifications,
  notify
};
