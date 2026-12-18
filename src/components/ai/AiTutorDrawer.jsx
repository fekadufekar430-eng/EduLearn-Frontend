import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  X,
  Send,
  Sparkles,
  Trash2,
  Copy,
  Check,
  Pencil,
  RotateCcw,
  Maximize2,
  Minimize2,
  Loader2,
  Lock,
  ShieldAlert,
  AlertCircle,
  Bot,
  History,
  SquarePen,
  MessageSquare,
} from 'lucide-react';
import api, { extractApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Button, Badge } from '../common/UI';

const MODE_CONFIG = {
  lesson: {
    title: 'Lesson AI Tutor',
    subtitle: 'Explains this lesson & debugs your sandbox code',
    badge: 'Lesson Context',
    prompts: [
      'Explain this lesson in simple terms',
      'Debug my current sandbox code',
      'Give me a short practice example',
    ],
  },
  playground: {
    title: 'Code Assistant',
    subtitle: 'Debugs & improves your HTML, CSS, and JavaScript',
    badge: 'Live Code',
    prompts: [
      'Find any bugs in my code',
      'Explain how my current code works',
      'Suggest a cleaner way to write this',
    ],
  },
  exercise: {
    title: 'Exercise Coach',
    subtitle: 'Guides you step-by-step without spoiling the answer',
    badge: 'Hint-Only',
    prompts: [
      'Give me a small hint to get started',
      'Why is my current code not working?',
      'Explain the concept I need here',
    ],
  },
  platform: {
    title: 'EduLearn Guide',
    subtitle: 'Course recommendations, certificates & coding Q&A',
    badge: 'Platform Guide',
    prompts: [
      'Which course should I start with?',
      'How do I earn a verified certificate?',
      'Explain async/await in JavaScript',
    ],
  },
};

const MODE_SHORT_LABELS = {
  lesson: 'Lesson',
  playground: 'Sandbox',
  exercise: 'Exercise',
  platform: 'Guide',
};

function formatShortTime(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '';

  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;

  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;

  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;

  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

async function copyTextToClipboard(text) {
  const value = String(text || '');
  if (!value) return false;

  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // Fallback below if clipboard API is restricted
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = value;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

function renderInlineFormatting(text) {
  const tokens = String(text || '').split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*\n]+\*)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('`') && token.endsWith('`') && token.length >= 2) {
      return (
        <code
          key={idx}
          className="rounded-md border border-slate-200/80 bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-900"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    if (token.startsWith('**') && token.endsWith('**') && token.length >= 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('*') && token.endsWith('*') && token.length >= 3) {
      return (
        <em key={idx} className="italic text-slate-800">
          {token.slice(1, -1)}
        </em>
      );
    }
    return <span key={idx}>{token}</span>;
  });
}

function CodeBlock({ language, code }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(code);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="my-2.5 overflow-hidden rounded-xl border border-slate-800 bg-navy-950 text-slate-100 shadow-xs">
      <div className="flex items-center justify-between border-b border-white/10 bg-navy-900/90 px-3 py-1.5 text-[10px] text-slate-400">
        <span className="font-mono font-medium uppercase tracking-wider">
          {language || 'code'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-medium text-slate-300 transition hover:bg-white/10 hover:text-white cursor-pointer"
        >
          {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="overflow-x-auto p-3.5 font-mono text-[12px] leading-relaxed text-slate-200 selection:bg-blue-500/40 selection:text-white">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function MessageContent({ content }) {
  const segments = String(content || '').split(/```(\w*)\n?([\s\S]*?)```/g);
  const blocks = [];

  for (let i = 0; i < segments.length; i += 3) {
    const prose = segments[i];
    if (prose && prose.trim()) {
      const lines = prose.split('\n');
      blocks.push(
        <div key={`p-${i}`} className="space-y-1.5">
          {lines.map((line, lIdx) => {
            const trimmed = line.trim();
            if (!trimmed) return null;

            if (trimmed.startsWith('### ')) {
              return (
                <h4 key={lIdx} className="pt-1 text-[13px] font-semibold text-slate-900">
                  {renderInlineFormatting(trimmed.slice(4))}
                </h4>
              );
            }
            if (trimmed.startsWith('## ')) {
              return (
                <h3 key={lIdx} className="pt-1.5 text-sm font-semibold text-slate-900">
                  {renderInlineFormatting(trimmed.slice(3))}
                </h3>
              );
            }
            if (trimmed.startsWith('# ')) {
              return (
                <h3 key={lIdx} className="pt-1.5 text-sm font-bold text-slate-900">
                  {renderInlineFormatting(trimmed.slice(2))}
                </h3>
              );
            }

            if (
              trimmed.startsWith('- ') ||
              trimmed.startsWith('* ') ||
              trimmed.startsWith('• ')
            ) {
              return (
                <div key={lIdx} className="flex items-start gap-2 pl-1">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600/70" />
                  <span className="flex-1">{renderInlineFormatting(trimmed.slice(2))}</span>
                </div>
              );
            }

            const numMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);
            if (numMatch) {
              return (
                <div key={lIdx} className="flex items-start gap-2 pl-1">
                  <span className="min-w-4 shrink-0 font-semibold text-slate-500 tabular-nums">
                    {numMatch[1]}.
                  </span>
                  <span className="flex-1">{renderInlineFormatting(numMatch[2])}</span>
                </div>
              );
            }

            return <p key={lIdx}>{renderInlineFormatting(line)}</p>;
          })}
        </div>
      );
    }

    if (i + 2 < segments.length) {
      const lang = segments[i + 1];
      const code = segments[i + 2]?.replace(/^\n+|\n+$/g, '') || '';
      if (code) {
        blocks.push(<CodeBlock key={`c-${i}`} language={lang} code={code} />);
      }
    }
  }

  return (
    <div className="space-y-2 text-[13px] leading-relaxed text-slate-700 selection:bg-blue-200 selection:text-slate-900">
      {blocks}
    </div>
  );
}

export default function AiTutorDrawer({
  open,
  onClose,
  mode = 'platform',
  context = {},
  title,
  subtitle,
}) {
  const { isAuthenticated } = useAuth();
  const config = MODE_CONFIG[mode] || MODE_CONFIG.platform;

  const [messages, setMessages] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [activeConversationTitle, setActiveConversationTitle] = useState('');

  // Lightweight History Dropdown state
  const [historyOpen, setHistoryOpen] = useState(false);
  const [conversations, setConversations] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [loadingConversationId, setLoadingConversationId] = useState(null);
  const [deletingConversationId, setDeletingConversationId] = useState(null);

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [availability, setAvailability] = useState({ checked: false, available: true, reason: '' });

  // Message Copy & Edit state
  const [copiedId, setCopiedId] = useState(null);
  const [editingMsgId, setEditingMsgId] = useState(null);
  const [editDraft, setEditDraft] = useState('');

  const listEndRef = useRef(null);
  const inputRef = useRef(null);
  const editInputRef = useRef(null);
  const historyMenuRef = useRef(null);

  const contextKey = `${mode}-${context?.lessonId || ''}-${context?.exerciseId || ''}`;

  // Start a clean chat when switching to a different lesson or exercise
  useEffect(() => {
    setMessages([]);
    setActiveConversationId(null);
    setActiveConversationTitle('');
    setError('');
    setEditingMsgId(null);
    setEditDraft('');
    setHistoryOpen(false);
  }, [contextKey]);

  const fetchConversations = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoadingHistory(true);
    try {
      const res = await api.get('/ai/conversations', { params: { limit: 15 } });
      const list = Array.isArray(res.data?.data) ? res.data.data : [];
      setConversations(list);
    } catch {
      // Gracefully ignore if history tables/routes are not yet active
    } finally {
      setLoadingHistory(false);
    }
  }, [isAuthenticated]);

  // Check backend AI status and preload recent history when opened
  useEffect(() => {
    if (!open || !isAuthenticated) return undefined;

    let active = true;

    api
      .get('/ai/status')
      .then((res) => {
        if (!active) return;
        const data = res.data?.data || {};
        if (data.available) {
          setAvailability({ checked: true, available: true, reason: '' });
        } else if (!data.enabled) {
          setAvailability({
            checked: true,
            available: false,
            reason: 'AI Tutor is currently disabled by the platform administrator.',
          });
        } else {
          setAvailability({
            checked: true,
            available: false,
            reason: 'AI Tutor is awaiting server configuration (AI_API_KEY in Server/.env).',
          });
        }
      })
      .catch(() => {
        if (active) setAvailability({ checked: true, available: true, reason: '' });
      });

    fetchConversations();

    return () => {
      active = false;
    };
  }, [open, isAuthenticated, fetchConversations]);

  // Close History dropdown on outside click
  useEffect(() => {
    if (!historyOpen) return undefined;

    const handleOutsideClick = (event) => {
      if (historyMenuRef.current && !historyMenuRef.current.contains(event.target)) {
        setHistoryOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [historyOpen]);

  // Escape key closes dropdown -> cancels inline edit -> closes drawer
  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (historyOpen) {
          setHistoryOpen(false);
        } else if (editingMsgId) {
          setEditingMsgId(null);
          setEditDraft('');
        } else {
          onClose?.();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    const focusTimer = setTimeout(() => inputRef.current?.focus(), 100);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      clearTimeout(focusTimer);
    };
  }, [open, onClose, historyOpen, editingMsgId]);

  // Focus inline edit textarea
  useEffect(() => {
    if (editingMsgId) {
      setTimeout(() => {
        editInputRef.current?.focus();
        const len = editInputRef.current?.value?.length || 0;
        editInputRef.current?.setSelectionRange(len, len);
      }, 30);
    }
  }, [editingMsgId]);

  // Auto-resize composer textarea
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }, [input]);

  // Auto-scroll to bottom
  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const handleNewChat = () => {
    if (sending) return;
    setMessages([]);
    setActiveConversationId(null);
    setActiveConversationTitle('');
    setError('');
    setEditingMsgId(null);
    setEditDraft('');
    setHistoryOpen(false);
    setTimeout(() => inputRef.current?.focus(), 40);
  };

  const handleToggleHistory = () => {
    setHistoryOpen((prev) => {
      const next = !prev;
      if (next) fetchConversations();
      return next;
    });
  };

  const handleSelectConversation = async (conv) => {
    if (!conv || sending) return;
    setLoadingConversationId(conv.conversation_id);
    setError('');
    try {
      const res = await api.get(`/ai/conversations/${conv.conversation_id}`);
      const payload = res.data?.data || {};
      const loadedConv = payload.conversation || conv;
      const loadedMsgs = Array.isArray(payload.messages) ? payload.messages : [];

      setActiveConversationId(loadedConv.conversation_id);
      setActiveConversationTitle(loadedConv.title || '');
      setMessages(
        loadedMsgs.map((m) => ({
          id: `db-${m.message_id}`,
          message_id: m.message_id,
          role: m.role,
          content: m.content,
        }))
      );
      setEditingMsgId(null);
      setEditDraft('');
      setHistoryOpen(false);
    } catch (err) {
      setError(extractApiError(err, 'Could not load that conversation.'));
    } finally {
      setLoadingConversationId(null);
    }
  };

  const handleDeleteConversation = async (e, convId) => {
    e.stopPropagation();
    if (deletingConversationId) return;

    setDeletingConversationId(convId);
    try {
      await api.delete(`/ai/conversations/${convId}`);
      setConversations((prev) => prev.filter((c) => c.conversation_id !== convId));
      if (activeConversationId === convId) {
        setActiveConversationId(null);
        setActiveConversationTitle('');
        setMessages([]);
      }
    } catch (err) {
      setError(extractApiError(err, 'Could not delete conversation.'));
    } finally {
      setDeletingConversationId(null);
    }
  };

  const executeChat = async (cleanText, baseMessages, truncateFromMessageId = null) => {
    const historyPayload = baseMessages.slice(-8).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    const optimisticUserMsg = {
      id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      message_id: null,
      role: 'user',
      content: cleanText,
    };

    setMessages([...baseMessages, optimisticUserMsg]);
    setError('');
    setSending(true);

    try {
      const payload = {
        message: cleanText,
        mode,
        history: historyPayload,
        context,
      };
      if (activeConversationId) {
        payload.conversationId = activeConversationId;
      }
      if (activeConversationId && truncateFromMessageId) {
        payload.truncateFromMessageId = truncateFromMessageId;
      }

      const res = await api.post('/ai/chat', payload);
      const data = res.data?.data || {};
      const reply = data.reply;

      if (data.conversation?.conversation_id) {
        const savedConv = data.conversation;
        setActiveConversationId(savedConv.conversation_id);
        setActiveConversationTitle(savedConv.title || '');
        setConversations((prev) => {
          const withoutCurrent = prev.filter(
            (c) => c.conversation_id !== savedConv.conversation_id
          );
          return [savedConv, ...withoutCurrent].slice(0, 15);
        });
      }

      if (reply) {
        const persistedUserMsg = data.userMessage?.message_id
          ? {
              id: `db-${data.userMessage.message_id}`,
              message_id: data.userMessage.message_id,
              role: 'user',
              content: data.userMessage.content || cleanText,
            }
          : optimisticUserMsg;

        const persistedAssistantMsg = {
          id: data.assistantMessage?.message_id
            ? `db-${data.assistantMessage.message_id}`
            : `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          message_id: data.assistantMessage?.message_id || null,
          role: 'assistant',
          content: reply,
        };

        setMessages([...baseMessages, persistedUserMsg, persistedAssistantMsg]);
      }
    } catch (err) {
      setError(extractApiError(err, 'AI Tutor could not respond right now. Please try again.'));
    } finally {
      setSending(false);
    }
  };

  const sendMessage = async (rawText) => {
    const text = String(rawText ?? input).trim();
    if (!text || sending || !isAuthenticated || !availability.available) return;

    setInput('');
    setEditingMsgId(null);
    setHistoryOpen(false);
    await executeChat(text, messages);
  };

  const handleCopyMessage = async (msg) => {
    const ok = await copyTextToClipboard(msg.content);
    if (ok) {
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId((curr) => (curr === msg.id ? null : curr)), 1800);
    }
  };

  const handleStartEdit = (msg) => {
    if (sending) return;
    setEditingMsgId(msg.id);
    setEditDraft(msg.content);
  };

  const handleCancelEdit = () => {
    setEditingMsgId(null);
    setEditDraft('');
  };

  const handleSaveEdit = async (msgId) => {
    const trimmed = editDraft.trim();
    if (!trimmed || sending || !availability.available) return;

    const idx = messages.findIndex((m) => m.id === msgId);
    if (idx === -1) return;

    const targetMsg = messages[idx];
    const priorMessages = messages.slice(0, idx);
    setEditingMsgId(null);
    setEditDraft('');
    await executeChat(trimmed, priorMessages, targetMsg.message_id || null);
  };

  const handleRegenerate = async (assistantMsgId) => {
    if (sending || !availability.available) return;
    const idx = messages.findIndex((m) => m.id === assistantMsgId);
    if (idx <= 0) return;

    let userIdx = idx - 1;
    while (userIdx >= 0 && messages[userIdx].role !== 'user') {
      userIdx -= 1;
    }
    if (userIdx < 0) return;

    const targetUserMsg = messages[userIdx];
    const priorMessages = messages.slice(0, userIdx);
    setEditingMsgId(null);
    await executeChat(
      targetUserMsg.content,
      priorMessages,
      targetUserMsg.message_id || null
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage();
  };

  const handleInputKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  if (!open) return null;

  const headerSubtitle = activeConversationTitle || subtitle || config.subtitle;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Subtle Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/35 backdrop-blur-[1.5px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-Over Panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title || config.title}
        className={`relative z-10 flex h-full w-full flex-col border-l border-slate-200/90 bg-white shadow-2xl transition-all duration-200 ${
          expanded ? 'max-w-2xl' : 'max-w-lg'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 bg-white px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-white shadow-xs">
              <Sparkles className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-sm font-semibold text-slate-900">
                  {title || config.title}
                </h2>
                <Badge color={mode === 'exercise' ? 'yellow' : 'blue'}>{config.badge}</Badge>
              </div>
              <p className="truncate text-[11px] text-slate-500">{headerSubtitle}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {isAuthenticated && (
              <>
                {/* New Chat */}
                <button
                  type="button"
                  disabled={sending}
                  onClick={handleNewChat}
                  title="New chat"
                  aria-label="New chat"
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
                >
                  <SquarePen className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">New</span>
                </button>

                {/* History Dropdown */}
                <div ref={historyMenuRef} className="relative">
                  <button
                    type="button"
                    onClick={handleToggleHistory}
                    title="Recent chats"
                    aria-label="Recent chats"
                    aria-expanded={historyOpen}
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium transition cursor-pointer ${
                      historyOpen
                        ? 'bg-slate-100 text-slate-900'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <History className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">History</span>
                  </button>

                  {historyOpen && (
                    <div className="absolute right-0 top-full z-30 mt-2 w-72 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                      <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2">
                        <span className="text-[11px] font-semibold text-slate-700">
                          Recent Conversations
                        </span>
                        <span className="text-[10px] text-slate-400 tabular-nums">
                          {conversations.length} saved
                        </span>
                      </div>

                      <div className="max-h-72 overflow-y-auto p-1.5">
                        {loadingHistory && conversations.length === 0 ? (
                          <div className="flex items-center justify-center gap-2 py-6 text-xs text-slate-400">
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-brand-600" />
                            <span>Loading history...</span>
                          </div>
                        ) : conversations.length === 0 ? (
                          <div className="px-3 py-6 text-center">
                            <MessageSquare className="mx-auto h-5 w-5 text-slate-300" />
                            <p className="mt-1.5 text-xs font-medium text-slate-600">
                              No saved chats yet
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-400">
                              Your conversations appear here automatically.
                            </p>
                          </div>
                        ) : (
                          conversations.map((conv) => {
                            const isCurrent = activeConversationId === conv.conversation_id;
                            const isLoadingItem =
                              loadingConversationId === conv.conversation_id;
                            const isDeletingItem =
                              deletingConversationId === conv.conversation_id;

                            return (
                              <div
                                key={conv.conversation_id}
                                role="button"
                                tabIndex={0}
                                onClick={() => handleSelectConversation(conv)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    handleSelectConversation(conv);
                                  }
                                }}
                                className={`group flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition cursor-pointer ${
                                  isCurrent
                                    ? 'bg-blue-50/80 text-brand-700'
                                    : 'text-slate-700 hover:bg-slate-50'
                                }`}
                              >
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-xs font-medium">{conv.title}</p>
                                  <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-slate-400">
                                    <span>{MODE_SHORT_LABELS[conv.mode] || conv.mode}</span>
                                    <span>·</span>
                                    <span>{formatShortTime(conv.updated_at)}</span>
                                  </div>
                                </div>

                                <div className="flex shrink-0 items-center">
                                  {isLoadingItem ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin text-brand-600" />
                                  ) : (
                                    <button
                                      type="button"
                                      disabled={isDeletingItem}
                                      onClick={(e) =>
                                        handleDeleteConversation(e, conv.conversation_id)
                                      }
                                      title="Delete conversation"
                                      aria-label="Delete conversation"
                                      className="rounded-md p-1 text-slate-400 opacity-100 transition hover:bg-red-50 hover:text-red-600 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100 cursor-pointer"
                                    >
                                      {isDeletingItem ? (
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                      ) : (
                                        <Trash2 className="h-3 w-3" />
                                      )}
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* Expand / Compact */}
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              title={expanded ? 'Compact view' : 'Expand drawer'}
              aria-label={expanded ? 'Compact view' : 'Expand drawer'}
              className="hidden rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 sm:inline-flex cursor-pointer"
            >
              {expanded ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
            </button>

            {/* Close */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close AI Tutor"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Academic Integrity Notice for Exercises */}
        {mode === 'exercise' && (
          <div className="flex items-center gap-2 border-b border-amber-200/80 bg-amber-50/75 px-4 py-2 text-[11px] font-medium text-amber-900">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-600" />
            <span>Hint-only coaching active — guides your thinking without spoiling the answer.</span>
          </div>
        )}

        {/* Unauthenticated Guard */}
        {!isAuthenticated ? (
          <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500">
              <Lock className="h-5 w-5" />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-slate-900">Sign in to use AI Tutor</h3>
            <p className="mt-1 max-w-xs text-xs text-slate-500">
              Sign in to your EduLearn account to get live code explanations, debugging help, and
              study hints.
            </p>
            <div className="mt-5 flex gap-2">
              <Link to="/login" onClick={onClose}>
                <Button size="sm">Sign in</Button>
              </Link>
              <Link to="/register" onClick={onClose}>
                <Button variant="secondary" size="sm">
                  Create account
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Messages Feed */}
            <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50/40 px-4 py-5">
              {availability.checked && !availability.available && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <span>{availability.reason}</span>
                </div>
              )}

              {messages.length === 0 ? (
                <div className="space-y-5 py-4">
                  <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-blue-50 text-brand-600">
                        <Bot className="h-3.5 w-3.5" />
                      </span>
                      <p className="text-xs font-semibold text-slate-900">How can I help today?</p>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-500">
                      Ask any question in English or Amharic.
                      {mode === 'lesson' || mode === 'playground' || mode === 'exercise'
                        ? ' I automatically see your active code and lesson context.'
                        : ' I can recommend courses from the live catalog or explain coding topics.'}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <p className="px-1 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                      Quick Prompts
                    </p>
                    <div className="space-y-1.5">
                      {config.prompts.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          disabled={!availability.available || sending}
                          onClick={() => sendMessage(prompt)}
                          className="group flex w-full items-center justify-between rounded-xl border border-slate-200/90 bg-white px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 transition hover:border-brand-600/40 hover:bg-blue-50/40 hover:text-brand-700 disabled:opacity-50 cursor-pointer"
                        >
                          <span>{prompt}</span>
                          <Send className="h-3 w-3 shrink-0 text-slate-300 transition group-hover:text-brand-600" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                messages.map((msg, idx) => {
                  const isUser = msg.role === 'user';
                  const isEditing = editingMsgId === msg.id;
                  const isCopied = copiedId === msg.id;
                  const isLastMessage = idx === messages.length - 1;

                  if (isUser) {
                    return (
                      <div key={msg.id} className="group flex flex-col items-end">
                        {isEditing ? (
                          <div className="w-full max-w-[92%] space-y-2 rounded-2xl border border-brand-600/40 bg-white p-3 shadow-sm">
                            <textarea
                              ref={editInputRef}
                              rows={3}
                              maxLength={2000}
                              value={editDraft}
                              onChange={(e) => setEditDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                  e.preventDefault();
                                  handleSaveEdit(msg.id);
                                }
                              }}
                              className="w-full resize-none rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-[13px] leading-relaxed text-slate-900 outline-none focus:border-brand-600 focus:bg-white selection:bg-blue-200 selection:text-slate-900"
                            />
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                onClick={handleCancelEdit}
                              >
                                Cancel
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                disabled={!editDraft.trim() || sending}
                                onClick={() => handleSaveEdit(msg.id)}
                              >
                                Save &amp; Resend
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-brand-600 px-3.5 py-2.5 text-[13px] leading-relaxed text-white shadow-xs selection:bg-white selection:text-brand-700">
                              <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                            </div>

                            {/* User Message Actions: Copy & Edit */}
                            <div className="mt-1 flex items-center gap-1 pr-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
                              <button
                                type="button"
                                onClick={() => handleCopyMessage(msg)}
                                title="Copy message"
                                aria-label="Copy message"
                                className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-medium text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
                              >
                                {isCopied ? (
                                  <>
                                    <Check className="h-3 w-3 text-emerald-600" />
                                    <span className="text-emerald-600">Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3 w-3" />
                                    <span>Copy</span>
                                  </>
                                )}
                              </button>

                              <button
                                type="button"
                                disabled={sending}
                                onClick={() => handleStartEdit(msg)}
                                title="Edit and resend"
                                aria-label="Edit message"
                                className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-medium text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700 disabled:opacity-40 cursor-pointer"
                              >
                                <Pencil className="h-3 w-3" />
                                <span>Edit</span>
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  }

                  return (
                    <div key={msg.id} className="group flex items-start gap-2.5">
                      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200/90 bg-white text-brand-600 shadow-2xs">
                        <Sparkles className="h-3.5 w-3.5" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="rounded-2xl rounded-tl-sm border border-slate-200/80 bg-white px-4 py-3 shadow-2xs">
                          <MessageContent content={msg.content} />
                        </div>

                        {/* Assistant Message Actions: Copy & Retry */}
                        <div className="mt-1 flex items-center gap-1 pl-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
                          <button
                            type="button"
                            onClick={() => handleCopyMessage(msg)}
                            title="Copy response"
                            aria-label="Copy response"
                            className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-medium text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
                          >
                            {isCopied ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-600" />
                                <span className="text-emerald-600">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>

                          {isLastMessage && (
                            <button
                              type="button"
                              disabled={sending}
                              onClick={() => handleRegenerate(msg.id)}
                              title="Regenerate response"
                              aria-label="Regenerate response"
                              className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-medium text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700 disabled:opacity-40 cursor-pointer"
                            >
                              <RotateCcw className="h-3 w-3" />
                              <span>Retry</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}

              {sending && (
                <div className="flex items-start gap-2.5">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200/90 bg-white text-brand-600 shadow-2xs">
                    <Sparkles className="h-3.5 w-3.5 animate-pulse" />
                  </div>
                  <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-tl-sm border border-slate-200/80 bg-white px-4 py-3 shadow-2xs">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.3s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.15s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400" />
                  </div>
                </div>
              )}

              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div ref={listEndRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={handleSubmit}
              className="border-t border-slate-200/80 bg-white px-3.5 py-3"
            >
              <div className="flex items-end gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-1.5 transition focus-within:border-brand-600 focus-within:bg-white focus-within:ring-2 focus-within:ring-brand-600/10">
                <textarea
                  ref={inputRef}
                  rows={1}
                  maxLength={2000}
                  disabled={!availability.available || sending}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleInputKeyDown}
                  placeholder="Ask a question... (Shift+Enter for new line)"
                  className="min-h-9 max-h-32 flex-1 resize-none bg-transparent px-2 py-1.5 text-[13px] text-slate-900 placeholder-slate-400 outline-none disabled:opacity-60 selection:bg-blue-200 selection:text-slate-900"
                />
                <button
                  type="submit"
                  disabled={!availability.available || sending || !input.trim()}
                  aria-label="Send message"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-white transition hover:bg-brand-700 disabled:bg-slate-200 disabled:text-slate-400 cursor-pointer disabled:cursor-not-allowed"
                >
                  {sending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
              <p className="mt-1.5 text-center text-[10px] text-slate-400">
                AI can make mistakes — verify code in the sandbox.
              </p>
            </form>
          </>
        )}
      </aside>
    </div>
  );
}