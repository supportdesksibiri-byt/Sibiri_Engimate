// Deterministic env for tests - never touches real services.
Object.assign(process.env, {
  NODE_ENV: "test",
  LOG_LEVEL: "silent",
  PUBLIC_WEB_URL: "http://localhost:5173",
  MONGODB_URI: "mongodb://localhost:27017/engimeet-test",
  REDIS_URL: "redis://localhost:6379",
  JWT_ACCESS_SECRET: "test-access-secret-test-access-secret-test-access-secret-1234",
  JWT_REFRESH_SECRET: "test-refresh-secret-test-refresh-secret-test-refresh-secret-123",
  S3_ENDPOINT: "http://localhost:9000",
  S3_ACCESS_KEY: "x",
  S3_SECRET_KEY: "y",
  AI_SERVICE_URL: "http://localhost:8000",
  AI_SERVICE_TOKEN: "test-token-test-token",
});
