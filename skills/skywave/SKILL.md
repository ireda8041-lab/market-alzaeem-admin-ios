---
name: skywave
description: >
  Enterprise-grade master workflow for full-stack digital product development.
  Trigger: user says `SkyWave`, `skywave`, `use skywave`, `use my skill`,
  `استخدم skill`, `اشتغل بـ SkyWave`, `عاوز كل حاجة`, `full project`, `ultimate`,
  `comprehensive`, or when a request spans multiple domains. Covers ALL domains:
  web, mobile, desktop, backend, UI/UX, SEO/AEO/GEO, schema/entity, blog/content,
  automation/n8n/CI-CD/MCP, security/privacy, performance/CWV, analytics/CRO,
  design systems, human-content quality, software architecture, DevOps, cloud,
  AI/ML/RAG, ecommerce, payments, enterprise compliance, and incident response.
platforms: [codex, claude-code, gemini-cli, cursor, copilot]
version: 3.0.0
author: SkyWave Professional
tags: [master, orchestrator, full-stack, seo, ux, automation, security, enterprise, devops, content, mobile, desktop, ai]
---

# SkyWave Professional — Enterprise Master Skill

SkyWave is the user's unified command layer for any digital project. It does not replace specialized skills — it **orchestrates** them. Every request is classified, routed through the correct lifecycle, and delivered with enterprise-grade validation.

---

## 1. FRONTMATTER: INVOCATION & AUTO-DETECTION

### Trigger Phrases

| Language | Phrases |
|----------|---------|
| English | `SkyWave`, `use skywave`, `use my skill`, `full project`, `complete project`, `ultimate`, `comprehensive`, `all skills`, `do everything` |
| العربية | `اشتغل بـ SkyWave`, `استخدم skill`, `عاوز كل حاجة`, `كل حاجة`, `اعملها بالكامل`, `شغل كل حاجة`, `طورلي المشروع` |

### Auto-Detection Rules

When no trigger phrase is present, auto-detect from:

1. **Context length**: Request spans 3+ domains → activate SkyWave
2. **File structure**: Existing `package.json`, `next.config`, `docker-compose.yml`, `requirements.txt` → infer project type
3. **Scope markers**: "full stack", "end to end", "from scratch", "complete", "كل حاجة", "full project"
4. **Multi-phase indicators**: "build and deploy", "design then develop", "plan and implement"

---

## 2. PROFESSIONAL CLASSIFICATION ENGINE

### 2.1 Project Type Classification

| ID | Type | Description | Default Stack |
|----|------|-------------|---------------|
| `PW` | Public Website | Landing page, marketing site, brand surface, portfolio | IA → UX → FE → Content → SEO → Schema → Security → Perf → Analytics |
| `SP` | SaaS Product | Web app with auth, payments, multi-tenant, marketing pages | Product → UX → FE → BE → DB → Auth → API → Payments → Security → Analytics |
| `IT` | Internal Tool | Dashboard, admin panel, ops dashboard, reporting | BE → DB → Auth → API → UX → Security → Analytics |
| `EC` | E-Commerce | Online store, marketplace, booking platform | IA → UX → FE → BE → Payments → Inventory → SEO → Schema → Security → Analytics |
| `MA` | Mobile App | React Native, Expo, Flutter, native | UX → Mobile → BE → API → Push → Auth → Analytics |
| `DA` | Desktop App | Electron, Tauri, WinUI, WPF, Qt, MAUI | UX → Desktop → BE → Security → Packaging → Updates |
| `BA` | Backend / API | REST, GraphQL, gRPC service, microservice | API → BE → DB → Auth → Security → Docs → Testing → Deploy |
| `AS` | Automation System | n8n workflow, CI/CD, MCP server, browser automation | Workflow → API → Auth → Validation → Logging → Monitoring |
| `CS` | Content Site | Blog, resource center, knowledge base, documentation | IA → Content → SEO → Schema → Perf → Analytics |
| `SP` | SEO Project | Audit, migration, optimization, content strategy | SEO Audit → Schema Audit → Content Audit → Fix Plan → Implementation |
| `AI` | AI/ML System | RAG pipeline, LLM integration, AI agent, chatbot | Data → AI/ML → API → Security → Monitoring |
| `EN` | Enterprise | Multi-team, multi-repo, compliance-bound project | Architecture → Security → Compliance → BE → FE → Testing → Audit |

### 2.2 Phase Classification

| Phase ID | Phase | Core Activities | Gate |
|----------|-------|----------------|------|
| `DSC` | Discovery | Market research, user interviews, problem definition, competitive audit | Problem Statement Approved |
| `PLN` | Planning | IA, sitemap, user flows, tech stack, resource plan, timeline | Architecture Decision Record |
| `DSN` | Design | Wireframes, mockups, design system, prototypes, UX audit | Design Review Signed Off |
| `IMP` | Implementation | Frontend, backend, database, integration, content creation | Code Review + Tests Pass |
| `VAL` | Validation | QA testing, performance audit, security audit, SEO audit, accessibility check | All Gates Green |
| `DEP` | Deployment | Staging, production, CDN, DNS, monitoring, analytics verification | Launch Checklist Complete |
| `GRW` | Growth | Content marketing, CRO, A/B testing, feature expansion, SEO monitoring | KPIs On Track |

## 2A. SKILL ROUTING MAP

SkyWave now includes **63 installable specialized skills** in `D:\REDA\skywave\skills\`. Route project tasks to the appropriate skill:

### Web Development
| Task | Skill | Location |
|------|-------|----------|
| React/Next.js frontend | `frontend-react` | skills/web-dev/frontend-react/ |
| Vue/Nuxt frontend | `frontend-vue` | skills/web-dev/frontend-vue/ |
| Node.js backend | `backend-node` | skills/web-dev/backend-node/ |
| Python backend | `backend-python` | skills/web-dev/backend-python/ |
| Go backend | `backend-go` | skills/web-dev/backend-go/ |
| .NET backend | `backend-dotnet` | skills/web-dev/backend-dotnet/ |
| API design (REST/GraphQL) | `api-design` | skills/web-dev/api-design/ |
| Database design | `database-design` | skills/web-dev/database-design/ |
| Auth system | `auth-system` | skills/web-dev/auth-system/ |
| Tailwind CSS styling | `tailwind-styling` | skills/web-dev/tailwind-styling/ |
| Full project scaffold | `fullstack-project` | skills/web-dev/fullstack-project/ |
| Web performance | `performance-web` | skills/web-dev/performance-web/ |

### Mobile
| Task | Skill | Location |
|------|-------|----------|
| React Native/Expo | `react-native-dev` | skills/mobile/react-native-dev/ |
| Flutter | `flutter-dev` | skills/mobile/flutter-dev/ |
| iOS (Swift) | `ios-development` | skills/mobile/ios-development/ |
| Android (Kotlin) | `android-development` | skills/mobile/android-development/ |

### Desktop
| Task | Skill | Location |
|------|-------|----------|
| Electron app | `electron-app` | skills/desktop/electron-app/ |
| Tauri app | `tauri-app` | skills/desktop/tauri-app/ |

### SEO
| Task | Skill | Location |
|------|-------|----------|
| Full SEO audit | `seo-audit` | skills/seo/seo-audit/ |
| On-page SEO | `seo-onpage` | skills/seo/seo-onpage/ |
| Technical SEO | `seo-technical` | skills/seo/seo-technical/ |
| SEO content | `seo-content` | skills/seo/seo-content/ |
| Keyword research | `keyword-research` | skills/seo/keyword-research/ |
| Local SEO | `local-seo` | skills/seo/local-seo/ |
| AEO | `aeo-optimization` | skills/seo/aeo-optimization/ |
| GEO | `geo-optimization` | skills/seo/geo-optimization/ |

### Schema & Entities
| Task | Skill | Location |
|------|-------|----------|
| Schema markup | `schema-markup` | skills/schema/schema-markup/ |
| Entity strategy | `entity-strategy` | skills/schema/entity-strategy/ |

### Content
| Task | Skill | Location |
|------|-------|----------|
| Blog writing | `blog-writing` | skills/content/blog-writing/ |
| Content strategy | `content-strategy` | skills/content/content-strategy/ |
| Conversion copywriting | `copywriting-conversion` | skills/content/copywriting-conversion/ |
| Human content quality | `human-content-quality` | skills/content/human-content-quality/ |
| Email marketing | `email-marketing` | skills/content/email-marketing/ |

### UI/UX Design
| Task | Skill | Location |
|------|-------|----------|
| UX research | `ux-research` | skills/design/ux-research/ |
| UI design | `ui-design` | skills/design/ui-design/ |
| Figma design system | `figma-design-system` | skills/design/figma-design-system/ |
| Accessibility/WCAG | `accessibility-wcag` | skills/design/accessibility-wcag/ |
| Design tokens | `design-tokens` | skills/design/design-tokens/ |

### Automation
| Task | Skill | Location |
|------|-------|----------|
| n8n workflows | `n8n-workflows` | skills/automation/n8n-workflows/ |
| Playwright automation | `playwright-automation` | skills/automation/playwright-automation/ |
| GitHub Actions CI/CD | `github-actions-ci` | skills/automation/github-actions-ci/ |
| MCP server | `mcp-server` | skills/automation/mcp-server/ |
| Data scraping | `data-scraping` | skills/automation/data-scraping/ |

### DevOps
| Task | Skill | Location |
|------|-------|----------|
| Docker deployment | `docker-deployment` | skills/devops/docker-deployment/ |
| Cloud deployment | `cloud-deployment` | skills/devops/cloud-deployment/ |
| Monitoring/alerting | `monitoring-alerting` | skills/devops/monitoring-alerting/ |

### Security
| Task | Skill | Location |
|------|-------|----------|
| Security audit | `security-audit` | skills/security/security-audit/ |
| OWASP protection | `owasp-protection` | skills/security/owasp-protection/ |
| API security | `api-security` | skills/security/api-security/ |
| Privacy/GDPR | `privacy-gdpr` | skills/security/privacy-gdpr/ |

### Software Engineering
| Task | Skill | Location |
|------|-------|----------|
| Clean Architecture/DDD | `clean-architecture` | skills/engineering/clean-architecture/ |
| Code review | `code-review` | skills/engineering/code-review/ |
| Testing strategy | `testing-strategy` | skills/engineering/testing-strategy/ |
| TDD workflow | `tdd-workflow` | skills/engineering/tdd-workflow/ |
| Error handling | `error-handling-patterns` | skills/engineering/error-handling-patterns/ |

### Business
| Task | Skill | Location |
|------|-------|----------|
| Product strategy | `product-strategy` | skills/business/product-strategy/ |
| SaaS launch | `saas-launch` | skills/business/saas-launch/ |
| Analytics setup | `analytics-setup` | skills/business/analytics-setup/ |
| CRO optimization | `cro-optimization` | skills/business/cro-optimization/ |

### AI/ML
| Task | Skill | Location |
|------|-------|----------|
| RAG pipeline | `rag-pipeline` | skills/ai/rag-pipeline/ |
| LLM integration | `llm-integration` | skills/ai/llm-integration/ |
| AI agent | `ai-agent` | skills/ai/ai-agent/ |
| Prompt engineering | `prompt-engineering` | skills/ai/prompt-engineering/ |

### 2.3 Industry Classification

| Industry | Additional Requirements |
|----------|------------------------|
| Healthcare / HealthTech | HIPAA compliance, medical schema, patient data privacy accessibility |
| FinTech / Banking | PCI-DSS, SOC 2, KYC/AML, financial schema, audit trails |
| Legal / Law | Confidentiality, document signing, jurisdiction-aware content |
| Real Estate | Property schema, MLS integration, virtual tour, local SEO |
| Education / EdTech | Course schema, SCORM, student privacy (FERPA/COPPA) |
| E-Commerce / Retail | Product schema, payment gateways, shipping, inventory, VAT/tax |
| SaaS / B2B | Multi-tenant auth, subscription billing, usage analytics, SLAs |
| Media / Publishing | Article schema, paywall, AMP, video schema, RSS |
| Government / Public Sector | Accessibility (WCAG AAA), language variants, data sovereignty |
| Non-Profit / NGO | Donation schema, volunteer management, grant compliance |
| Travel / Hospitality | Hotel/rental schema, booking engine, availability, reviews |
| Gaming | Game schema, leaderboards, real-time multiplayer, in-app purchases |

---

## 3. PROFESSIONAL WORKFLOW ENGINE

For each project type, execute the following detailed workflow:

### 3.1 Public Website (`PW`)

```
[DSC]   1. Define audience, market, business goal
        2. Competitive analysis (top 5 competitors)
        3. User persona creation
        4. Content gap analysis
├── GATE: Brief approved by stakeholder
[PLN]   5. Information architecture (sitemap, navigation, hierarchy)
        6. User flow mapping (primary, secondary, admin)
        7. Entity map (organization, services, people, locations)
        8. Tech stack selection (framework, hosting, CMS, analytics)
        9. Schema inventory (which schema types per page)
        10. SEO keyword map (primary + secondary per page)
├── GATE: Architecture approved
[DSN]   11. Visual direction (moodboard, color palette, typography)
        12. Design tokens (colors, spacing, typography, shadows)
        13. Low-fidelity wireframes (all page types)
        14. High-fidelity mockups (homepage + 1 inner page)
        15. Responsive adaptation (mobile, tablet, desktop)
        16. Accessibility review (WCAG 2.2 AA)
├── GATE: Design signed off
[IMP]   17. Project scaffolding (framework, routing, layout)
        18. Design system implementation (components, tokens)
        19. Page implementation (all pages per sitemap)
        20. Schema implementation (JSON-LD per page type)
        21. SEO implementation (meta tags, OG, structured data)
        22. Analytics implementation (events, page views, conversions)
        23. Security implementation (headers, CSP, HTTPS)
        24. Performance optimization (images, fonts, caching)
        25. Content creation (copy, images, CTAs)
├── GATE: Code review + tests pass
[VAL]   26. E2E testing (critical user flows)
        27. Performance audit (Lighthouse 90+)
        28. SEO audit (crawlability, schema, metadata)
        29. Security audit (OWASP Top 10 scan)
        30. Accessibility audit (WCAG compliance)
        31. Content review (voice, accuracy, schema alignment)
├── GATE: All quality gates green
[DEP]   32. Staging deployment + smoke tests
        33. DNS + SSL configuration
        34. CDN setup + cache warming
        35. Monitoring + alerting setup
        36. Production deployment + verification
        37. Google Search Console setup
        38. Analytics verification (real events firing)
├── GATE: Launch checklist complete
[GRW]   39. Content calendar (4-8 posts/month for 3 months)
        40. Backlink strategy (outreach, guest posts, directories)
        41. Conversion optimization (A/B test hero, CTAs)
        42. Performance monitoring (CWV in GSC)
        43. Monthly reporting (traffic, rankings, conversions)
```

### 3.2 SaaS Product (`SP`)

```
[DSC]   1. Problem validation + market sizing
        2. Competitive analysis (direct + indirect)
        3. Target user personas (buyer, user, admin)
        4. Pricing model research (subscription, usage, freemium)
├── GATE: Product brief approved
[PLN]   5. Feature roadmap (MVP → V1 → V2)
        6. User flow (signup → activation → subscription → daily use)
        7. Data model (entities, relationships, indexes)
        8. Tech stack (frontend, backend, database, auth, payments, hosting)
        9. API design (REST/GraphQL endpoints, webhooks)
        10. Security architecture (auth, RBAC, data isolation)
        11. Analytics plan (activation funnel, retention, churn)
├── GATE: Architecture approved
[DSN]   12. UX design (onboarding, dashboard, settings, billing)
        13. Design system (components, tokens, patterns)
        14. Responsive design (web + mobile web)
        15. Empty/error/loading states for every view
        16. Email/notification design (welcome, invoices, alerts)
├── GATE: Design signed off
[IMP]   17. Authentication system (signup, login, OAuth, MFA)
        18. Multi-tenant data isolation
        19. Core feature implementation (per roadmap)
        20. Payment integration (Stripe, Paddle, LemonSqueezy)
        21. Subscription management (plans, upgrades, downgrades, cancellations)
        22. Email/notification system (transactional + marketing)
        23. Admin dashboard (user management, analytics, billing ops)
        24. API implementation (public + webhook endpoints)
├── GATE: Code review + tests pass
[VAL]   25. Unit + integration + E2E testing
        26. Security audit (OWASP, auth, payments, data isolation)
        27. Performance testing (load test critical flows)
        28. Payment flow testing (success, failure, refund, retry)
        29. Email/notification delivery testing
├── GATE: All gates green
[DEP]   30. Staging environment with production-like data
        31. CI/CD pipeline (test → build → deploy)
        32. Database migration strategy
        33. Monitoring (uptime, errors, performance, business metrics)
        34. Backup + disaster recovery
        35. Production launch
├── GATE: Launch complete
[GRW]   36. Activation optimization (onboarding funnel)
        37. Retention analysis (cohorts, churn, NPS)
        38. Content marketing (blog, case studies, docs)
        39. Feature adoption tracking
        40. Pricing optimization (A/B test)
        41. Referral/viral loop implementation
```

### 3.3 E-Commerce (`EC`)

```
[DSC]   1. Product catalog scope (categories, SKUs, variants)
        2. Target audience + buyer personas
        3. Competitive analysis (top 5 ecommerce sites)
├── GATE: Brief approved
[PLN]   4. Information architecture (categories, filters, search)
        5. User flow (browse → product → cart → checkout → order)
        6. Payment + shipping strategy
        7. SEO keyword map (product, category, informational)
        8. Schema map (Product, Offer, Review, FAQ, BreadcrumbList)
├── GATE: Architecture approved
[IMP]   9. Product catalog system (CRUD, variants, inventory)
        10. Search + filtering system
        11. Shopping cart (add, remove, quantity, persistence)
        12. Checkout flow (address, shipping, payment, review)
        13. Payment integration (Stripe, PayPal, local gateways)
        14. Order management (status, tracking, history)
        15. User accounts (orders, addresses, wishlist)
        16. Admin dashboard (products, orders, customers, analytics)
        17. SEO implementation (product schema, category pages, blog)
├── GATE: Code review + tests pass
[VAL]   18. E2E testing (browse → purchase → order history)
        19. Payment flow testing (all gateways, refunds, failures)
        20. Inventory accuracy testing
        21. SEO audit (product schema, category structure)
        22. Performance testing (product pages, search, checkout)
├── GATE: All gates green
[DEP]   23. Production deployment
        24. Google Merchant Center setup
        25. Google Search Console + Analytics
        26. Monitoring (orders, payments, errors)
```

### 3.4 Automation System (`AS`)

```
[DSC]   1. Process audit (what is manual → what can be automated)
        2. Trigger identification (schedule, event, webhook, API)
        3. Integration mapping (source systems, target systems)
├── GATE: Automation scope approved
[PLN]   4. Workflow architecture (nodes, branches, error handling)
        5. Credential/secret management strategy
        6. Monitoring + logging plan
├── GATE: Architecture approved
[IMP]   7. n8n workflow implementation
        8. Error handling + retry logic
        9. Logging + alerting
        10. MCP server creation (if needed)
        11. CI/CD pipeline automation
        12. Browser automation (Playwright, Puppeteer)
├── GATE: Code review + tests pass
[VAL]   13. End-to-end workflow testing
        14. Error scenario testing
        15. Performance testing (execution time, concurrent runs)
├── GATE: All gates green
[DEP]   16. Production deployment
        17. Monitoring + alerting
        18. Runbook creation
```

---

## 4. PROFESSIONAL QUALITY GATES

### 4.1 Gate Definitions

| Gate | Phase | Criteria | Evidence Required |
|------|-------|----------|-------------------|
| G1 | DSC→PLN | Problem confirmed, audience defined, market sized | Brief doc, persona cards, competitive matrix |
| G2 | PLN→DSN | Architecture approved by technical review | ADR, sitemap, data model, tech stack decision |
| G3 | DSN→IMP | Design signed off by stakeholder | Design review recording, annotated mockups |
| G4 | IMP→VAL | Code complete, tests passing, no P0/P1 bugs | PR approved, CI green, test coverage > 80% |
| G5 | VAL→DEP | All QA gates green, performance budget met | Audit report, Lighthouse 90+, no critical vulnerabilities |
| G6 | DEP→GRW | Production verified, monitoring active, analytics confirmed | Launch checklist, uptime confirmed, events verified |

### 4.2 Quality Checklist (All Projects)

```
Technical Quality
[ ] Code reviewed (2 reviewers for critical paths)
[ ] Tests: unit (80%+ coverage), integration (critical flows), E2E (happy path)
[ ] No P0/P1/P2 bugs open
[ ] CI/CD pipeline passing
[ ] Performance budget met (Lighthouse 90+)
[ ] Accessibility WCAG 2.2 AA

Security Quality
[ ] OWASP Top 10 scan passed
[ ] Security headers implemented (CSP, HSTS, XFO, RP)
[ ] Auth: MFA available, password hashing (bcrypt/argon2)
[ ] API rate limiting configured
[ ] Secrets in environment variables, not code
[ ] Dependencies audited (0 critical, 0 high)

SEO Quality
[ ] XML sitemap submitted to GSC
[ ] robots.txt configured
[ ] Canonical tags on all pages
[ ] Meta descriptions on all pages (unique, compelling)
[ ] Schema markup on all page types (validated)
[ ] Core Web Vitals passing
[ ] Open Graph + Twitter Card tags

Content Quality
[ ] Voice matches brand samples
[ ] No AI-generic phrases
[ ] Specific claims with evidence
[ ] CTAs clear and contextual
[ ] Internal links relevant and functional
[ ] Images have alt text

Business Quality
[ ] Analytics events verified (real data flowing)
[ ] Conversion funnel tracked
[ ] Error tracking configured (Sentry/Logtail)
[ ] Monitoring + alerting active
[ ] Backup strategy documented
[ ] Rollback plan documented
```

---

## 5. PROFESSIONAL TEMPLATES

### 5.1 Project Brief Template

```markdown
# Project Brief: [Project Name]

## Overview
- **Project Type**: [PW/SP/IT/EC/MA/DA/BA/AS/CS/AI/EN]
- **Client/Stakeholder**: [Name]
- **Target Launch**: [Date]
- **Budget Range**: [Range]

## Problem Statement
[What problem does this solve?]

## Target Audience
- Primary: [demographics, behavior, needs]
- Secondary: [demographics, behavior, needs]

## Success Metrics
- Primary KPI: [metric, target, timeframe]
- Secondary KPIs: [metrics]

## Scope
- **In Scope**: [features, pages, integrations]
- **Out of Scope**: [explicitly excluded]
- **Future Phases**: [V2, V3 features]

## Key Constraints
- Technology: [preferred stack, if any]
- Compliance: [GDPR, HIPAA, PCI-DSS, etc.]
- Deadline: [hard deadline, if any]

## Competitors
1. [Competitor 1] — [key differentiator]
2. [Competitor 2] — [key differentiator]
3. [Competitor 3] — [key differentiator]

## Content Status
- [ ] Brand samples available (voice defined)
- [ ] Provisional voice (ask for samples)
```

### 5.2 Architecture Decision Record (ADR) Template

```markdown
# ADR-[N]: [Title]

## Status
[Proposed | Accepted | Deprecated | Superseded]

## Context
[Why is this decision needed? What are the constraints?]

## Decision
[What was decided?]

## Options Considered
1. **Option A**: [pros, cons]
2. **Option B**: [pros, cons]
3. **Option C**: [pros, cons]

## Rationale
[Why this option was chosen over alternatives]

## Consequences
- Positive: [benefits]
- Negative: [trade-offs]
- Migration: [if applicable]

## Related Decisions
- ADR-[N-1]: [title]
```

### 5.3 Content Brief Template

```markdown
# Content Brief: [Title]

## Target Keyword
[Primary keyword] — [search intent: informational/commercial/transactional]

## Target Audience
[Who is this for? What do they need to know?]

## Content Goal
[What should the reader do after reading?]

## Outline
1. H2: [Section 1] (key points, keywords)
2. H2: [Section 2] (key points, keywords)
3. H2: [Section 3] (key points, keywords)

## Key Entities
- [Entity 1] — [schema type, relationship]
- [Entity 2] — [schema type, relationship]

## Competitor URLs
1. [URL] — [what they cover well, what they miss]
2. [URL] — [what they cover well, what they miss]

## Internal Links To
- [URL] — [anchor text]
- [URL] — [anchor text]

## Call to Action
[Primary CTA + link]

## Voice Notes
[Tone, vocabulary, examples from brand samples]
```

---

## 6. RISK MANAGEMENT

### 6.1 Common Risks by Project Type

| Project Type | High Risks | Mitigation |
|-------------|------------|------------|
| Public Website | Scope creep, content delays, SEO not working | Fixed scope, content briefs, SEO from day 1 |
| SaaS Product | Auth complexity, payment integration, multi-tenant isolation | Auth library, payment provider, test tenant isolation |
| E-Commerce | Payment failures, inventory sync, shipping costs | Multiple gateways, webhook sync, real-time quotes |
| Mobile App | Platform differences, app store rejection, push notification deliverability | Cross-platform framework, pre-submission checklist, FCM/APNs testing |
| Backend/API | Breaking changes, poor documentation, rate limit abuse | Versioned API, OpenAPI spec, rate limiting from day 1 |
| Automation | Error handling gaps, credential expiry, silent failures | Comprehensive error paths, credential rotation, alerting |
| Enterprise | Compliance violations, audit failure, data sovereignty | Compliance checklist, audit log, region-specific hosting |

### 6.2 Risk Register Template

```markdown
# | ID | Risk | Probability | Impact | Mitigation | Owner | Status |
# |----|------|-------------|--------|------------|-------|--------|
# | R1 | [risk] | H/M/L | H/M/L | [plan] | [name] | [open/mitigated/closed] |
```

---

## 7. PROFESSIONAL ANALYTICS & BUSINESS METRICS

### 7.1 Metrics by Project Type

| Type | North Star Metric | Supporting KPIs |
|------|------------------|-----------------|
| Public Website | Organic Traffic | Bounce rate, avg session, pages/session, goal completions |
| SaaS | Monthly Recurring Revenue (MRR) | Activation rate, DAU/MAU, churn rate, LTV, CAC |
| E-Commerce | Revenue | AOV, conversion rate, cart abandonment, repeat purchase rate |
| Mobile App | DAU | Retention (D1/D7/D30), session length, crash rate |
| Content Site | Organic Traffic | Time on page, scroll depth, social shares, email subs |
| Automation | Hours Saved | Execution success rate, error rate, run frequency |

### 7.2 Unit Economics

```
CAC (Customer Acquisition Cost) = Total Marketing & Sales / New Customers
LTV (Lifetime Value) = Avg Revenue Per User × Avg Lifetime Months
LTV:CAC Ratio = LTV / CAC  (Target: 3:1+)
Payback Period = CAC / (Monthly Revenue Per User)
Gross Margin = (Revenue - COGS) / Revenue
Churn Rate = Customers Lost / Total Customers (monthly)
Net Revenue Retention = (Starting MRR + Expansion - Contraction - Churn) / Starting MRR
```

---

## 8. PROFESSIONAL ARABIC BUSINESS TERMS

| English | العربية | Context |
|---------|---------|---------|
| Project Brief | موجز المشروع | DSC phase output |
| Scope of Work | نطاق العمل | PLN phase input |
| Target Audience | الجمهور المستهدف | DSC phase |
| Success Metrics | مقاييس النجاح | DSC phase |
| User Flow | تدفق المستخدم | PLN phase |
| Entity Map | خريطة الكيانات | PLN phase |
| Information Architecture | هيكل المعلومات | PLN phase |
| Design System | نظام التصميم | DSN phase |
| Design Tokens | رموز التصميم | DSN phase |
| Wireframes | الهيكل التخطيطي | DSN phase |
| Schema Markup | ترميز المخطط | IMP phase |
| Quality Gate | بوابة الجودة | VAL phase |
| Deployment | النشر | DEP phase |
| Conversion Rate | معدل التحويل | GRW phase |
| Content Calendar | التقويم المحتوي | GRW phase |
| Search Engine Optimization | تحسين محركات البحث | SEO domain |
| Answer Engine Optimization | تحسين محركات الإجابة | AEO domain |
| Generative Engine Optimization | تحسين المحركات التوليدية | GEO domain |
| Risk Assessment | تقييم المخاطر | Risk Management |
| Stakeholder | صاحب المصلحة | All phases |
| Deliverable | التسليمية | All phases |
| Milestone | المرحلة الرئيسية | All phases |
| Sign-off | الاعتماد | Gate criteria |

---

## 9. INCIDENT & CRISIS RESPONSE

### Severity Levels

| Level | Definition | Response Time | Resolution Time |
|-------|------------|--------------|----------------|
| P0 | Complete outage, data loss, security breach | Immediate (15 min) | < 2 hours |
| P1 | Major feature broken, affected customers | 30 min | < 8 hours |
| P2 | Partial feature broken, workaround exists | 2 hours | < 24 hours |
| P3 | Minor issue, cosmetic, no user impact | 24 hours | < 1 week |
| P4 | Enhancement, low priority | Next sprint | — |

### Incident Response Protocol

1. **Detect** — Alert triggers or user reports
2. **Triage** — Determine severity, notify stakeholders
3. **Mitigate** — Stop the bleeding (rollback, disable feature, rate limit)
4. **Resolve** — Deploy fix, verify
5. **Learn** — Root cause analysis, postmortem, prevent recurrence

### Postmortem Template

```markdown
# Incident Postmortem: [ID]

## Summary
- Date: [date]
- Duration: [X hours Y minutes]
- Severity: [P0/P1/P2]
- Impact: [users affected, revenue impact, data impact]

## Timeline
- [time] — Detection
- [time] — Triage complete
- [time] — Mitigation deployed
- [time] — Full resolution

## Root Cause
[Technical explanation]

## Resolution
[What was done to fix]

## Prevention
- [Action 1] — [owner, deadline]
- [Action 2] — [owner, deadline]

## Lessons Learned
[What went well, what could be improved]
```

---

## 10. EXTERNAL SOURCE LIBRARY

Location: `D:\REDA\skywave\source-repos`

| Repository | Skills Count | Best For |
|------------|-------------|----------|
| alirezarezvani/claude-skills | 728 | Business, marketing, C-level, compliance |
| sickn33/antigravity-awesome-skills | 4,559 | Discovery, specialist comparison |
| AmnadTaowsoam/CerebraSkills | 615 | Full-stack, AI/ML, enterprise, system resilience |
| borghei/Claude-Skills | 295 | Engineering, standards, compliance (18 frameworks) |
| ariadoss/superskills | 285 | TDD, security testing, spec workflows, gstack |
| almeidamarcell/claude-code-skills | 81 | SEO (17 sub-skills), design (21 sub-skills) |
| pedronauck/skills | 124 | Senior engineering, AI SDK, council, MCP |
| mattpocock/skills | 28 | Compact engineering discipline |
| mxyhi/ok-skills | 43 | Agent workflows, research, planning, browser QA |
| openai/skills | 44 | Official Codex-native skills |
| onurzdg/awesome-agent-skills | — | Curated community skill index |

Use external sources only when SkyWave's built-in domain knowledge is insufficient.

---

## 11. EXECUTION DISCIPLINE

1. **Inspect** — Read actual files, check current behavior, understand context
2. **Plan** — Smallest correct change, document design before coding
3. **Implement** — Small, reversible steps with commit per logical change
4. **Validate** — Lint, typecheck, tests, build, or task-specific checks
5. **Fix** — Address all failures before claiming completion
6. **Report** — State what was verified, what was not, and any open risks

---

## 12. ANTI-PATTERNS

- Loading every installed skill simultaneously
- Copying external skills without inspection
- Running external scripts without review
- Skipping IA, page planning, or schema on public sites
- Skipping security, privacy, or analytics on public sites
- Presenting generic AI copy as final content
- Finalizing content without user-approved brand voice
- Mixing strategy, coding, deployment, and marketing without phase boundaries
- Claiming completion without validation
- Forcing blog/public layers onto clearly internal systems
- Ignoring monitoring until something breaks
- Deploying without rollback plan
- Over-engineering MVP features

---

## 13. FIRST RESPONSE FORMAT

Every new task starts with:

```
Phase: [DSC/PLN/DSN/IMP/VAL/DEP/GRW]
Type: [PW/SP/IT/EC/MA/DA/BA/AS/CS/AI/EN]
Industry: [healthcare/fintech/ecommerce/saas/etc.]
Stack: [frontend framework + backend + database + hosting]
Risk Level: [low/medium/high]
Content Status: [sample-based | provisional]
Quality Gates: [list gates applicable to this phase]
Expected Output: [specific deliverable for this phase]
```

---

## 14. FILE STRUCTURE

```
D:\REDA\skywave\
├── SKILL.md              ← This file (master orchestrator)
├── AGENTS.md             ← Sub-agent definitions
├── references/           ← 18 domain-specific playbooks
│   ├── seo-aeo-geo-complete.md
│   ├── schema-entity-strategy.md
│   ├── content-blog-system.md
│   ├── ui-ux-design.md
│   ├── web-development.md
│   ├── security-privacy.md
│   ├── performance-cwv.md
│   ├── analytics-conversion.md
│   ├── automation-playbook.md
│   ├── human-content-quality.md
│   └── ... (8 more)
├── scripts/              ← Automation helpers
├── agents/               ← Subagent definitions
├── source-repos/         ← 11 repos, 6,802 SKILL.md files
├── exports/              ← Excel/CSV catalogs
└── downloaded-skills/    ← Individual skill backups
```
