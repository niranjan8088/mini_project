import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { HiSparkles, HiCog } from 'react-icons/hi';
import { analyzeExplainer, getExplainerDossier } from '../../services/api';
import WebsiteIdentityCard from './WebsiteIdentityCard';
import ExplanationLevelSelector from './ExplanationLevelSelector';
import WhatWhyHowSection from './WhatWhyHowSection';
import PageContentInspector from './PageContentInspector';
import RiskEvidenceExplorer from './RiskEvidenceExplorer';
import ContextualExplainerChat from './ContextualExplainerChat';

export default function AiWebsiteExplainer({ scanReport }) {
  const [dossier, setDossier] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [explanationLevel, setExplanationLevel] = useState('simple'); // 'simple' | 'normal' | 'technical'

  useEffect(() => {
    if (!scanReport) return;

    let isMounted = true;
    const fetchDossier = async () => {
      setLoading(true);
      setError(null);
      try {
        let data;
        if (scanReport.id) {
          data = await getExplainerDossier(scanReport.id);
        } else {
          data = await analyzeExplainer({ url: scanReport.url });
        }
        if (isMounted) {
          setDossier(data);
        }
      } catch (err) {
        if (isMounted) {
          console.error('Failed to load explainer dossier:', err);
          setError('Could not retrieve full explainer dossier.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchDossier();
    return () => {
      isMounted = false;
    };
  }, [scanReport?.id, scanReport?.url]);

  if (loading) {
    return (
      <div
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-lg)',
          padding: '32px',
          textAlign: 'center',
          marginBottom: '24px',
        }}
      >
        <span className="spinner" style={{ width: 28, height: 28, borderWidth: 3, margin: '0 auto 12px auto' }} />
        <h4 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
          Synthesizing AI Website Explainer & XAI Evidence...
        </h4>
        <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
          Extracting identity profile, tree decision path contributions, and human-friendly narratives
        </p>
      </div>
    );
  }

  if (error || !dossier) {
    return null; // Graceful degradation if backend is unavailable
  }

  return (
    <div className="ai-website-explainer-root" style={{ width: '100%', marginBottom: '24px' }}>
      {/* 1. Website Identity Card */}
      <WebsiteIdentityCard identity={dossier.identity} />

      {/* 1b. Automatic AI Plain-English Explanation Card */}
      {dossier.ai_auto_explanation && (
        <div
          style={{
            background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.08), rgba(139, 92, 246, 0.08))',
            border: '1px solid rgba(6, 182, 212, 0.35)',
            borderRadius: 'var(--radius-lg)',
            padding: '20px 24px',
            marginBottom: '24px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <HiSparkles style={{ color: 'var(--accent-cyan)', fontSize: '18px' }} />
              <span style={{ fontSize: '13px', fontWeight: '800', color: 'var(--accent-cyan)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Auto AI Explanation
              </span>
              <span
                style={{
                  fontSize: '10px',
                  fontWeight: '700',
                  padding: '2px 8px',
                  borderRadius: '999px',
                  background: dossier.ai_auto_explanation.source === 'GEMINI_AI' ? 'rgba(6, 182, 212, 0.2)' : 'rgba(16, 185, 129, 0.16)',
                  color: dossier.ai_auto_explanation.source === 'GEMINI_AI' ? 'var(--accent-cyan)' : 'var(--accent-green)',
                }}
              >
                {dossier.ai_auto_explanation.source === 'GEMINI_AI' ? `✨ Gemini AI (${dossier.ai_auto_explanation.model})` : '🛡️ Local XAI Fallback'}
              </span>
            </div>

            {dossier.ai_auto_explanation.source !== 'GEMINI_AI' && (
              <Link
                to="/settings"
                style={{
                  fontSize: '11px',
                  color: 'var(--accent-cyan)',
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontWeight: '600',
                }}
              >
                <HiCog /> Connect Gemini API Key
              </Link>
            )}
          </div>

          {dossier.ai_auto_explanation.headline && (
            <div style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '6px' }}>
              {dossier.ai_auto_explanation.headline}
            </div>
          )}
          <p style={{ margin: '0 0 8px 0', fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
            {dossier.ai_auto_explanation.plain_english}
          </p>
          {dossier.ai_auto_explanation.safety_advice && (
            <div style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-primary)' }}>
              Next step: {dossier.ai_auto_explanation.safety_advice}
            </div>
          )}
        </div>
      )}

      {/* 2. Explanation Level Selector (Simple / Normal / Technical) */}
      <ExplanationLevelSelector
        currentLevel={explanationLevel}
        onSelectLevel={(lvl) => setExplanationLevel(lvl)}
      />

      {/* 3. WHAT, WHY, and HOW Analysis */}
      <WhatWhyHowSection
        whatWhyHow={dossier.what_why_how}
        verdict={dossier.verdict}
        riskScore={dossier.risk_score}
      />

      {/* 4. Safe Page Content Inspector (Isolated SSRF Sandbox) */}
      <PageContentInspector
        scanId={scanReport?.id}
        url={scanReport?.url}
        initialInspection={dossier.page_inspection}
        onInspectionComplete={(newInspection) => {
          setDossier((prev) => ({
            ...prev,
            page_inspection: newInspection,
          }));
        }}
      />

      {/* 5. Systematic Risk & Evidence Explorer */}
      <RiskEvidenceExplorer
        evidenceItems={dossier.evidence_explorer}
        currentLevel={explanationLevel}
      />

      {/* 6. Interactive Contextual AI Explainer Chat */}
      <ContextualExplainerChat
        scanId={scanReport?.id}
        url={scanReport?.url}
        websiteName={dossier.identity?.website_name}
        initialSummary={dossier.what_why_how?.what?.summary}
      />
    </div>
  );
}

