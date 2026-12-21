// Fake settings so the API functions load. No test talks to a real service.
process.env.DATABASE_URL = 'postgres://test';
process.env.CLERK_SECRET_KEY = 'test';
process.env.ANTHROPIC_API_KEY = 'test';
process.env.FISHIAL_CLIENT_ID = 'test';
process.env.FISHIAL_CLIENT_SECRET = 'test';
