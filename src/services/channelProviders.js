const channelProviders = {
  email: {
    name: 'email',
    send: async ({ user, title, body }) => {
      console.log(`[EMAIL] Sent to ${user.email} | ${title} | ${body}`);
      return true;
    },
  },
  sms: {
    name: 'sms',
    send: async ({ user, title, body }) => {
      console.log(`[SMS] Sent to ${user.phone} | ${title} | ${body}`);
      return true;
    },
  },
  push: {
    name: 'push',
    send: async ({ user, title, body }) => {
      console.log(`[PUSH] Sent to user ${user.id} | ${title} | ${body}`);
      return true;
    },
  },
  in_app: {
    name: 'in_app',
    send: async ({ user, title, body }) => {
      console.log(`[IN-APP] Sent to user ${user.id} | ${title} | ${body}`);
      return true;
    },
  },
};

module.exports = channelProviders;
