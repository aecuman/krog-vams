import express from 'express';
import http from 'http';
import path from 'path';
import cookieParser from 'cookie-parser';
import { Server as SocketIOServer } from 'socket.io';
import { createServer as createViteServer } from 'vite';

import { authRouter } from './server/routes/auth.js';
import { institutionsRouter } from './server/routes/institutions.js';
import { usersRouter } from './server/routes/users.js';
import { visitorsRouter } from './server/routes/visitors.js';
import { attendanceRouter } from './server/routes/attendance.js';
import { emergencyRouter } from './server/routes/emergency.js';
import { auditRouter } from './server/routes/audit.js';
import { setSocketIO } from './server/socket.js';
import { db } from './server/db.js';

async function startServer() {
  const app = express();
  const PORT = 3000;
  const httpServer = http.createServer(app);

  // Setup Socket.io for Real-time events
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
    },
  });

  setSocketIO(io);

  io.on('connection', (socket) => {
    // Join tenant room and user room
    socket.on('join_tenant', ({ institutionId, userId }) => {
      if (institutionId) {
        socket.join(`inst_${institutionId}`);
      }
      if (userId) {
        socket.join(`user_${userId}`);
      }
    });

    socket.on('disconnect', () => {
      // client disconnected
    });
  });

  // Middlewares
  app.use(express.json({ limit: '10mb' }));
  app.use(cookieParser());

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      service: 'KROG VAMS API Engine',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
    });
  });

  // REST API Routes
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/institutions', institutionsRouter);
  app.use('/api/v1/users', usersRouter);
  app.use('/api/v1/visitors', visitorsRouter);
  app.use('/api/v1/attendance', attendanceRouter);
  app.use('/api/v1/emergency', emergencyRouter);
  app.use('/api/v1/audit', auditRouter);

  // 404 JSON handler for unmatched API requests - MUST be before Vite middlewares
  app.all('/api/*', (req, res) => {
    res.status(404).json({
      error: `API route not found: ${req.method} ${req.originalUrl}`,
    });
  });

  // Vite middleware for development vs static build in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 KROG VAMS Server live on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
