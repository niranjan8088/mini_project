import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HiX, HiSparkles, HiChatAlt2, HiPaperAirplane, HiShieldCheck, HiLightningBolt } from 'react-icons/hi';
import { chatWithExplainer } from '../../services/api';
import { renderFormattedText } from '../../utils/formatChatText';

const PRESET_QUERIES = [
  {
    id: 'plain',
    label: 'Explain in simple terms',
    question: 'Can you explain why this URL was flagged in plain English without technical jargon?',
  },
  {
    id: 'what',
    label: 'What is this website?',
    question: 'What is this website, who operates it, and is its identity verified?',
  },
  {
    id: 'why',
    label: 'Why this verdict?',
    question: 'Why did PhishGuard give this result and what are the primary risk indicators?',
  },
  {
    id: 'models',
    label: 'Compare ML Models',
    question: 'How did Random Forest, Gradient Boosting, Decision Tree, and Logistic Regression evaluate this URL?',
  },
  {
    id: 'clicked',
    label: 'What if I clicked it?',
    question: 'What actions should an end-user take immediately if they accidentally opened this link or entered passwords?',
  },
  {
    id: 'safe',
    label: 'Can I open it safely?',
    question: 'Is it safe to visit this website, click links, or download attachments?',
  },
];

export default function XaiCopilotModal({ isOpen, onClose, scanReport }) {
  const [messages, setMessages] = useState([
    {
      sender: 'ai',
      text: `Hello! I am your PhishGuard Explainable AI Assistant. I have analyzed target URL: "${scanReport?.url}". Ask me anything about this URL's threat indicators, feature importances, or how our machine learning models determined the verdict.`,
      source: 'LOCAL_ENGINE',
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen || !scanReport) return null;

  const { verdict, risk_score, confidence, features = {}, shap_explanations = [], model_predictions = [] } = scanReport;

  const generateAnswer = (question) => {
    const qLower = question.toLowerCase();

    if (qLower.includes('plain') || qLower.includes('simple') || qLower.includes('jargon')) {
      return `In simple terms: this website was rated as **${verdict.toUpperCase()} (Risk Score: ${risk_score}/100)**.\n\n${verdict === 'Phishing' ? '⚠️ This website looks like an impostor. It mimics legitimate patterns while exhibiting known phishing indicators such as suspicious keywords, abnormal domain structure, or lack of valid HTTPS encryption.' : verdict === 'Suspicious' ? '⚡ This website has atypical patterns that raise caution. While it may not be outright malicious, we recommend not entering personal information or login credentials.' : '✅ This website adheres to normal safety standards. It uses standard domain registration, verified protocol security (HTTPS), and exhibits no known credential-harvesting patterns.'}`;
    }

    if (qLower.includes('what is this website') || qLower.includes('identity') || qLower.includes('who operates')) {
      return `Target URL: **${scanReport.url}**\n• **Verdict:** ${verdict} (Risk: ${risk_score}/100)\n• **Security Protocol:** ${features.has_https ? 'HTTPS Verified' : 'Insecure HTTP'}\n• **Structure:** ${features.url_length || 'Normal'} characters, ${features.subdomain_count || 0} subdomains.\n\nPhishGuard evaluates full syntactic, protocol, and lexical parameters to prevent spoofing.`;
    }

    if (qLower.includes('model') || qLower.includes('random forest') || qLower.includes('gradient')) {
      const breakdown = model_predictions.map(m => `• **${m.model_name}**: Predicted ${m.prediction === 1 ? 'Phishing' : 'Safe'} with ${(m.probability * 100).toFixed(1)}% probability (confidence: ${(m.confidence * 100).toFixed(1)}%)`).join('\n');
      return `PhishGuard relies on an ensemble of 4 machine learning models:\n\n${breakdown}\n\nThe overall ensemble reached **${(confidence * 100).toFixed(1)}% confidence**.`;
    }

    if (qLower.includes('entropy')) {
      const entropy = features.url_entropy ? features.url_entropy.toFixed(2) : 'N/A';
      return `Shannon Entropy measures character randomness in the URL string.\n• **Target URL Entropy:** ${entropy} (Standard legitimate domains typically score between 2.5 and 3.8).\n• **Significance:** Higher entropy indicates machine-generated text or heavy encoding.`;
    }

    if (qLower.includes('clicked') || qLower.includes('action') || qLower.includes('victim') || qLower.includes('password')) {
      return `If this link was clicked:\n1. **Immediately close the browser tab.** Do not submit forms, passwords, or SMS codes.\n2. **If you entered credentials:** Change your password immediately on a known safe device, and enable Two-Factor Authentication (2FA).\n3. **If a download started:** Do not open the downloaded file. Delete it from Downloads and run an antivirus scan.\n4. **Notify your IT Security Team** if accessed from a corporate network.`;
    }

    if (qLower.includes('safe') || qLower.includes('can i open') || qLower.includes('visit')) {
      if (verdict === 'Phishing') {
        return `❌ **No, it is NOT safe to visit this website.** It scored a critical ${risk_score}/100 risk score and exhibits confirmed deceptive indicators. Opening it could expose you to credential theft or malware.`;
      } else if (verdict === 'Suspicious') {
        return `⚠️ **Exercise high caution.** This URL scored ${risk_score}/100. If you must visit, do not enter passwords, credit card numbers, or download files.`;
      } else {
        return `✅ **Yes, this website appears safe.** It scored a low ${risk_score}/100 risk score, enforces HTTPS encryption, and exhibits standard navigational patterns.`;
      }
    }

    return `Analysis for "${scanReport.url}":\n• **Verdict:** ${verdict} (${risk_score}/100)\n• **Confidence:** ${(confidence * 100).toFixed(1)}%\n• **Key Drivers:** ${shap_explanations.slice(0, 3).map(s => s.feature.replace(/_/g, ' ')).join(', ')}.\n\nOur machine learning models extracted 22 distinct syntactic, protocol, and lexical features with zero network dispatch.`;
  };

  const handleSend = async (text) => {
    const query = text || inputText;
    if (!query.trim() || loading) return;

    const userMsg = { sender: 'user', text: query };
    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setLoading(true);

    try {
      const resp = await chatWithExplainer(scanReport.id, query, scanReport.url);
      const aiAnswer = {
        sender: 'ai',
        text: resp.answer || generateAnswer(query),
        source: resp.source || 'LOCAL_ENGINE'
      };
      setMessages((prev) => [...prev, aiAnswer]);
    } catch (err) {
      console.warn('AI Copilot backend request fallback:', err);
      const aiAnswer = { sender: 'ai', text: generateAnswer(query), source: 'LOCAL_ENGINE' };
      setMessages((prev) => [...prev, aiAnswer]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100vw',
      height: '100vh',
      background: 'rgba(5, 8, 16, 0.75)',
      backdropFilter: 'blur(8px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '16px'
    }}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        style={{
          width: '100%',
          maxWidth: '680px',
          height: '80vh',
          maxHeight: '620px',
          background: 'var(--bg-secondary)',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--accent-cyan)',
          boxShadow: '0 0 40px var(--accent-cyan-glow)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}
      >
        {/* Modal Header */}
        <div style={{
          padding: '16px 20px',
          background: 'var(--bg-card)',
          borderBottom: '1px solid var(--border-color)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <HiSparkles style={{ color: 'var(--accent-cyan)', fontSize: '20px' }} />
            <div>
              <div style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-primary)' }}>
                Ask PhishGuard XAI Copilot
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                Explainable Threat Assistant • Real-time URL Context
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-secondary)',
              fontSize: '20px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center'
            }}
          >
            <HiX />
          </button>
        </div>

        {/* Preset Query Chips */}
        <div style={{
          padding: '10px 16px',
          background: 'var(--bg-elevated)',
          borderBottom: '1px solid var(--border-color)',
          display: 'flex',
          gap: '6px',
          overflowX: 'auto',
          whiteSpace: 'nowrap'
        }}>
          {PRESET_QUERIES.map((q) => (
            <button
              key={q.id}
              onClick={() => handleSend(q.question)}
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-xl)',
                padding: '4px 10px',
                fontSize: '11px',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'var(--accent-cyan)';
                e.currentTarget.style.color = 'var(--text-primary)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'var(--border-color)';
                e.currentTarget.style.color = 'var(--text-secondary)';
              }}
            >
              <HiLightningBolt style={{ color: 'var(--accent-cyan)', fontSize: '12px' }} />
              {q.label}
            </button>
          ))}
        </div>

        {/* Message Thread */}
        <div style={{
          flex: 1,
          padding: '16px 20px',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px'
        }}>
          {messages.map((m, idx) => (
            <div
              key={idx}
              style={{
                alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start',
                maxWidth: '85%',
                background: m.sender === 'user' ? 'var(--accent-primary)' : 'var(--bg-card)',
                color: m.sender === 'user' ? '#FFFFFF' : 'var(--text-primary)',
                fontWeight: m.sender === 'user' ? '600' : '400',
                padding: '12px 16px',
                borderRadius: 'var(--radius-md)',
                fontSize: '13px',
                lineHeight: '1.6',
                border: m.sender === 'user' ? 'none' : '1px solid var(--border-color)',
                whiteSpace: 'pre-line'
              }}
            >
              {m.sender === 'ai' && m.source && (
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  marginBottom: '6px',
                  fontSize: '10px',
                  fontWeight: '700',
                  color: m.source === 'GEMINI_AI' ? 'var(--accent-cyan)' : 'var(--accent-green)',
                  background: m.source === 'GEMINI_AI' ? 'rgba(6, 182, 212, 0.12)' : 'rgba(34, 197, 94, 0.12)',
                  padding: '2px 6px',
                  borderRadius: '4px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em'
                }}>
                  {m.source === 'GEMINI_AI' ? '✨ Gemini AI Grounded' : '🛡️ PhishGuard Grounded XAI'}
                </div>
              )}
              <div>{renderFormattedText(m.text)}</div>
            </div>
          ))}

          {loading && (
            <div style={{
              alignSelf: 'flex-start',
              background: 'var(--bg-card)',
              padding: '10px 16px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-color)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              color: 'var(--accent-cyan)',
              fontSize: '12px',
              fontWeight: '600'
            }}>
              <span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} />
              <span>PhishGuard AI is analyzing findings...</span>
            </div>
          )}
        </div>

        {/* Input Bar */}
        <div style={{
          padding: '12px 16px',
          background: 'var(--bg-card)',
          borderTop: '1px solid var(--border-color)',
          display: 'flex',
          gap: '8px'
        }}>
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ask a question about this URL's safety or AI reasoning..."
            style={{
              flex: 1,
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-sm)',
              padding: '8px 14px',
              fontSize: '13px',
              color: 'var(--text-primary)',
              outline: 'none'
            }}
          />
          <button
            onClick={() => handleSend()}
            style={{
              background: 'var(--gradient-primary)',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              padding: '8px 16px',
              color: '#000000',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <HiPaperAirplane style={{ transform: 'rotate(90deg)' }} />
          </button>
        </div>
      </motion.div>
    </div>
  );
}

