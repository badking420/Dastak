import serverless from 'serverless-http';
import { createApiApp } from '../../server';

// The rewrite preserves the original /api/... path after the function prefix.
const app = createApiApp();
export const handler = serverless(app, {
  basePath: '/.netlify/functions/api',
});
