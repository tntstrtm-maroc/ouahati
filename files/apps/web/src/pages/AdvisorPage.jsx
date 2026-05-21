import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Helmet } from 'react-helmet';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mic,
  MicOff,
  Image as ImageIcon,
  Send,
  Volume2,
  VolumeX,
  Bot,
  User,
  Loader2,
  PlusCircle,
  Trash2,
  MessageSquare,
  ChevronRight,
} from 'lucide-react';
import Header from '@/components/Header.jsx';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useSettings } from '@/contexts/SettingsContext.jsx';
import { getDir, textAlignStart, isRtl } from '@/lib/i18nUtils.js';

const SPEECH_LANG = { ar: 'ar', en: 'en-US', fr: 'fr-FR' };
const DATE_LOCALE = { ar: 'ar-DZ', en: 'en-US', fr: 'fr-FR' };

// ─── Constants ────────────────────────────────────────────────────────────────
const CURRENT_SESSION_KEY = 'advisor_current_session_v2';
const SESSIONS_KEY = 'advisor_sessions_v2';

// Global API key — sourced from environment, never entered by users.
const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY || '';

// Groq models
const GROQ_TEXT_MODEL = 'llama-3.3-70b-versatile';
const GROQ_VISION_MODEL = 'llama-3.2-11b-vision-preview';

// ─── Session helpers ───────────────────────────────────────────────────────────
function generateId() {
  return crypto.randomUUID();
}

/** Returns the text of the first user message, truncated. */
function sessionTitle(messages, fallback) {
  const first = messages.find((m) => m.role === 'user' && m.text);
  if (!first) return fallback;
  return first.text.slice(0, 50) + (first.text.length > 50 ? '…' : '');
}

function loadSessions() {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveSessions(sessions) {
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  } catch {}
}

function loadCurrentSession() {
  try {
    const raw = localStorage.getItem(CURRENT_SESSION_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && parsed.id && Array.isArray(parsed.messages)) return parsed;
    return null;
  } catch {
    return null;
  }
}

function saveCurrentSession(session) {
  try {
    localStorage.setItem(CURRENT_SESSION_KEY, JSON.stringify(session));
  } catch {}
}

// ─── Utilities ────────────────────────────────────────────────────────────────
async function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = (err) => reject(err);
  });
}

// ─── Component ────────────────────────────────────────────────────────────────
const AdvisorPage = () => {
  const { toast } = useToast();
  const { t, language } = useSettings();

  // Current chat session
  const [currentSession, setCurrentSession] = useState(() => {
    const loaded = loadCurrentSession();
    return loaded || { id: generateId(), messages: [], createdAt: Date.now() };
  });
  const messages = currentSession.messages;

  const setMessages = (updater) => {
    setCurrentSession((prev) => {
      const next = typeof updater === 'function' ? updater(prev.messages) : updater;
      return { ...prev, messages: next };
    });
  };

  // Historical sessions list
  const [sessions, setSessions] = useState(() => loadSessions());

  // Sidebar
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Input
  const [text, setText] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [sending, setSending] = useState(false);

  // Voice
  const [listening, setListening] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const recognitionRef = useRef(null);
  const abortRef = useRef(null);
  const endRef = useRef(null);

  const SpeechRecognition = useMemo(
    () => window.SpeechRecognition || window.webkitSpeechRecognition,
    []
  );

  // ── Persistence ──────────────────────────────────────────────────────────────
  useEffect(() => {
    saveCurrentSession(currentSession);
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentSession]);

  useEffect(() => {
    saveSessions(sessions);
  }, [sessions]);

  useEffect(() => {
    if (!imageFile) { setImagePreview(''); return; }
    const url = URL.createObjectURL(imageFile);
    setImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  const dir = getDir(language);
  const align = textAlignStart(language);
  const rtl = isRtl(language);

  const systemPrompt = useMemo(() => t('advisor.system_prompt'), [t, language]);

  // ── Voice ────────────────────────────────────────────────────────────────────
  const speak = (content) => {
    if (!voiceEnabled || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(content);
    utter.lang = SPEECH_LANG[language] || 'en-US';
    window.speechSynthesis.speak(utter);
  };

  const startListening = () => {
    if (!SpeechRecognition) {
      toast({ title: `⚠️ ${t('advisor.voice_unsupported')}`, description: t('advisor.voice_desc'), variant: 'destructive' });
      return;
    }
    if (listening) return;
    const rec = new SpeechRecognition();
    rec.lang = SPEECH_LANG[language] || 'en-US';
    rec.interimResults = true;
    rec.continuous = false;
    rec.onresult = (event) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) transcript += event.results[i][0].transcript;
      setText(transcript.trim());
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const stopListening = () => { recognitionRef.current?.stop?.(); setListening(false); };

  // ── Session management ───────────────────────────────────────────────────────
  const archiveCurrentSession = (msgs) => {
    if (!msgs || msgs.length === 0) return;
    const session = {
      id: currentSession.id,
      title: sessionTitle(msgs, t('advisor.new_chat')),
      messages: msgs,
      createdAt: currentSession.createdAt,
      savedAt: Date.now(),
    };
    setSessions((prev) => {
      const filtered = prev.filter((s) => s.id !== session.id);
      return [session, ...filtered].slice(0, 50);
    });
  };

  const startNewChat = () => {
    archiveCurrentSession(messages);
    const fresh = { id: generateId(), messages: [], createdAt: Date.now() };
    setCurrentSession(fresh);
    setSidebarOpen(false);
  };

  const clearCurrentChat = () => {
    setCurrentSession({ id: generateId(), messages: [], createdAt: Date.now() });
  };

  const openSession = (session) => {
    archiveCurrentSession(messages);
    setCurrentSession({ id: session.id, messages: session.messages, createdAt: session.createdAt });
    setSidebarOpen(false);
  };

  const deleteSession = (id, e) => {
    e.stopPropagation();
    setSessions((prev) => prev.filter((s) => s.id !== id));
    if (currentSession.id === id) clearCurrentChat();
  };

  // ── Send message (Groq only) ──────────────────────────────────────────────────
  const send = async () => {
    const cleaned = text.trim();
    if (!cleaned && !imageFile) return;
    if (sending) return;

    const userMsg = {
      id: generateId(),
      role: 'user',
      text: cleaned,
      imagePreview,
      ts: Date.now(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setText('');
    setImageFile(null);

    const controller = new AbortController();
    abortRef.current = controller;
    setSending(true);

    try {
      const isVision = !!imageFile;
      const targetModel = isVision ? GROQ_VISION_MODEL : GROQ_TEXT_MODEL;

      let chatContents = [];

      // For text-only requests, include system prompt and conversation history
      if (!isVision) {
        chatContents.push({ role: 'system', content: systemPrompt });
        for (const m of messages) {
          if (!m.text) continue;
          chatContents.push({ role: m.role === 'user' ? 'user' : 'assistant', content: m.text });
        }
        chatContents.push({ role: 'user', content: cleaned });
      } else {
        // For vision requests, combine system prompt + question + image in one user message
        const b64 = await fileToBase64(imageFile);
        const imageUrl = `data:${imageFile.type};base64,${b64}`;
        const visionPrompt = `${systemPrompt}\n\n${cleaned || t('advisor.vision_fallback')}`;
        chatContents.push({
          role: 'user',
          content: [
            { type: 'text', text: visionPrompt },
            { type: 'image_url', image_url: { url: imageUrl } },
          ],
        });
      }

      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${GROQ_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: targetModel,
          messages: chatContents,
          temperature: 0.5,
          max_tokens: 1024,
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const errData = await res.text();
        throw new Error(`Groq_${res.status}: ${errData}`);
      }

      const data = await res.json();
      const replyText = data.choices?.[0]?.message?.content || t('common.error');

      setMessages((prev) => [...prev, { id: generateId(), role: 'assistant', text: replyText, ts: Date.now() + 1 }]);
      speak(replyText);

    } catch (e) {
      if (e.name === 'AbortError') return;
      console.error('Groq API Error:', e);
      const fallback = `${t('advisor.connection_error')} ${e.message.substring(0, 100)}`;
      setMessages((prev) => [...prev, { id: generateId(), role: 'assistant', text: fallback, ts: Date.now() + 1 }]);
      toast({ title: '❌ خطأ', description: fallback, variant: 'destructive' });
    } finally {
      setSending(false);
      abortRef.current = null;
    }
  };

  // ── Formatting helpers ────────────────────────────────────────────────────────
  const formatDate = (ts) => {
    if (!ts) return '';
    const d = new Date(ts);
    return d.toLocaleDateString(DATE_LOCALE[language] || 'en-US', { month: 'short', day: 'numeric' });
  };

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <>
      <Helmet>
        <title>{t('header.advisor')} - {t('common.app_name')}</title>
      </Helmet>

      <div className="flex flex-col bg-background text-foreground" style={{ height: '100dvh' }} dir={dir}>
        <Header />

        <div className="flex flex-1 overflow-hidden" style={{ minHeight: 0 }}>

          {/* ── Sidebar ── */}
          <AnimatePresence>
            {sidebarOpen && (
              <motion.aside
                key="sidebar"
                initial={{ x: rtl ? '100%' : '-100%', opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: rtl ? '100%' : '-100%', opacity: 0 }}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                className={`fixed inset-y-0 top-[64px] z-40 w-full sm:w-80 bg-card shadow-2xl flex flex-col ${rtl ? 'right-0 border-l' : 'left-0 border-r'} border-border`}
              >
                {/* Sidebar header */}
                <div className="flex items-center justify-between p-4 border-b border-border bg-gradient-to-l from-[var(--green-pale)]/40 dark:from-green-950 to-card">
                  <button
                    onClick={() => setSidebarOpen(false)}
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                  <h2 className="font-amiri text-lg font-bold text-[var(--green-deep)]">{t('advisor.sessions')}</h2>
                </div>

                {/* New chat button */}
                <div className="p-3 border-b border-border">
                  <Button
                    onClick={startNewChat}
                    className="w-full bg-[var(--green-mid)] hover:bg-[var(--green-deep)] text-white font-cairo gap-2"
                    type="button"
                  >
                    <PlusCircle className="w-4 h-4" />
                    {t('advisor.new_chat')}
                  </Button>
                </div>

                {/* Session list */}
                <div className="flex-1 overflow-y-auto p-2 space-y-1">
                  {sessions.length === 0 ? (
                    <p className="font-cairo text-sm text-muted-foreground text-center py-8">{t('advisor.no_previous_chats')}</p>
                  ) : (
                    sessions.map((s) => (
                      <motion.div
                        key={s.id}
                        whileHover={{ scale: 1.01 }}
                        onClick={() => openSession(s)}
                        className={`group flex items-start gap-2 rounded-xl px-3 py-2.5 cursor-pointer transition-colors ${
                          currentSession.id === s.id
                            ? 'bg-[var(--green-pale)]/60 dark:bg-green-950 border border-[var(--green-pale)] dark:border-green-800'
                            : 'hover:bg-muted'
                        }`}
                      >
                        <MessageSquare className="w-4 h-4 mt-0.5 text-[var(--green-deep)] dark:text-green-400 shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className={`font-cairo text-sm text-card-foreground truncate ${align}`}>{s.title}</p>
                          <p className={`font-cairo text-xs text-muted-foreground ${align}`}>{formatDate(s.savedAt)}</p>
                        </div>
                        <button
                          onClick={(e) => deleteSession(s.id, e)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity text-red-400 hover:text-red-600 shrink-0 mt-0.5"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </motion.div>
                    ))
                  )}
                </div>
              </motion.aside>
            )}
          </AnimatePresence>

          {/* Sidebar overlay */}
          {sidebarOpen && (
            <div
              className="fixed inset-0 z-30 bg-black/20 top-[64px]"
              onClick={() => setSidebarOpen(false)}
            />
          )}

          {/* ── Main chat area ── */}
          <main className="flex-1 overflow-hidden flex flex-col container mx-auto px-2 sm:px-4 py-2 sm:py-6 max-w-4xl">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col flex-1 bg-card rounded-2xl shadow-lg border border-border overflow-hidden min-h-0"
            >
              {/* Chat header */}
              <div className="px-3 py-2 md:px-6 md:py-4 bg-gradient-to-br from-[var(--green-pale)]/60 dark:from-green-950 to-card border-b border-border">
                <div className="flex items-center justify-between gap-2">
                  <div className={`${align} min-w-0`}>
                    <h1 className="text-2xl md:text-4xl font-bold font-amiri text-[var(--green-deep)] dark:text-green-400 leading-tight">{t('advisor.title')}</h1>
                    <p className="font-cairo text-muted-foreground text-xs md:text-sm hidden sm:block">{t('advisor.welcome_hint')}</p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      variant="outline"
                      onClick={startNewChat}
                      className="font-cairo text-[var(--green-deep)] border-[var(--green-pale)] hover:bg-[var(--green-pale)]/30 px-2 md:px-3"
                      type="button"
                      title={t('advisor.new_session')}
                    >
                      <PlusCircle className="h-4 w-4" />
                      <span className={`hidden md:inline ${rtl ? 'mr-1' : 'ml-1'}`}>{t('advisor.new_short')}</span>
                    </Button>

                    <Button
                      variant="outline"
                      onClick={clearCurrentChat}
                      className="font-cairo text-red-600 border-red-200 hover:bg-red-50 px-2 md:px-3"
                      type="button"
                      title={t('advisor.clear_chat_title')}
                    >
                      <Trash2 className="h-4 w-4" />
                      <span className={`hidden md:inline ${rtl ? 'mr-1' : 'ml-1'}`}>{t('common.delete')}</span>
                    </Button>

                    {/* Voice toggle */}
                    <Button
                      variant="outline"
                      onClick={() => setVoiceEnabled((v) => !v)}
                      className="font-cairo px-2 md:px-3"
                      type="button"
                      title={voiceEnabled ? t('advisor.disable_voice') : t('advisor.enable_voice')}
                    >
                      {voiceEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                      <span className={`hidden md:inline ${rtl ? 'mr-1' : 'ml-1'}`}>{voiceEnabled ? t('advisor.voice') : t('advisor.silent')}</span>
                    </Button>

                    <Button
                      variant="outline"
                      onClick={() => setSidebarOpen((o) => !o)}
                      className="font-cairo px-2 md:px-3"
                      type="button"
                      title={t('advisor.sessions_history')}
                    >
                      <MessageSquare className="h-4 w-4" />
                      <span className={`hidden md:inline ${rtl ? 'mr-1' : 'ml-1'}`}>{t('advisor.history')}</span>
                    </Button>
                  </div>
                </div>
                <p className={`font-cairo text-muted-foreground text-xs mt-0.5 ${align} sm:hidden`}>{t('advisor.welcome_hint')}</p>
              </div>

              {/* Messages */}
              <div className="flex-1 p-2 sm:p-4 md:p-6 overflow-y-auto bg-muted/50 pb-36 sm:pb-20 md:pb-6">
                {messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center gap-2 sm:gap-4 py-4">
                    <Bot className="w-8 h-8 sm:w-12 sm:h-12 text-[var(--green-pale)]" />
                    <p className="font-cairo text-muted-foreground max-w-xs text-sm leading-6">
                      {t('advisor.example_questions')}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {messages.map((m) => (
                      <motion.div
                        key={m.id}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`flex ${m.role === 'user' ? (rtl ? 'justify-start' : 'justify-end') : (rtl ? 'justify-end' : 'justify-start')}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl p-4 border shadow-sm ${
                            m.role === 'user'
                              ? 'bg-card border-border'
                              : 'bg-[var(--green-pale)]/40 dark:bg-green-950 border-[var(--green-pale)] dark:border-green-800'
                          }`}
                        >
                          <div className="flex items-center gap-2 mb-2">
                            {m.role === 'user' ? (
                              <User className="w-4 h-4 text-muted-foreground" />
                            ) : (
                              <Bot className="w-4 h-4 text-[var(--green-deep)] dark:text-green-400" />
                            )}
                            <span className="font-cairo text-xs text-muted-foreground">
                              {m.role === 'user' ? t('advisor.you') : t('advisor.advisor')}
                            </span>
                          </div>
                          {m.text && (
                            <pre className="whitespace-pre-wrap font-cairo text-foreground text-sm leading-7">
                              {m.text}
                            </pre>
                          )}
                          {m.imagePreview && (
                            <img
                              src={m.imagePreview}
                              alt={t('advisor.sent_image')}
                              className="mt-3 rounded-xl max-h-60 w-auto border border-border"
                            />
                          )}
                        </div>
                      </motion.div>
                    ))}
                    <div ref={endRef} />
                  </div>
                )}
              </div>
            </motion.div>
          </main>
        </div>

        {/* ── Fixed input bar ── */}
        <div
          className="fixed bottom-16 md:bottom-0 left-0 right-0 z-[60] bg-card border-t border-border p-2 sm:p-3 md:p-5"
          style={{
            boxShadow: '0 -2px 16px rgba(0,0,0,0.08)',
            paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))',
          }}
        >
          {/* Sending indicator */}
          {sending && (
            <div className="mb-2 flex items-center gap-2 bg-[var(--green-pale)]/30 border border-[var(--green-pale)] rounded-xl p-2.5">
              <Loader2 className="w-4 h-4 animate-spin text-[var(--green-deep)] dark:text-green-400 shrink-0" />
              <p className="font-cairo text-sm text-foreground">{t('advisor.writing_now')}</p>
              <div className="flex-1" />
              <Button
                variant="outline"
                onClick={() => abortRef.current?.abort?.()}
                className="font-cairo text-xs h-7 px-2"
                type="button"
              >
                {t('advisor.stop')}
              </Button>
            </div>
          )}

          {/* Image preview */}
          {imagePreview && (
            <div className="mb-2 flex items-center justify-between gap-2 bg-muted border border-border rounded-xl p-2">
              <div className="flex items-center gap-2">
                <img src={imagePreview} alt={t('advisor.preview')} className="w-10 h-10 rounded-lg object-cover" />
                <p className={`font-cairo text-xs text-muted-foreground ${align}`}>{t('advisor.image_hint')}</p>
              </div>
              <Button variant="outline" onClick={() => setImageFile(null)} className="font-cairo text-xs h-7 px-2">{t('common.delete')}</Button>
            </div>
          )}

          {/* Input row */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <Button
              variant="outline"
              className="font-cairo shrink-0 px-2 sm:px-3"
              type="button"
              title={t('advisor.send_image_title')}
              onClick={() => document.getElementById('imageUpload').click()}
            >
              <ImageIcon className="h-4 w-4" />
              <span className={`hidden sm:inline ${rtl ? 'mr-1' : 'ml-1'}`}>{t('advisor.image')}</span>
            </Button>
            <input
              id="imageUpload"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => setImageFile(e.target.files?.[0] || null)}
            />

            <Button
              variant="outline"
              onClick={listening ? stopListening : startListening}
              className="font-cairo shrink-0 px-2 sm:px-3"
              type="button"
              title={listening ? t('advisor.stop_recording') : t('advisor.start_recording')}
            >
              {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              <span className={`hidden sm:inline ${rtl ? 'mr-1' : 'ml-1'}`}>{listening ? t('advisor.stop') : t('advisor.voice')}</span>
            </Button>

            <Input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={t('advisor.placeholder')}
              className={`font-cairo ${align} flex-1 min-w-0 bg-muted text-foreground border-border`}
              dir={dir}
              onKeyDown={(e) => { if (e.key === 'Enter') send(); }}
              disabled={sending}
            />
            <Button
              onClick={send}
              disabled={sending}
              className="bg-[var(--green-mid)] hover:bg-[var(--green-deep)] text-white font-cairo shrink-0 px-2 sm:px-4"
              type="button"
            >
              <Send className="h-4 w-4" />
              <span className={`hidden sm:inline ${rtl ? 'mr-1' : 'ml-1'}`}>{t('advisor.send')}</span>
            </Button>
          </div>
        </div>
      </div>
    </>
  );
};

export default AdvisorPage;
