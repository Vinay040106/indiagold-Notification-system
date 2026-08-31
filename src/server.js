const express = require('express');
const { initDatabase } = require('./db');
const { processNotification } = require('./services/notificationService');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

const db = initDatabase();

app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Notification service is running' });
});

app.post('/api/notifications', async (req, res) => {
  try {
    const payload = req.body;
    const result = await processNotification(payload, db);
    res.status(200).json({
      message: 'Notification processing completed',
      data: result,
    });
  } catch (error) {
    res.status(error.status || 500).json({
      message: error.message || 'Internal server error',
    });
  }
});

app.get('/api/users/:id/preferences', async (req, res) => {
  try {
    const user = await db.getUserById(Number(req.params.id));
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const preferences = await db.getUserPreferences(Number(req.params.id));
    res.status(200).json({ userId: user.id, preferences });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/users/:id/history', async (req, res) => {
  try {
    const user = await db.getUserById(Number(req.params.id));
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const history = await db.getNotificationHistory(Number(req.params.id));
    res.status(200).json({ userId: user.id, history });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Notification service running on http://localhost:${PORT}`);
  });
}

module.exports = app;
