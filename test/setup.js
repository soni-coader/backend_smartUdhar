// Set test environment before anything else loads
process.env.NODE_ENV = 'test';
process.env.JWT_TOKEN_SECRET = process.env.JWT_TOKEN_SECRET || 'test-jwt-secret';
