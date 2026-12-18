const express = require('express');
const auth = require('../middlewares/authMiddleware');
const subscriptions = require('../models/pushSubscriptionModel');
const { publicKey, validateEndpoint, validateSubscription } = require('../services/webPushService');

const router = express.Router();
router.use(auth);
router.get('/config', (_req, res) => res.json({ publicKey }));

router.put('/subscription', async (req, res, next) => {
  if (!publicKey) return res.status(503).json({ message: 'Web Push no está configurado.' });
  const subscription = validateSubscription(req.body);
  if (!subscription) return res.status(400).json({ message: 'La suscripción push no es válida.' });
  try {
    await subscriptions.register(req.user.id, subscription);
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
});

router.post('/subscription/status', async (req, res, next) => {
  const endpoint = validateEndpoint(req.body?.endpoint);
  if (!endpoint) return res.status(400).json({ message: 'El endpoint push no es válido.' });
  try {
    return res.json({ active: Boolean(publicKey) && await subscriptions.isRegistered(req.user.id, endpoint) });
  } catch (error) {
    return next(error);
  }
});

router.delete('/subscription', async (req, res, next) => {
  const endpoint = validateEndpoint(req.body?.endpoint);
  if (!endpoint) return res.status(400).json({ message: 'El endpoint push no es válido.' });
  try {
    await subscriptions.unregister(req.user.id, endpoint);
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
