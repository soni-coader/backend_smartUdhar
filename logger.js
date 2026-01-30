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
  const options = {
    transports: [
      new LokiTransport({
        host: "http://127.0.0.1:3100"
      })
    ] 
  };
  logger = createLogger(options);
}

module.exports = logger;