const { randomUUID } = require('node:crypto');
const { query } = require('../config/db');

const register = async (userId, { endpoint, keys }) => {
  await query(`
    INSERT INTO push_subscriptions (id, user_id, endpoint, p256dh, auth)
    VALUES ($1, $2, $3, $4, $5)
    ON CONFLICT (endpoint) DO UPDATE SET
      id = EXCLUDED.id, user_id = EXCLUDED.user_id, p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth
  `, [randomUUID(), userId, endpoint, keys.p256dh, keys.auth]);
};

const isRegistered = async (userId, endpoint) => {
  const result = await query('SELECT id FROM push_subscriptions WHERE user_id = $1 AND endpoint = $2', [userId, endpoint]);
  return result.rows.length > 0;
};

const unregister = (userId, endpoint) =>
  query('DELETE FROM push_subscriptions WHERE user_id = $1 AND endpoint = $2', [userId, endpoint]);

const removeExpired = (id) => query('DELETE FROM push_subscriptions WHERE id = $1', [id]);

const findForDebate = async (debateId, authorId) => {
  const result = await query(`
    SELECT p.id, p.endpoint, p.p256dh, p.auth
    FROM push_subscriptions p
    JOIN debate_subscriptions s ON s.user_id = p.user_id
    WHERE s.debate_id = $1 AND p.user_id <> $2
  `, [debateId, authorId]);
  return result.rows;
};

module.exports = { register, isRegistered, unregister, removeExpired, findForDebate };
