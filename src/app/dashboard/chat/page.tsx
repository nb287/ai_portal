'use client';

import { useState, useRef, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import {
  Send,
  Loader2,
  Bot,
  User,
  TicketPlus,
  X,
  AlertCircle,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export default function ChatPage() {
  const { data: session } = useSession();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [showTicketForm, setShowTicketForm] = useState(false);
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketPriority, setTicketPriority] = useState('MEDIUM');
  const [ticketCreating, setTicketCreating] = useState(false);
  const [ticketCreated, setTicketCreated] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput('');

    const tempId = Date.now().toString();
    setMessages((prev) => [
      ...prev,
      { id: tempId, role: 'user', content: userMsg, createdAt: new Date().toISOString() },
    ]);

    setLoading(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMsg, sessionId }),
      });
      const data = await res.json();
      if (data.sessionId) setSessionId(data.sessionId);
      setMessages((prev) => [
        ...prev,
        {
          id: data.messageId || Date.now().toString(),
          role: 'assistant',
          content: data.response || 'Ошибка получения ответа',
          createdAt: new Date().toISOString(),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          role: 'assistant',
          content: 'Ошибка подключения. Попробуйте позже.',
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const createTicket = async () => {
    if (!sessionId || ticketCreating) return;
    setTicketCreating(true);
    try {
      const res = await fetch('/api/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          subject: ticketSubject || 'Обращение через AI-портал',
          priority: ticketPriority,
        }),
      });
      if (res.ok) {
        setTicketCreated(true);
        setShowTicketForm(false);
      }
    } catch {
      // ignore
    } finally {
      setTicketCreating(false);
    }
  };

  const startNew = () => {
    setMessages([]);
    setSessionId(null);
    setTicketCreated(false);
    setShowTicketForm(false);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-white">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-brand-100 flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-brand-600" />
          </div>
          <div>
            <h1 className="font-semibold text-gray-900">AI Поддержка</h1>
            <p className="text-xs text-gray-400">Опишите проблему — AI поможет решить</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {sessionId && !ticketCreated && (
            <button
              onClick={() => setShowTicketForm(true)}
              className="btn-secondary text-xs"
            >
              <TicketPlus className="w-4 h-4" />
              Создать заявку
            </button>
          )}
          {messages.length > 0 && (
            <button onClick={startNew} className="btn-secondary text-xs">
              Новый диалог
            </button>
          )}
        </div>
      </div>

      {/* Ticket created banner */}
      {ticketCreated && (
        <div className="mx-6 mt-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <div>
            <p className="text-sm font-medium text-emerald-800">Заявка создана!</p>
            <p className="text-xs text-emerald-600">Специалисты займутся вашей проблемой. Вы можете отслеживать статус в разделе «Мои заявки».</p>
          </div>
        </div>
      )}

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-20 h-20 rounded-3xl bg-brand-50 flex items-center justify-center mb-4">
              <Bot className="w-10 h-10 text-brand-400" />
            </div>
            <h2 className="text-lg font-semibold text-gray-700">Чем могу помочь?</h2>
            <p className="text-sm text-gray-400 max-w-sm mt-2">
              Опишите вашу проблему, и я постараюсь помочь. Если не получится — создам заявку в поддержку.
            </p>
            <div className="flex flex-wrap gap-2 mt-6 justify-center">
              {['Не работает почта', 'Проблема с принтером', 'Не могу подключиться к VPN', 'Нужен доступ к программе'].map((q) => (
                <button
                  key={q}
                  onClick={() => {
                    setInput(q);
                  }}
                  className="px-4 py-2 rounded-xl bg-white border border-gray-200 text-sm text-gray-600 hover:border-brand-300 hover:text-brand-600 transition-colors shadow-sm"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`chat-bubble flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
          >
            <div
              className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                msg.role === 'user' ? 'bg-brand-100' : 'bg-gray-100'
              }`}
            >
              {msg.role === 'user' ? (
                <User className="w-4 h-4 text-brand-600" />
              ) : (
                <Bot className="w-4 h-4 text-gray-500" />
              )}
            </div>
            <div
              className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-brand-600 text-white rounded-tr-md'
                  : 'bg-white border border-gray-200 text-gray-800 rounded-tl-md shadow-sm'
              }`}
            >
              <p className="whitespace-pre-wrap">{msg.content}</p>
            </div>
          </div>
        ))}

        {loading && (
          <div className="chat-bubble flex gap-3">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
              <Bot className="w-4 h-4 text-gray-500" />
            </div>
            <div className="bg-white border border-gray-200 rounded-2xl rounded-tl-md px-4 py-3 shadow-sm">
              <div className="flex gap-1.5">
                <div className="typing-dot w-2 h-2 rounded-full bg-gray-400" />
                <div className="typing-dot w-2 h-2 rounded-full bg-gray-400" />
                <div className="typing-dot w-2 h-2 rounded-full bg-gray-400" />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="px-6 py-4 border-t border-gray-200 bg-white">
        <div className="flex gap-3 items-end max-w-4xl mx-auto">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            placeholder="Опишите вашу проблему..."
            rows={1}
            className="input-field resize-none min-h-[44px] max-h-32"
            disabled={loading}
          />
          <button
            onClick={sendMessage}
            disabled={!input.trim() || loading}
            className="btn-primary flex-shrink-0 px-4 py-2.5"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Ticket form modal */}
      {showTicketForm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Создать заявку</h3>
              <button onClick={() => setShowTicketForm(false)} className="p-1 rounded-lg hover:bg-gray-100">
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Тема</label>
                <input
                  type="text"
                  value={ticketSubject}
                  onChange={(e) => setTicketSubject(e.target.value)}
                  className="input-field"
                  placeholder="Краткое описание проблемы"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Приоритет</label>
                <select
                  value={ticketPriority}
                  onChange={(e) => setTicketPriority(e.target.value)}
                  className="input-field"
                >
                  <option value="LOW">Низкий</option>
                  <option value="MEDIUM">Средний</option>
                  <option value="HIGH">Высокий</option>
                  <option value="URGENT">Срочный</option>
                </select>
              </div>
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex gap-2">
                <AlertCircle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-amber-700">Диалог с AI будет прикреплён к заявке для контекста.</p>
              </div>
              <button
                onClick={createTicket}
                disabled={ticketCreating}
                className="btn-primary w-full"
              >
                {ticketCreating ? (
                  <span className="inline-flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" /> Создание...
                  </span>
                ) : (
                  'Создать заявку'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
