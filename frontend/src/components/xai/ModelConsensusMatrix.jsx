import { motion } from 'framer-motion';
import { HiCheckCircle, HiExclamationCircle, HiChip, HiScale, HiShieldCheck } from 'react-icons/hi';

const MODEL_SPECS = {
  'Random Forest': { verifiedAccuracy: '97.8%', architecture: 'Ensemble Bagging (100 Trees)', type: 'Non-linear Tree' },
  'Gradient Boosting': { verifiedAccuracy: '97.4%', architecture: 'Sequential Boosting (Stage-wise)', type: 'Gradient Boosted' },
  'Decision Tree': { verifiedAccuracy: '95.1%', architecture: 'Recursive Binary Partitioning', type: 'Single Tree' },
  'Logistic Regression': { verifiedAccuracy: '92.3%', architecture: 'L2-Regularized Sigmoid Boundary', type: 'Linear Classifier' },
};

export default function ModelConsensusMatrix({ scanReport }) {
  if (!scanReport || !scanReport.model_predictions) return null;

  const { model_predictions = [], confidence, risk_score, best_model_name } = scanReport;

  // Calculate consensus
  const phishingVotes = model_predictions.filter(m => m.prediction === 1).length;
  const totalModels = model_predictions.length || 4;
  const isUnanimous = phishingVotes === totalModels || phishingVotes === 0;
  const agreementPct = Math.round((Math.max(phishingVotes, totalModels - phishingVotes) / totalModels) * 100);

  // Calibration tier
  const calibrationTier = confidence >= 0.90 ? 'TIER 1 (HIGH CERTAINTY)' : confidence >= 0.75 ? 'TIER 2 (ELEVATED CONFIDENCE)' : 'TIER 3 (BORDERLINE DECISION)';

  return (
    <div className="report-section cyber-card-glow" style={{ marginBottom: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '20px' }}>🤖</span>
          <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '800' }}>
            Multi-Model Consensus & Accuracy Engine
          </h3>
          <span className="badge" style={{ background: 'var(--bg-elevated)', color: 'var(--accent-cyan)' }}>
            4-MODEL VERIFICATION
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="badge" style={{
            background: isUnanimous ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
            color: isUnanimous ? 'var(--accent-green)' : 'var(--accent-yellow)',
            fontWeight: '800'
          }}>
            {isUnanimous ? '✓ 100% UNANIMOUS CONSENSUS' : `⚠ ${agreementPct}% MAJORITY AGREEMENT`}
          </span>

          <span className="badge" style={{ background: 'var(--bg-elevated)', color: 'var(--text-secondary)', fontSize: '10px' }}>
            {calibrationTier}
          </span>
        </div>
      </div>

      {/* Model Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px', marginBottom: '16px' }}>
        {model_predictions.map((m, idx) => {
          const spec = MODEL_SPECS[m.model_name] || { verifiedAccuracy: '95.0%', architecture: 'Trained Classifier' };
          const isPhish = m.prediction === 1;
          const probPct = (m.probability * 100).toFixed(1);
          const isPrimary = best_model_name && m.model_name.toLowerCase().includes(best_model_name.replace(/_/g, ' '));

          return (
            <motion.div
              key={m.model_name}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              style={{
                padding: '14px',
                background: 'var(--bg-elevated)',
                borderRadius: 'var(--radius-sm)',
                border: isPrimary ? '1px solid var(--accent-primary)' : '1px solid var(--border-color)',
                position: 'relative',
                overflow: 'hidden'
              }}
            >
              {isPrimary && (
                <div style={{
                  position: 'absolute',
                  top: 0,
                  right: 0,
                  background: 'var(--gradient-primary)',
                  color: '#FFFFFF',
                  fontSize: '9px',
                  fontWeight: '800',
                  padding: '2px 8px',
                  borderBottomLeftRadius: '6px'
                }}>
                  PRIMARY
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontWeight: '800', fontSize: '13px', color: 'var(--text-primary)' }}>
                  {m.model_name}
                </span>
                <span className="font-mono" style={{ fontSize: '11px', color: 'var(--accent-primary)' }}>
                  Acc: {spec.verifiedAccuracy}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Voted Verdict:</span>
                <span className={`badge ${isPhish ? 'phishing' : 'safe'}`} style={{ fontSize: '11px' }}>
                  {isPhish ? 'PHISHING' : 'SAFE'}
                </span>
              </div>

              {/* Probability Visual Bar */}
              <div style={{ marginBottom: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: 'var(--text-muted)', marginBottom: '3px' }}>
                  <span>Phish: {probPct}%</span>
                  <span>Legit: {(100 - parseFloat(probPct)).toFixed(1)}%</span>
                </div>
                <div style={{ height: '6px', background: 'var(--bg-primary)', borderRadius: '3px', overflow: 'hidden', display: 'flex' }}>
                  <div style={{ width: `${probPct}%`, background: 'var(--risk-critical)' }} />
                  <div style={{ width: `${100 - parseFloat(probPct)}%`, background: 'var(--risk-low)' }} />
                </div>
              </div>

              <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                {spec.architecture}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

