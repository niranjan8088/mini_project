import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { HiExclamation, HiShieldCheck, HiEye, HiFingerPrint } from 'react-icons/hi';

const MONITORED_BRANDS = [
  { name: 'PayPal', domain: 'paypal.com', patterns: ['paypal', 'paypa1', 'pay-pal', 'paypol', 'paypaI'] },
  { name: 'Google', domain: 'google.com', patterns: ['google', 'goog1e', 'g00gle', 'googel', 'gooogle'] },
  { name: 'Microsoft', domain: 'microsoft.com', patterns: ['microsoft', 'micros0ft', 'm1crosoft', 'micro-soft', 'msft-login'] },
  { name: 'Apple', domain: 'apple.com', patterns: ['apple', 'app1e', 'apple-id', 'appleid', 'icloud', 'ic1oud'] },
  { name: 'Amazon', domain: 'amazon.com', patterns: ['amazon', 'arnazon', 'amaz0n', 'amz-security', 'amazon-verify'] },
  { name: 'Netflix', domain: 'netflix.com', patterns: ['netflix', 'netfl1x', 'netf1ix', 'net-flix', 'netflix-verify'] },
  { name: 'Chase Bank', domain: 'chase.com', patterns: ['chase', 'chase-security', 'chase-online', 'chasebank'] },
  { name: 'Bank of America', domain: 'bankofamerica.com', patterns: ['bankofamerica', 'bofa', 'bofa-online', 'bankof-america'] },
  { name: 'Facebook / Meta', domain: 'facebook.com', patterns: ['facebook', 'faceb00k', 'face-book', 'meta-support'] },
  { name: 'Coinbase', domain: 'coinbase.com', patterns: ['coinbase', 'c0inbase', 'coin-base', 'coinbase-pro'] },
  { name: 'Binance', domain: 'binance.com', patterns: ['binance', 'binence', 'b1nance', 'binance-auth'] },
  { name: 'Steam', domain: 'steampowered.com', patterns: ['steamcommunity', 'steamcornmunity', 'steam-login', 'steampowered'] },
];

// Homoglyph substitutions
const HOMOGLYPH_MAP = {
  '1': 'l',
  '0': 'o',
  'vv': 'w',
  'rn': 'm',
  'cl': 'd',
  '5': 's',
  '3': 'e',
};

export default function XaiTyposquatDetector({ url }) {
  const analysis = useMemo(() => {
    if (!url) return null;

    let parsedHost = '';
    try {
      const cleanUrl = url.startsWith('http://') || url.startsWith('https://') ? url : `https://${url}`;
      const urlObj = new URL(cleanUrl);
      parsedHost = urlObj.hostname.toLowerCase();
    } catch (e) {
      parsedHost = url.toLowerCase().split('/')[0].split('?')[0];
    }

    // Check each monitored brand
    for (const brand of MONITORED_BRANDS) {
      // If exact legitimate domain, it's legitimate
      if (parsedHost === brand.domain || parsedHost.endsWith(`.${brand.domain}`)) {
        return {
          status: 'legitimate',
          brand: brand.name,
          matchedDomain: brand.domain,
          parsedHost,
          details: `Verified authoritative host for ${brand.name}.`,
        };
      }

      // Check pattern impersonation
      for (const pat of brand.patterns) {
        if (parsedHost.includes(pat)) {
          return {
            status: 'impersonation',
            brand: brand.name,
            matchedDomain: brand.domain,
            pattern: pat,
            parsedHost,
            details: `Detected visual mimicry of ${brand.name} within host '${parsedHost}' using deceptive pattern '${pat}'.`,
          };
        }
      }

      // Check homoglyph mapping
      let normalized = parsedHost;
      Object.entries(HOMOGLYPH_MAP).forEach(([k, v]) => {
        normalized = normalized.split(k).join(v);
      });

      const brandRoot = brand.domain.split('.')[0];
      if (normalized.includes(brandRoot) && !parsedHost.includes(brandRoot)) {
        return {
          status: 'homoglyph',
          brand: brand.name,
          matchedDomain: brand.domain,
          parsedHost,
          details: `Detected homoglyph character substitution (e.g. numbers or character pairs designed to resemble letters) imitating ${brand.name}.`,
        };
      }
    }

    return {
      status: 'none',
      parsedHost,
      details: 'No known high-profile brand impersonation signatures detected in hostname.',
    };
  }, [url]);

  if (!analysis) return null;

  const isImpersonating = analysis.status === 'impersonation' || analysis.status === 'homoglyph';
  const isLegitimate = analysis.status === 'legitimate';

  return (
    <div className="report-section cyber-card-glow" style={{ marginBottom: '24px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '20px' }}>🔍</span>
          <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '800' }}>
            Brand Impersonation & Typosquatting Lens
          </h3>
          <span className="badge" style={{
            background: isImpersonating ? 'rgba(239, 68, 68, 0.2)' : isLegitimate ? 'rgba(16, 185, 129, 0.2)' : 'var(--bg-elevated)',
            color: isImpersonating ? 'var(--accent-red)' : isLegitimate ? 'var(--accent-green)' : 'var(--text-muted)',
            fontWeight: '800'
          }}>
            {isImpersonating ? 'SPOOFING DETECTED' : isLegitimate ? 'OFFICIAL BRAND DOMAIN' : 'NO SPOOF SIGNATURE'}
          </span>
        </div>
      </div>

      <div style={{
        padding: '16px',
        background: isImpersonating ? 'rgba(244, 63, 94, 0.08)' : isLegitimate ? 'rgba(34, 197, 94, 0.08)' : 'var(--bg-elevated)',
        borderRadius: 'var(--radius-sm)',
        border: `1px solid ${isImpersonating ? 'rgba(244, 63, 94, 0.3)' : isLegitimate ? 'rgba(34, 197, 94, 0.3)' : 'var(--border-color)'}`
      }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
          <div style={{
            fontSize: '24px',
            color: isImpersonating ? 'var(--accent-red)' : isLegitimate ? 'var(--accent-green)' : 'var(--accent-cyan)'
          }}>
            {isImpersonating ? <HiExclamation /> : isLegitimate ? <HiShieldCheck /> : <HiFingerPrint />}
          </div>

          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '4px' }}>
              {isImpersonating ? `Targeted Impersonation: Imitating ${analysis.brand}` : isLegitimate ? `Verified Brand: ${analysis.brand}` : `Hostname Analysis: Clean Lexical Fingerprint`}
            </div>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: 0, lineHeight: '1.6' }}>
              {analysis.details}
            </p>

            {isImpersonating && (
              <div style={{ marginTop: '12px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <div style={{ padding: '6px 12px', background: 'var(--bg-card)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)', fontSize: '11px' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Target Brand: </span>
                  <strong style={{ color: 'var(--accent-green)' }}>{analysis.matchedDomain}</strong>
                </div>
                <div style={{ padding: '6px 12px', background: 'var(--bg-card)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--accent-red)', fontSize: '11px' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Spoofed Hostname: </span>
                  <strong className="font-mono" style={{ color: 'var(--accent-red)' }}>{analysis.parsedHost}</strong>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

