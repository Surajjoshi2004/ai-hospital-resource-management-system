import { Server } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { redisPub, redisSub } from '../config/redis.js';

let io;

export function initSocket(server) {
  io = new Server(server, {
    cors: { origin: process.env.CORS_ORIGIN || '*', credentials: true }
  });
  io.adapter(createAdapter(redisPub, redisSub));
  io.on('connection', (socket) => {
    socket.emit('connected', { ok: true });
  });
  return io;
}

export function emitEvent(event, payload) {
  if (io) io.emit(event, payload);
}
