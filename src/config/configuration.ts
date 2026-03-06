export default () => ({
  port: parseInt(process.env.PORT || '3001', 10),
  mockScenario: process.env.MOCK_SCENARIO || 'idle',
  responseDelay: parseInt(process.env.RESPONSE_DELAY || '0', 10),
  logRequests: process.env.LOG_REQUESTS !== 'false',
  cors: {
    origin: process.env.CORS_ORIGIN || '*',
  },
});
