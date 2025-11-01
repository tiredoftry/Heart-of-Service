import express, { Express, Request, Response } from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import http from 'http';
import { Server } from 'socket.io';
import apiRouter from './api';
import { chatHandler } from './sockets/chatHandler';

dotenv.config();

const app: Express = express();
const port = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// API Routes
app.use('/api', apiRouter);

// Health check endpoint
app.get('/', (req: Request, res: Response) => {
  res.send('Community Hub Backend is running!');
});

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*", // In production, restrict this to your frontend URL
    methods: ["GET", "POST"]
  }
});

chatHandler(io);

server.listen(port, () => {
  console.log(`[server]: Server is running at http://localhost:${port}`);
});