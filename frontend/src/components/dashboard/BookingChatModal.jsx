import React, { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { useToast } from '../../context/ToastContext';
import { Modal } from '../common/UI';

export const BookingChatModal = ({ booking, open, onClose }) => {
  const { user } = useAuth();
  const socketCtx = useSocket();
  const toast = useToast();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!open || !booking?._id) return undefined;
    api
      .get(`/bookings/${booking._id}/messages`)
      .then(({ data }) => setMessages(data.messages || []))
      .catch(() => {});

    const socket = socketCtx?.socket;
    if (socket) {
      socket.emit('booking:join', booking._id);
      const handler = (msg) => {
        if (msg.bookingId === booking._id) {
          setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
        }
      };
      socket.on('message:new', handler);
      return () => {
        socket.emit('booking:leave', booking._id);
        socket.off('message:new', handler);
      };
    }
    return undefined;
  }, [open, booking?._id, socketCtx?.socket]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || !booking?._id) return;
    setSending(true);
    try {
      const { data } = await api.post(`/bookings/${booking._id}/messages`, { text: text.trim() });
      setMessages((prev) => (prev.some((m) => m._id === data.message._id) ? prev : [...prev, data.message]));
      setText('');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={`Messages • ${booking?.workTitle || ''}`}>
      <div className="flex flex-col h-[55vh] max-h-[420px]">
        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
          {messages.length === 0 ? (
            <p className="text-sm yr-text-muted text-center py-10">No messages yet. Coordinate timing, tools, or site directions here.</p>
          ) : (
            messages.map((m) => {
              const mine = String(m.senderId?._id || m.senderId) === String(user?._id);
              return (
                <div key={m._id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className="max-w-[80%] px-3.5 py-2 rounded-2xl text-sm"
                    style={
                      mine
                        ? { backgroundColor: 'var(--btn-primary-bg)', color: 'var(--btn-primary-text)' }
                        : { backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)' }
                    }
                  >
                    <p>{m.text}</p>
                    <p className="text-[10px] opacity-65 mt-1">
                      {new Date(m.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>
        <form onSubmit={handleSend} className="pt-3 mt-3 border-t yr-border flex gap-2">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write a message..."
            className="yr-input flex-1"
          />
          <button type="submit" disabled={sending || !text.trim()} className="yr-btn-primary px-4 rounded-xl inline-flex items-center justify-center disabled:opacity-50 cursor-pointer">
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </Modal>
  );
};
