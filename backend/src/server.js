import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import 'dotenv/config';

import authRoutes from './routes/auth.routes.js';
import tournamentRoutes from './routes/tournament.routes.js';
import gameRoutes from './routes/game.routes.js';
import resultRoutes from './routes/result.routes.js';
import feedRoutes from './routes/feed.routes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => res.json({ status: 'ok', servico: 'spack' }));

app.use('/api/auth', authRoutes);
app.use('/api', tournamentRoutes);
app.use('/api', gameRoutes);
app.use('/api', resultRoutes);
app.use('/api', feedRoutes);

// Frontend estático
app.use(express.static(path.join(__dirname, '..', 'public')));

const PORT = process.env.PORT || 3000;
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => console.log(`Spack rodando em http://localhost:${PORT}`));
}

export default app;
