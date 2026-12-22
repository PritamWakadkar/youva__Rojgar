import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();
  const [socket, setSocket] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      setSocket(null);
      return undefined;
    }

    const token = localStorage.getItem('yr-token');
    const url = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
    const s = io(url, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
    });

    s.on('notification:new', (notif) => {
      setUnreadCount((c) => c + 1);
      if (notif?.title) {
        toast.info(`${notif.title}: ${notif.message || ''}`);
      }
    });

    s.on('admin:alert', (alert) => {
      if (user.role === 'ADMIN' && alert?.title) {
        toast.info(alert.title);
      }
    });

    setSocket(s);

    return () => {
      s.disconnect();
    };
  }, [isAuthenticated, user?._id]);

  return (
    <SocketContext.Provider value={{ socket, unreadCount, setUnreadCount }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
