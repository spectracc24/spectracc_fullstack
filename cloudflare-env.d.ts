interface CloudflareEnv {
  DB: D1Database; MEDIA: R2Bucket; ASSETS: Fetcher;
  AUTH_SECRET: string;          // encrypts TOTP secrets + keys IP hashing (Worker secret)
  AUTH_PEPPER: string;          // mixed into password hashes (Worker secret)
  TURNSTILE_SECRET: string;     // Worker secret
  TURNSTILE_SITE_KEY: string;   // public, read at runtime
  SITE_URL?: string;            // public https address of the site, e.g. https://example.org (sitemap, canonical base)
  MEDIA_BASE_URL?: string;      // optional R2 custom domain, e.g. https://media.example.org
  TURNSTILE_VERIFY_URL?: string; // development/test only: points the verifier at a mock server
}
