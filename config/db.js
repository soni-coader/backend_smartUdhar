const mongoose = require('mongoose');
const logger = require('../logger');
//const options = { useNewUrlParser: true, useUnifiedTopology: true, serverSelectionTimeoutMS: 30000 };

const MONGODB_URL = process.env.MONGODB_URL;
if (!MONGODB_URL || typeof MONGODB_URL !== 'string' || !MONGODB_URL.trim()) {
  const msg = 'MONGODB_URL is not set or empty. Set it in .env.local / .env.test / .env.production';
  console.error(msg);
  logger.error(msg);
  process.exit(1);
}

// Mongodb connection
mongoose.connect(MONGODB_URL);

// Mongodb connection success
mongoose.connection.on('connected', function() {
    console.log('Mongoose connection is open ');
    logger.info('Mongoose connection is open ');
});

// Mongodb connection error
mongoose.connection.on('error', function(err) {
    console.log('Mongoose connection has occured ' + err + ' error');
    logger.error('Mongoose connection has occured ' + err + ' error');
});

// Mongodb connection disconnected
mongoose.connection.on('disconnected', function() {
    console.log('Mongoose connection is disconnected');
    logger.info('Mongoose connection is disconnected');
});

process.on('SIGINT', function() {
    mongoose.connection.close(function() {
        console.log("Mongoose default connection is disconnected due to application termination");
        logger.info("Mongoose default connection is disconnected due to application termination");
        process.exit(0)
    });
});