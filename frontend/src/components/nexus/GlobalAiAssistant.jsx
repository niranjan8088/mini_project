import React, { useState, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  HiSparkles,
  HiX,
  HiPaperAirplane,
  HiRefresh,
  HiClipboardCopy,
  HiCheck,
  HiLightningBolt,
} from 'react-icons/hi';
import { askAiAssistant } from '../../services/api';
import { renderFormattedText } from '../../utils/formatChatText';

const QUICK_QUESTIONS = [
  'How does PhishGuard detect phishing?',
  'What is phishing?',
  'Is https://chatgpt.com safe?',
  'What if I clicked a suspicious link?',
];

export default function GlobalAiAssistant() {
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Hello! I am PhishGuard AI. Ask me any question about website safety, phishing, how our ML models work, or paste a URL to check it instantly.',
      source: 'GEMINI_AI',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState(null);
  const endRef = useRef(null);

  useEffect(() => {
    if (isOpen && endRef.current) {
      endRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading, isOpen]);

  const handleSend = async (presetText) => {
    const question = (presetText || input).trim();
    if (!question || loading) return;

    const historySnapshot = messages.slice(-6).map((m) => ({
      role: m.role,
      text: m.text,
    }));

    setMessages((prev) => [...prev, { role: 'user', text: question }]);
    if (!presetText) setInput('');
    setLoading(true);

    try {
      const res = await askAiAssistant(question, historySnapshot, location.pathname);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.answer,
          source: res.source || 'LOCAL_ENGINE',
          model: res.model,
        },
      ]);
    } catch (err) {
      const q = question.toLowerCase();
      let fallbackReply =
        'I am **PhishGuard AI**, your cybersecurity and phishing-detection assistant. Ask me how PhishGuard works, what phishing is, or run a URL in the Scanner!';
      if (q.includes('name') || q.includes('who are you')) {
        fallbackReply =
          'I am **PhishGuard AI**, your cybersecurity and phishing-detection assistant. You can ask me about website safety, how our ML models work, or paste any URL to check!';
      } else if (q.includes('phishing')) {
        fallbackReply =
          '**Phishing** is an online scam where fake websites impersonate trusted brands to steal passwords or payment details. Always verify the exact domain name before entering credentials.';
      } else if (q.includes('how') || q.includes('work') || q.includes('detect')) {
        fallbackReply =
          '**PhishGuard Nexus** extracts 22 URL DNA features in <5ms with zero network dispatch and evaluates them using a 4-model ML ensemble (Random Forest, Gradient Boosting, Decision Tree, Logistic Regression) with Exact Tree Path XAI.';
      }
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: fallbackReply,
          source: 'LOCAL_ENGINE',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (text, idx) => {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1800);
  };

  const handleClear = () => {
    setMessages([
      {
        role: 'assistant',
        text: 'Conversation cleared. Ask me anything about phishing, cybersecurity, or paste any URL!',
        source: 'LOCAL_ENGINE',
      },
    ]);
  };

  return (
    <>
      {/* Floating Launcher Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label="Ask PhishGuard AI"
        style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          zIndex: 950,
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '12px 18px',
          borderRadius: '999px',
          border: '1px solid rgba(6, 182, 212, 0.5)',
          background: 'var(--gradient-primary)',
          color: '#000000',
          fontWeight: '800',
          fontSize: '13px',
          cursor: 'pointer',
          boxShadow: '0 8px 28px rgba(6, 182, 212, 0.35)',
        }}
      >
        {isOpen ? <HiX style={{ fontSize: '18px' }} /> : <HiSparkles style={{ fontSize: '18px' }} />}
        <span>{isOpen ? 'Close AI' : 'Ask AI'}</span>
      </button>

      {/* Floating Chat Drawer */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            style={{
              position: 'fixed',
              bottom: '82px',
              right: '24px',
              width: 'min(410px, calc(100vw - 32px))',
              height: 'min(560px, calc(100vh - 110px))',
              zIndex: 960,
              background: 'var(--bg-secondary)',
              border: '1px solid var(--accent-cyan)',
              borderRadius: 'var(--radius-lg)',
              boxShadow: '0 16px 48px rgba(0, 0, 0, 0.55)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            {/* Header */}
            <div
              style={{
                padding: '14px 16px',
                background: 'var(--bg-card)',
                borderBottom: '1px solid var(--border-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <HiSparkles style={{ color: 'var(--accent-cyan)', fontSize: '20px' }} />
                <div>
                  <div style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-primary)' }}>
                    PhishGuard AI Q&A
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    Ask any question • Instant AI reply
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <button
                  type="button"
                  onClick={handleClear}
                  title="Clear conversation"
                  style={{
                    background: 'transparent',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-sm)',
                    color: 'var(--text-secondary)',
                    padding: '5px 8px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  <HiRefresh style={{ fontSize: '14px' }} />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  title="Close"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-secondary)',
                    fontSize: '18px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  <HiX />
                </button>
              </div>
            </div>

            {/* Quick Question Chips */}
            <div
              style={{
                padding: '8px 12px',
                background: 'var(--bg-elevated)',
                borderBottom: '1px solid var(--border-color)',
                display: 'flex',
                gap: '6px',
                overflowX: 'auto',
                whiteSpace: 'nowrap',
              }}
            >
              {QUICK_QUESTIONS.map((q, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSend(q)}
                  disabled={loading}
                  style={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '999px',
                    padding: '4px 10px',
                    fontSize: '11px',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    flexShrink: 0,
                  }}
                >
                  <HiLightningBolt style={{ color: 'var(--accent-cyan)', fontSize: '11px' }} />
                  {q}
                </button>
              ))}
            </div>

            {/* Messages */}
            <div
              style={{
                flex: 1,
                padding: '14px',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  style={{
                    alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                    maxWidth: '88%',
                    background: m.role === 'user' ? 'var(--accent-blue)' : 'var(--bg-card)',
                    color: m.role === 'user' ? '#FFFFFF' : 'var(--text-primary)',
                    padding: '10px 14px',
                    borderRadius: 'var(--radius-md)',
                    border: m.role === 'user' ? 'none' : '1px solid var(--border-color)',
                    fontSize: '13px',
                    lineHeight: '1.55',
                    whiteSpace: 'pre-line',
                    position: 'relative',
                  }}
                >
                  {m.role === 'assistant' && m.source && (
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '8px',
                        marginBottom: '6px',
                      }}
                    >
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: '700',
                          padding: '1px 6px',
                          borderRadius: '4px',
                          background: m.source === 'GEMINI_AI' ? 'rgba(6, 182, 212, 0.14)' : 'rgba(16, 185, 129, 0.14)',
                          color: m.source === 'GEMINI_AI' ? 'var(--accent-cyan)' : 'var(--accent-green)',
                        }}
                      >
                        {m.source === 'GEMINI_AI' ? '✨ Gemini AI' : '🛡️ Local AI'}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleCopy(m.text, idx)}
                        title="Copy reply"
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: 'var(--text-muted)',
                          cursor: 'pointer',
                          padding: 0,
                          display: 'flex',
                          alignItems: 'center',
                        }}
                      >
                        {copiedIdx === idx ? <HiCheck style={{ color: 'var(--accent-green)' }} /> : <HiClipboardCopy />}
                      </button>
                    </div>
                  )}
                  <div>{renderFormattedText(m.text)}</div>
                </div>
              ))}

              {loading && (
                <div
                  style={{
                    alignSelf: 'flex-start',
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    padding: '10px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    fontSize: '12px',
                    color: 'var(--accent-cyan)',
                  }}
                >
                  <span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} />
                  <span>Thinking...</span>
                </div>
              )}
              <div ref={endRef} />
            </div>

            {/* Input */}
            <div
              style={{
                padding: '12px',
                background: 'var(--bg-card)',
                borderTop: '1px solid var(--border-color)',
                display: 'flex',
                gap: '8px',
              }}
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Ask a question or paste a URL..."
                disabled={loading}
                style={{
                  flex: 1,
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '9px 12px',
                  fontSize: '13px',
                  color: 'var(--text-primary)',
                  outline: 'none',
                }}
              />
              <button
                type="button"
                onClick={() => handleSend()}
                disabled={loading || !input.trim()}
                style={{
                  background: 'var(--gradient-primary)',
                  border: 'none',
                  borderRadius: 'var(--radius-sm)',
                  padding: '9px 14px',
                  color: '#000000',
                  fontWeight: '700',
                  cursor: loading || !input.trim() ? 'not-allowed' : 'pointer',
                  opacity: loading || !input.trim() ? 0.6 : 1,
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <HiPaperAirplane style={{ transform: 'rotate(90deg)', fontSize: '16px' }} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
