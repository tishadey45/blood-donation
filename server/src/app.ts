import express, { type Express, type Request, type Response } from 'express';
import { toNodeHandler } from 'better-auth/node';
import { auth } from './auth/auth.js';
import router from './routes/index.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import { requestContext } from './middleware/request-context.js';
import { sendError, sendSuccess } from './lib/response.js';

const app: Express = express();

app.disable('x-powered-by');
app.use(requestContext);

app.all('/api/auth/sign-up/email', (req: Request, res: Response) => {
  sendError(
    res,
    403,
    { code: 'FORBIDDEN', message: 'Public registration is disabled; use POST /api/v1/auth/register' },
    req.requestId ?? 'unknown',
  );
});
app.all('/api/auth/{*any}', toNodeHandler(auth));

app.use(express.json({ limit: '100kb' }));

app.get('/healthz', (_req: Request, res: Response) => {
  sendSuccess(res, { status: 'ok' });
});
app.use('/api/v1', router);

app.get('/', (req: Request, res: Response) => {
  res.send('Hello Blood Donation!');
});

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
