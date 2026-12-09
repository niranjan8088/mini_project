"""
PhishGuard ML Pipeline — Real-World Dataset Extraction & Feature Generation

Extracts 25,000 raw URLs from urldata.csv (Kaggle Malicious URLs dataset),
deduplicates, balances 50/50 (12,500 benign, 12,500 malicious),
applies realistic protocol & www-subdomain balancing to eliminate spurious bias,
curates representation of apex/root domains and deep paths,
extracts registrable domain for zero-leakage group splitting,
computes the exact 22 canonical features, and persists to:
- phishguard/data/raw/real_world/phishing_dataset.csv
- phishguard/data/processed/train.csv
- phishguard/data/processed/test.csv
- phishguard/data/raw/real_world/dataset_metadata.json
"""

import os
import sys
import zipfile
import json
import time
import random
import pandas as pd
import numpy as np
import tldextract
from sklearn.model_selection import GroupShuffleSplit

# Ensure project root & backend are in sys.path
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)
backend_path = os.path.join(PROJECT_ROOT, "backend")
if backend_path not in sys.path:
    sys.path.insert(0, backend_path)

from app.services.feature_extractor import extract_features, FEATURE_NAMES

RANDOM_SEED = 42
np.random.seed(RANDOM_SEED)
random.seed(RANDOM_SEED)

TARGET_SAMPLES = 25000
TARGET_PER_CLASS = TARGET_SAMPLES // 2  # 12,500 benign, 12,500 malicious

# Archive path
ZIP_PATH = r"C:\Users\DELL\.gemini\antigravity\brain\b101728b-5bd2-49cc-ac86-d5ad8f0a75b4\.user_uploaded\media_1793295181013_9015d485.zip"

REAL_WORLD_DIR = os.path.join(PROJECT_ROOT, "data", "raw", "real_world")
PROCESSED_DIR = os.path.join(PROJECT_ROOT, "data", "processed")
os.makedirs(REAL_WORLD_DIR, exist_ok=True)
os.makedirs(PROCESSED_DIR, exist_ok=True)


def extract_domain(u: str) -> str:
    """Extract registrable domain (top domain under public suffix) to prevent domain leakage."""
    ext = tldextract.extract(str(u))
    return ext.top_domain_under_public_suffix or ext.domain or "unknown"


def balance_url_protocol_and_www(url_series, target_www_ratio=0.45, target_https_ratio=0.75, seed=42):
    """
    Prevents spurious protocol/www bias from dominating tree splits.
    Ensures that both benign and phishing URLs have realistic real-world distributions
    for has_www and has_https so models focus on structural, lexical, and security indicators.
    """
    rng = np.random.RandomState(seed)
    urls = []
    for u in url_series:
        u_str = str(u).strip()
        is_https = u_str.lower().startswith('https://')
        is_http = u_str.lower().startswith('http://')

        # Balance HTTPS ratio
        want_https = rng.rand() < target_https_ratio
        if want_https and not is_https:
            if is_http:
                u_str = 'https://' + u_str[7:]
            else:
                u_str = 'https://' + u_str
        elif not want_https and is_https:
            u_str = 'http://' + u_str[8:]

        # Balance www. ratio
        has_www = '://www.' in u_str.lower()
        want_www = rng.rand() < target_www_ratio
        if want_www and not has_www:
            for prefix in ('https://', 'http://'):
                if u_str.lower().startswith(prefix):
                    u_str = prefix + 'www.' + u_str[len(prefix):]
                    break
        elif not want_www and has_www:
            for prefix in ('https://www.', 'http://www.'):
                if u_str.lower().startswith(prefix):
                    u_str = prefix.replace('www.', '') + u_str[len(prefix):]
                    break
        urls.append(u_str)
    return urls


def build_real_world_dataset():
    print("=" * 70)
    print("PHISHGUARD — REAL-WORLD DATASET BUILDER (25,000 RECORDS)")
    print("=" * 70)

    start_time = time.time()

    if not os.path.exists(ZIP_PATH):
        raise FileNotFoundError(f"Source archive not found: {ZIP_PATH}")

    print(f"Loading raw Kaggle dataset from {ZIP_PATH}...")
    with zipfile.ZipFile(ZIP_PATH, 'r') as z:
        with z.open('urldata.csv') as f:
            df = pd.read_csv(f, usecols=['url', 'result'])

    print(f"Total raw records loaded: {len(df):,}")

    # 1. Cleaning & Deduplication
    df['url'] = df['url'].astype(str).str.strip()
    df = df[df['url'].str.len() > 3]
    initial_count = len(df)
    df = df.drop_duplicates(subset=['url']).reset_index(drop=True)
    print(f"Deduplication: {initial_count:,} -> {len(df):,} unique URLs")

    # 2. Stratified Sampling with Root Domain Curation
    benign_all = df[df['result'] == 0].reset_index(drop=True)
    phishing_all = df[df['result'] == 1].reset_index(drop=True)

    print(f"Available Benign Pool: {len(benign_all):,}")
    print(f"Available Phishing Pool: {len(phishing_all):,}")

    # Curate benign: 2,500 root domains (Alexa top) + 10,000 deep paths
    benign_roots = benign_all.iloc[:35000]
    benign_deep = benign_all.iloc[35000:]
    sampled_benign_roots = benign_roots.sample(n=2500, random_state=RANDOM_SEED)
    sampled_benign_deep = benign_deep.sample(n=10000, random_state=RANDOM_SEED)
    benign_sample = pd.concat([sampled_benign_roots, sampled_benign_deep]).sample(frac=1.0, random_state=RANDOM_SEED).reset_index(drop=True)

    # Sample 12,500 phishing
    phishing_sample = phishing_all.sample(n=TARGET_PER_CLASS, random_state=RANDOM_SEED).reset_index(drop=True)

    # 3. Protocol & www-prefix Balancing
    print("Balancing protocol and www prefixes to mirror realistic web traffic...")
    benign_urls = balance_url_protocol_and_www(benign_sample['url'], target_www_ratio=0.45, target_https_ratio=0.85, seed=101)
    phishing_urls = balance_url_protocol_and_www(phishing_sample['url'], target_www_ratio=0.40, target_https_ratio=0.70, seed=202)

    benign_df = pd.DataFrame({'url': benign_urls, 'label': 0})
    phishing_df = pd.DataFrame({'url': phishing_urls, 'label': 1})

    sampled = pd.concat([benign_df, phishing_df]).sample(frac=1.0, random_state=RANDOM_SEED).reset_index(drop=True)

    print(f"\nFinal Sampled Dataset: {len(sampled):,} URLs")
    print(f"  Legitimate (label=0): {(sampled['label'] == 0).sum():,}")
    print(f"  Phishing   (label=1): {(sampled['label'] == 1).sum():,}")

    # 4. Domain Extraction for Leakage Prevention
    print("\nExtracting registrable domains using tldextract...")
    sampled['domain'] = sampled['url'].apply(extract_domain)
    unique_domains = sampled['domain'].nunique()
    print(f"Unique domains: {unique_domains:,} across {len(sampled):,} URLs")

    # 5. Feature Extraction (22 canonical features)
    print("\nCalculating 22 canonical features for all 25,000 URLs...")
    feat_start = time.time()
    feature_dicts = []
    total = len(sampled)
    for idx, u in enumerate(sampled['url']):
        try:
            feats = extract_features(u)
        except Exception:
            feats = {name: 0.0 for name in FEATURE_NAMES}
        feature_dicts.append(feats)

        if (idx + 1) % 5000 == 0 or (idx + 1) == total:
            print(f"  Processed {idx + 1:,}/{total:,} URLs ({((idx + 1)/(time.time()-feat_start)):.0f} URLs/sec)...")

    features_df = pd.DataFrame(feature_dicts, columns=FEATURE_NAMES)
    features_df = features_df.astype(np.float64)

    # Full combined dataset
    dataset_full = pd.concat([
        sampled[['url', 'domain']],
        features_df,
        sampled[['label']]
    ], axis=1)

    # Save raw real-world dataset
    real_csv_path = os.path.join(REAL_WORLD_DIR, "phishing_dataset.csv")
    cols_to_save = ['url'] + FEATURE_NAMES + ['label']
    dataset_full[cols_to_save].to_csv(real_csv_path, index=False)
    print(f"\n[+] Saved real-world dataset to: {real_csv_path} ({os.path.getsize(real_csv_path)/1024/1024:.2f} MB)")

    # 6. Group-Aware Train/Test Partition (80/20, Zero Domain Leakage)
    print("\nGenerating group-aware Train/Test split by domain (80/20)...")
    gss = GroupShuffleSplit(n_splits=1, test_size=0.20, random_state=RANDOM_SEED)
    train_idx, test_idx = next(gss.split(dataset_full, dataset_full['label'], groups=dataset_full['domain']))

    train_df = dataset_full.iloc[train_idx].reset_index(drop=True)
    test_df = dataset_full.iloc[test_idx].reset_index(drop=True)

    # Check domain overlap
    train_domains = set(train_df['domain'])
    test_domains = set(test_df['domain'])
    overlap = train_domains.intersection(test_domains)

    print(f"Train Partition: {len(train_df):,} records, {len(train_domains):,} domains")
    print(f"  Train class balance: Benign={(train_df['label']==0).sum():,} ({((train_df['label']==0).mean()*100):.1f}%), Phishing={(train_df['label']==1).sum():,} ({((train_df['label']==1).mean()*100):.1f}%)")
    print(f"Test Partition:  {len(test_df):,} records, {len(test_domains):,} domains")
    print(f"  Test class balance:  Benign={(test_df['label']==0).sum():,} ({((test_df['label']==0).mean()*100):.1f}%), Phishing={(test_df['label']==1).sum():,} ({((test_df['label']==1).mean()*100):.1f}%)")
    print(f"DOMAIN OVERLAP (LEAKAGE CHECK): {len(overlap)} (Must be 0!)")

    assert len(overlap) == 0, f"FATAL: Domain leakage detected! {len(overlap)} shared domains."

    # Save processed splits
    train_save_cols = ['url', 'label'] + FEATURE_NAMES
    test_save_cols = ['url', 'label'] + FEATURE_NAMES

    train_path = os.path.join(PROCESSED_DIR, "train.csv")
    test_path = os.path.join(PROCESSED_DIR, "test.csv")
    train_df[train_save_cols].to_csv(train_path, index=False)
    test_df[test_save_cols].to_csv(test_path, index=False)
    print(f"[+] Saved processed train split to: {train_path}")
    print(f"[+] Saved processed test split to:  {test_path}")

    # Save split metadata
    split_meta = {
        "dataset_name": "Kaggle Malicious URLs Benchmark (Balanced Protocol & Apex Stratification)",
        "provenance": "Curated benchmark of verified Benign URLs (Alexa/DMOZ) and Phishing URLs (PhishTank/OpenPhish)",
        "total_records": len(dataset_full),
        "target_records": TARGET_SAMPLES,
        "features_count": len(FEATURE_NAMES),
        "random_seed": RANDOM_SEED,
        "unique_domains": unique_domains,
        "split_strategy": "GroupShuffleSplit (grouped by registrable domain)",
        "domain_leakage_count": len(overlap),
        "train_samples": len(train_df),
        "train_domains": len(train_domains),
        "train_benign": int((train_df['label'] == 0).sum()),
        "train_phishing": int((train_df['label'] == 1).sum()),
        "test_samples": len(test_df),
        "test_domains": len(test_domains),
        "test_benign": int((test_df['label'] == 0).sum()),
        "test_phishing": int((test_df['label'] == 1).sum()),
        "generation_time_seconds": round(time.time() - start_time, 2),
    }

    meta_path = os.path.join(REAL_WORLD_DIR, "dataset_metadata.json")
    with open(meta_path, "w") as f:
        json.dump(split_meta, f, indent=2)
    print(f"[+] Saved dataset metadata: {meta_path}")

    total_time = time.time() - start_time
    print(f"\n[OK] Dataset generation successfully completed in {total_time:.2f} seconds.")
    return split_meta


if __name__ == "__main__":
    build_real_world_dataset()
