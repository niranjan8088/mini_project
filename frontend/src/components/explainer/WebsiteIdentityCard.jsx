import React from 'react';
import { HiShieldCheck, HiExclamation, HiGlobeAlt, HiLockClosed, HiLockOpen, HiInformationCircle } from 'react-icons/hi';

export default function WebsiteIdentityCard({ identity }) {
  if (!identity) return null;

  const isVerified = identity.verification_status === 'VERIFIED';
  const isInferred = identity.verification_status === 'INFERRED';
  const isUnknown = identity.verification_status === 'UNKNOWN';

  const badgeStyle = isVerified
    ? { background: 'rgba(16, 185, 129, 0.15)', color: 'var(--accent-green)', border: '1px solid var(--accent-green)' }
    : isInferred
    ? { background: 'rgba(59, 130, 246, 0.15)', color: 'var(--accent-blue)', border: '1px solid var(--accent-blue)' }
    : { background: 'rgba(148, 163, 184, 0.15)', color: 'var(--text-secondary)', border: '1px solid var(--border-color)' };

  return (
    <div
      style={{
        background: 'var(--gradient-card)',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius-lg)',
        padding: '24px',
        marginBottom: '24px',
        boxShadow: 'var(--shadow-md)',
      }}
    >
      {/* Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(6, 182, 212, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '22px',
              color: 'var(--accent-cyan)',
              border: '1px solid rgba(6, 182, 212, 0.3)',
            }}
          >
            <HiGlobeAlt />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h2 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
                {identity.website_name}
              </h2>
              <span
                style={{
                  ...badgeStyle,
                  fontSize: '10px',
                  fontWeight: '800',
                  padding: '2px 8px',
                  borderRadius: '12px',
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                }}
              >
                {identity.verification_status} IDENTITY
              </span>
            </div>
            <p style={{ margin: '2px 0 0 0', fontSize: '13px', color: 'var(--text-secondary)' }}>
              {identity.summary_sentence}
            </p>
          </div>
        </div>

        {/* Protocol Badge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: '700', padding: '6px 12px', borderRadius: 'var(--radius-sm)', background: identity.is_https ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', color: identity.is_https ? 'var(--accent-green)' : 'var(--accent-red)', border: `1px solid ${identity.is_https ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}` }}>
          {identity.is_https ? <HiLockClosed /> : <HiLockOpen />}
          <span>{identity.is_https ? 'HTTPS Encrypted' : 'Unencrypted HTTP'}</span>
        </div>
      </div>

      {/* Impersonation Warning Banner (If detected) */}
      {identity.impersonation?.detected && (
        <div
          style={{
            background: 'rgba(239, 68, 68, 0.12)',
            border: '1px solid var(--accent-red)',
            borderRadius: 'var(--radius-md)',
            padding: '14px 16px',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '10px',
          }}
        >
          <HiExclamation style={{ color: 'var(--accent-red)', fontSize: '22px', flexShrink: 0, marginTop: '2px' }} />
          <div>
            <strong style={{ color: 'var(--accent-red)', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              🚨 Potential Brand Impersonation / Deceptive Lookalike Detected
            </strong>
            <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: 'var(--text-primary)', lineHeight: '1.5' }}>
              This URL references <strong>{identity.impersonation.target}</strong>, but the actual destination domain is{' '}
              <strong style={{ color: 'var(--accent-yellow)' }}>{identity.registrable_domain}</strong>.
            </p>
            {identity.impersonation.evidence?.map((ev, i) => (
              <p key={i} style={{ margin: '2px 0 0 0', fontSize: '11px', color: 'var(--text-secondary)' }}>
                • {ev}
              </p>
            ))}
          </div>
        </div>
      )}

      {/* Identity Meta Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '12px',
          padding: '14px',
          background: 'var(--bg-secondary)',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-color)',
        }}
      >
        <div>
          <span style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: '700', letterSpacing: '0.05em' }}>
            Domain Name
          </span>
          <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--accent-cyan)', fontFamily: 'monospace', marginTop: '2px' }}>
            {identity.registrable_domain}
          </div>
        </div>

        <div>
          <span style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: '700', letterSpacing: '0.05em' }}>
            Category / Classification
          </span>
          <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', marginTop: '2px' }}>
            {identity.category}
          </div>
        </div>

        <div>
          <span style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: '700', letterSpacing: '0.05em' }}>
            Subdomain Structure
          </span>
          <div style={{ fontSize: '13px', fontWeight: '600', color: identity.subdomain ? 'var(--accent-yellow)' : 'var(--text-secondary)', fontFamily: 'monospace', marginTop: '2px' }}>
            {identity.subdomain ? `${identity.subdomain} (Active Subdomain)` : 'None (Root Apex Domain)'}
          </div>
        </div>

        <div>
          <span style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: '700', letterSpacing: '0.05em' }}>
            Operating Entity
          </span>
          <div style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-primary)', marginTop: '2px' }}>
            {identity.organization}
          </div>
        </div>
      </div>
    </div>
  );
}
