import React, { useState } from 'react';
import { HiSparkles, HiPaperAirplane, HiRefresh, HiClipboardCopy, HiCheck, HiChatAlt2 } from 'react-icons/hi';
import { chatWithExplainer } from '../../services/api';

const SUGGESTED_PROMPTS = [
  'What is this website?',
  'Why is it suspicious or safe?',
  'What does this risk score mean?',
  'Can I safely open this website?',
  'What is phishing?',
  'What should I do if I entered my password?',
  'Explain this result in simple English.',
  'Explain every warning one by one.',
];

export default function ContextualExplainerChat({ scanId, url, websiteName, initialSummary }) {
  const [messages, setMessages] = useState([
    {
      sender: 'assistant',
      text: initialSummary || `Hello! I am your PhishGuard AI Explainer assistant. Ask me anything about this scan of ${websiteName || url}, or click one of the questions below.`,
      source: 'LOCAL_ENGINE',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState(null);

  const handleSend = async (textToSend) => {
    const text = (textToSend || input).trim();
    if (!text || loading) return;

    const userMsg = { sender: 'user', text };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const response = await chatWithExplainer(scanId, text, url);
      const assistantMsg = {
        sender: 'assistant',
        text: response.answer,
        source: response.source || 'LOCAL_ENGINE',
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'assistant',
          text: 'I could not process your question at this moment. Please verify your connection or ask another question.',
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
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  return (
    <div
      style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius-lg)',
        padding: '24px',
        marginBottom: '24px',
        boxShadow: 'var(--shadow-md)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: 'var(--radius-sm)',
              background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.2), rgba(139, 92, 246, 0.2))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--accent-cyan)',
              fontSize: '18px',
            }}
          >
            <HiSparkles />
          </div>
          <div>
            <h3 style={{ fontSize: '18px', fontWeight: '800', margin: 0, color: 'var(--text-primary)' }}>
              Ask PhishGuard AI Explainer
            </h3>
            <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-secondary)' }}>
              Interactive safety guidance grounded in verified scan facts (Powered by Gemini + Local Security Engine)
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            setMessages([
              {
                sender: 'assistant',
                text: `Chat cleared. Ask me anything about ${websiteName || url}.`,
                source: 'LOCAL_ENGINE',
              },
            ])
          }
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--text-muted)',
            fontSize: '11px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
          }}
        >
          <HiRefresh /> Clear Chat
        </button>
      </div>

      {/* Suggested Quick Prompt Chips */}
      <div style={{ marginBottom: '16px' }}>
        <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase', display: 'block', marginBottom: '8px' }}>
          💡 Suggested Questions (Click to ask):
        </span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {SUGGESTED_PROMPTS.map((prompt, i) => (
            <button
              key={i}
              type="button"
              onClick={() => handleSend(prompt)}
              disabled={loading}
              style={{
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)',
                borderRadius: '16px',
                padding: '6px 12px',
                fontSize: '11px',
                fontWeight: '600',
                color: 'var(--accent-cyan)',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      {/* Message History Display */}
      <div
        style={{
          minHeight: '160px',
          maxHeight: '380px',
          overflowY: 'auto',
          background: 'var(--bg-secondary)',
          borderRadius: 'var(--radius-md)',
          padding: '16px',
          border: '1px solid var(--border-color)',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          marginBottom: '14px',
        }}
      >
        {messages.map((msg, idx) => {
          const isUser = msg.sender === 'user';
          return (
            <div
              key={idx}
              style={{
                alignSelf: isUser ? 'flex-end' : 'flex-start',
                maxWidth: '85%',
                background: isUser ? 'rgba(6, 182, 212, 0.15)' : 'var(--bg-card)',
                border: isUser ? '1px solid var(--accent-cyan)' : '1px solid var(--border-color)',
                borderRadius: 'var(--radius-md)',
                padding: '12px 16px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px', gap: '12px' }}>
                <span style={{ fontSize: '11px', fontWeight: '800', color: isUser ? 'var(--accent-cyan)' : 'var(--accent-purple)', textTransform: 'uppercase' }}>
                  {isUser ? 'You' : msg.source === 'GEMINI_AI' ? '✨ Gemini AI Explainer' : '🛡️ PhishGuard Security Guide'}
                </span>

                {!isUser && (
                  <button
                    type="button"
                    onClick={() => handleCopy(msg.text, idx)}
                    style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '13px' }}
                    title="Copy Answer"
                  >
                    {copiedIdx === idx ? <HiCheck style={{ color: 'var(--accent-green)' }} /> : <HiClipboardCopy />}
                  </button>
                )}
              </div>

              <div
                style={{
                  fontSize: '13px',
                  color: 'var(--text-primary)',
                  lineHeight: '1.6',
                  whiteSpace: 'pre-wrap',
                }}
              >
                {msg.text}
              </div>
            </div>
          );
        })}

        {loading && (
          <div
            style={{
              alignSelf: 'flex-start',
              padding: '10px 14px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '12px',
              color: 'var(--text-secondary)',
            }}
          >
            <span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} />
            <span>Consulting verified scan findings...</span>
          </div>
        )}
      </div>

      {/* Input Field & Submit Button */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        style={{ display: 'flex', gap: '8px' }}
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Ask anything about this website (e.g. "What should I do next?")...`}
          disabled={loading}
          style={{
            flex: 1,
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-sm)',
            padding: '10px 14px',
            color: 'var(--text-primary)',
            fontSize: '13px',
            outline: 'none',
          }}
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          style={{
            background: 'var(--accent-cyan)',
            color: '#000000',
            fontWeight: '800',
            border: 'none',
            borderRadius: 'var(--radius-sm)',
            padding: '0 18px',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '13px',
            cursor: loading || !input.trim() ? 'not-allowed' : 'pointer',
            opacity: loading || !input.trim() ? 0.6 : 1,
          }}
        >
          <HiPaperAirplane style={{ transform: 'rotate(90deg)' }} />
          Ask AI
        </button>
      </form>
    </div>
  );
}
