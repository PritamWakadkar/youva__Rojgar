import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from './env.js';
import User from '../models/User.js';

let io = null;

export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: env.clientUrl.split(',').map((s) => s.trim()),
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.replace('Bearer ', '');
      if (!token) {
        return next(new Error('Authentication required'));
      }
      const decoded = jwt.verify(token, env.jwtSecret);
      const user = await User.findById(decoded.id).select('_id role name isBlocked');
      if (!user || user.isBlocked) {
        return next(new Error('Unauthorized'));
      }
      socket.user = user;
      return next();
    } catch {
      return next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user._id.toString();
    socket.join(`user:${userId}`);
    if (socket.user.role === 'ADMIN') {
      socket.join('role:ADMIN');
    }

    socket.on('booking:join', (bookingId) => {
      if (bookingId) socket.join(`booking:${bookingId}`);
    });

    socket.on('booking:leave', (bookingId) => {
      if (bookingId) socket.leave(`booking:${bookingId}`);
    });

    socket.on('disconnect', () => {});
  });

  return io;
};

export const getIO = () => io;

export const emitToUser = (userId, event, payload) => {
  if (io && userId) {
    io.to(`user:${userId.toString()}`).emit(event, payload);
  }
};

export const emitToAdmins = (event, payload) => {
  if (io) {
    io.to('role:ADMIN').emit(event, payload);
  }
};
