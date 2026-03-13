const { createLogger, transports, format } = require("winston");

let logger;

// Skip Loki transport in test environment
if (process.env.NODE_ENV === 'test') {
  // Silent logger for tests
  logger = createLogger({
    silent: true,
  });
} else {
  const LokiTransport = require("winston-loki");
  const lokiHost = process.env.LOKI_HOST || "http://127.0.0.1:3100";
  const options = {
    transports: [
      new LokiTransport({
        host: lokiHost
      })
    ]
  };
  logger = createLogger(options);
}

module.exports = logger;