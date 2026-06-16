# Security & Privacy — Complete Reference

## 1. OWASP TOP 10

### 1. Broken Access Control
- Check authorization on every request
- Server-side enforcement (never trust client)
- Rate limit API endpoints
- CORS: restrict origins, methods, headers

### 2. Cryptographic Failures
- HTTPS everywhere (HSTS enabled)
- Hash passwords: bcrypt (cost 12+) or argon2id
- Never store secrets in code or config
- Encrypt sensitive data at rest

### 3. Injection
- Parameterized queries (SQL injection prevention)
- Input validation + sanitization
- Escape output (XSS prevention)
- Use ORM prepared statements

### 4. Insecure Design
- Threat modeling in planning phase
- Rate limiting on auth endpoints
- Security requirements in PRD
- Abuse case analysis

### 5. Security Misconfiguration
- Remove default credentials
- Disable unnecessary features
- Set secure HTTP headers
- Regular dependency updates

### 6. Vulnerable Components
- Regular `npm audit` / `pip audit`
- Dependabot / Renovate enabled
- Snyk or similar dependency scanning
- Lock file verification

### 7. Auth Failures
- MFA for admin accounts
- Account lockout after N failed attempts
- Secure password reset flow
- Session timeout and rotation

### 8. Data Integrity Failures
- CSRF tokens for state-changing requests
- Signed JWTs with short expiry
- Webhook signature verification
- Software supply chain security (SLSA)

### 9. Logging & Monitoring
- Log auth failures, access violations, errors
- Centralized logging (Sentry, DataDog, ELK)
- Alert on anomaly patterns
- Audit trail for sensitive operations

### 10. SSRF
- Validate and sanitize URLs
- Block internal IP ranges
- Use allowlists for external URLs
- Disable redirect following when not needed

---

## 2. SECURITY HEADERS

```
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
Cross-Origin-Embedder-Policy: require-corp
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Resource-Policy: same-origin
```

---

## 3. PRIVACY (GDPR COMPLIANCE)

### Required
- Cookie consent banner (opt-in for non-essential)
- Privacy policy page
- Data processing agreement (DPA)
- Right to access, rectification, erasure
- Data breach notification procedure

### Implementation
- Cookie consent: cookiebot, osano, or custom
- Analytics: anonymize IP, opt-out mechanism
- Forms: checkbox for marketing consent
- User data export/deletion API
- Privacy-friendly analytics (Plausible, Fathom, Umami)

---

## 4. API SECURITY

- API keys with least privilege
- Rate limiting per key/IP (50-100 req/min)
- Request signing for webhooks
- Input validation on every endpoint
- Pagination limits (max 100 per page)
- Disable detailed error messages in production
- CORS: specific origins, not wildcard
- API versioning for backward compatibility
