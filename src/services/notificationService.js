const channelProviders = require('./channelProviders');

const supportedChannels = ['email', 'sms', 'push', 'in_app'];

function normalizeChannels(channels = []) {
  return channels
    .map((channel) => String(channel).trim().toLowerCase())
    .map((channel) => (channel === 'inapp' ? 'in_app' : channel))
    .filter((channel) => supportedChannels.includes(channel));
}

async function processNotification(payload, db) {
  if (!payload || !payload.userId || !payload.title || !payload.body || !Array.isArray(payload.channels) || payload.channels.length === 0) {
    const error = new Error('userId, title, body, and channels are required.');
    error.status = 400;
    throw error;
  }

  const user = await db.getUserById(payload.userId);
  if (!user) {
    const error = new Error(`User with id ${payload.userId} was not found.`);
    error.status = 404;
    throw error;
  }

  const requestedChannels = normalizeChannels(payload.channels);
  if (requestedChannels.length === 0) {
    const error = new Error('No valid channels were supplied. Allowed: email, sms, push, in_app');
    error.status = 400;
    throw error;
  }

  const preferences = await db.getUserPreferences(payload.userId);

  const results = [];

  for (const channel of requestedChannels) {
    const enabledKey = `${channel}_enabled`;
    const isAllowed = Boolean(preferences[enabledKey]);

    if (!isAllowed) {
      await db.insertNotification({
        userId: payload.userId,
        channel,
        title: payload.title,
        body: payload.body,
        status: 'skipped',
      });

      results.push({ channel, status: 'skipped', reason: 'User preference disabled' });
      continue;
    }

    const provider = channelProviders[channel];
    if (!provider) {
      await db.insertNotification({
        userId: payload.userId,
        channel,
        title: payload.title,
        body: payload.body,
        status: 'failed',
      });

      results.push({ channel, status: 'failed', reason: 'Provider not found' });
      continue;
    }

    try {
      const delivered = await provider.send({ user, title: payload.title, body: payload.body });

      if (delivered) {
        await db.insertNotification({
          userId: payload.userId,
          channel,
          title: payload.title,
          body: payload.body,
          status: 'sent',
        });

        results.push({ channel, status: 'sent' });
      } else {
        await db.insertNotification({
          userId: payload.userId,
          channel,
          title: payload.title,
          body: payload.body,
          status: 'failed',
        });

        results.push({ channel, status: 'failed', reason: 'Provider returned false' });
      }
    } catch (error) {
      await db.insertNotification({
        userId: payload.userId,
        channel,
        title: payload.title,
        body: payload.body,
        status: 'failed',
      });

      results.push({ channel, status: 'failed', reason: error.message });
    }
  }

  return {
    userId: payload.userId,
    totalRequested: requestedChannels.length,
    sent: results.filter((result) => result.status === 'sent').length,
    skipped: results.filter((result) => result.status === 'skipped').length,
    failed: results.filter((result) => result.status === 'failed').length,
    results,
  };
}

module.exports = {
  processNotification,
  normalizeChannels,
  supportedChannels,
};
