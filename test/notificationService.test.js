const test = require('node:test');
const assert = require('node:assert/strict');
const { processNotification, normalizeChannels } = require('../src/services/notificationService');
const { initDatabase } = require('../src/db');

function buildDb() {
  return initDatabase(':memory:');
}

test('normalizeChannels converts aliases and filters invalid values', () => {
  assert.deepEqual(normalizeChannels(['EMAIL', 'sms', 'inapp', 'bad']), ['email', 'sms', 'in_app']);
});

test('processNotification sends allowed channels and skips disabled ones', async () => {
  const db = buildDb();

  const result = await processNotification({
    userId: 1,
    title: 'Welcome',
    body: 'Thanks for joining.',
    channels: ['email', 'sms', 'push'],
  }, db);

  assert.equal(result.sent, 2);
  assert.equal(result.skipped, 1);
  assert.equal(result.failed, 0);
  assert.ok(result.results.some((item) => item.channel === 'email' && item.status === 'sent'));
  assert.ok(result.results.some((item) => item.channel === 'sms' && item.status === 'skipped'));
});

test('processNotification fails when required fields are missing', async () => {
  const db = buildDb();

  await assert.rejects(
    () => processNotification({ userId: 1, channels: ['email'] }, db),
    (error) => error.status === 400
  );
});

test('processNotification records notification history', async () => {
  const db = buildDb();

  await processNotification({
    userId: 2,
    title: 'Order Update',
    body: 'Your order has been shipped.',
    channels: ['email', 'sms'],
  }, db);

  const history = await db.getNotificationHistory(2);
  assert.ok(history.some((item) => item.channel === 'email' && item.status === 'sent'));
  assert.ok(history.some((item) => item.channel === 'sms' && item.status === 'sent'));
});
