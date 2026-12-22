import express, { type Express, type Request, type Response } from 'express';
import router from './routes/index.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import { requestContext } from './middleware/request-context.js';
import { sendSuccess } from './lib/response.js';

const app: Express = express();

app.disable('x-powered-by');
app.use(requestContext);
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
