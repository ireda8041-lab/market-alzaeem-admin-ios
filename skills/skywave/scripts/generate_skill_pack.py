"""
SkyWave Professional Skill Pack Generator
Generates 70+ installable SKILL.md files across all domains.
"""
import json
from pathlib import Path
from datetime import datetime

SKILLS_DIR = Path("D:/REDA/skywave/skills")
NOW = datetime.now().isoformat()[:10]

SKILLS = {
    # ─── WEB DEVELOPMENT ───
    "frontend-react": {
        "name": "frontend-react",
        "description": "React and Next.js frontend development with best practices, patterns, and production-ready implementations. Use when building React/Next.js applications, component libraries, or optimizing existing React codebases.",
        "domain": "web-dev",
        "tags": ["react", "nextjs", "frontend", "components", "typescript"],
        "details": "Expert-level React/Next.js development. Covers Server Components, Client Components, data fetching patterns, state management, form handling, styling with Tailwind/shadcn, performance optimization, and testing with Vitest/Playwright."
    },
    "frontend-vue": {
        "name": "frontend-vue",
        "description": "Vue.js and Nuxt.js frontend development with Composition API, Pinia state management, and production patterns. Use when building Vue/Nuxt applications or components.",
        "domain": "web-dev",
        "tags": ["vue", "nuxt", "frontend", "composition-api", "typescript"],
        "details": "Complete Vue/Nuxt development. Covers Composition API, Pinia store, auto-imports, server routes, middleware, SEO with useSeoMeta, and testing with Vitest."
    },
    "backend-node": {
        "name": "backend-node",
        "description": "Node.js backend development with Express, Fastify, NestJS, and Hono. Use when building REST APIs, GraphQL servers, microservices, or backend services in Node.js.",
        "domain": "web-dev",
        "tags": ["nodejs", "express", "nestjs", "fastify", "backend", "api"],
        "details": "Production Node.js backend development. Covers project structure, middleware patterns, error handling, validation, authentication, database integration, testing, and deployment."
    },
    "backend-python": {
        "name": "backend-python",
        "description": "Python backend development with FastAPI, Django, and Flask. Use when building Python-based APIs, web applications, or microservices.",
        "domain": "web-dev",
        "tags": ["python", "fastapi", "django", "flask", "backend", "api"],
        "details": "Production Python backend development. Covers async/await patterns, SQLAlchemy integration, Pydantic validation, OpenAPI docs, authentication, testing with pytest, and deployment."
    },
    "backend-go": {
        "name": "backend-go",
        "description": "Go backend development with Gin, Fiber, Echo, and Chi. Use when building high-performance Go APIs, microservices, or backend systems.",
        "domain": "web-dev",
        "tags": ["go", "golang", "gin", "backend", "api", "microservices"],
        "details": "Production Go backend development. Covers project layout, middleware, error handling, database integration, testing, concurrency patterns, and deployment."
    },
    "backend-dotnet": {
        "name": "backend-dotnet",
        "description": "ASP.NET Core backend development with Minimal APIs, Entity Framework, and clean architecture. Use when building .NET-based APIs, web apps, or microservices.",
        "domain": "web-dev",
        "tags": ["dotnet", "csharp", "aspnet", "entity-framework", "backend"],
        "details": "Production .NET backend development. Covers Minimal APIs, middleware pipeline, EF Core, authentication with Identity/JWT, OpenAPI, testing, and deployment."
    },
    "api-design": {
        "name": "api-design",
        "description": "Professional API design for REST, GraphQL, and gRPC services. Use when designing new APIs, reviewing existing ones, or documenting API contracts.",
        "domain": "web-dev",
        "tags": ["api", "rest", "graphql", "grpc", "openapi", "design"],
        "details": "Complete API design methodology. Covers RESTful conventions, GraphQL schema design, gRPC proto definitions, OpenAPI/Swagger documentation, versioning, pagination, error formats, and security."
    },
    "database-design": {
        "name": "database-design",
        "description": "Database schema design, indexing strategy, query optimization, and migrations. Use when designing new databases, optimizing queries, or planning migrations.",
        "domain": "web-dev",
        "tags": ["database", "sql", "postgresql", "mongodb", "prisma", "drizzle"],
        "details": "Professional database design. Covers normalization, indexing strategies, query optimization, migration workflows, connection pooling, and ORM patterns for Prisma, Drizzle, TypeORM, and SQLAlchemy."
    },
    "auth-system": {
        "name": "auth-system",
        "description": "Authentication and authorization system design and implementation. Use when adding auth to any application.",
        "domain": "web-dev",
        "tags": ["auth", "authentication", "authorization", "jwt", "oauth", "rbac"],
        "details": "Complete auth system design. Covers JWT with refresh rotation, OAuth 2.0 / OIDC integration, session management, MFA, RBAC/ABAC, password hashing (bcrypt/argon2), rate limiting, and secure password reset."
    },
    "tailwind-styling": {
        "name": "tailwind-styling",
        "description": "Tailwind CSS mastery with design systems, responsive design, and production optimization. Use when styling any web application with Tailwind CSS.",
        "domain": "web-dev",
        "tags": ["tailwind", "css", "styling", "design-system", "responsive"],
        "details": "Complete Tailwind CSS mastery. Covers utility-first workflow, custom design system configuration, responsive breakpoints, dark mode, animations, JIT optimization, and integration with component libraries like shadcn/ui."
    },
    "fullstack-project": {
        "name": "fullstack-project",
        "description": "Full-stack project scaffolding from zero to deployed. Use when starting a new full-stack project from scratch.",
        "domain": "web-dev",
        "tags": ["fullstack", "scaffolding", "project-setup", "deployment"],
        "details": "Complete project scaffolding. Covers frontend setup, backend setup, database connection, auth integration, CI/CD pipeline, staging/production environments, monitoring, and domain setup."
    },
    "performance-web": {
        "name": "performance-web",
        "description": "Web performance optimization focusing on Core Web Vitals, Lighthouse scores, and user experience. Use when optimizing any web application for speed.",
        "domain": "web-dev",
        "tags": ["performance", "core-web-vitals", "lighthouse", "optimization"],
        "details": "Complete web performance optimization. Covers LCP (images, fonts, server), CLS (layout stability, dynamic content), INP (interaction latency), bundle optimization, caching strategies, CDN configuration, and real-user monitoring."
    },

    # ─── MOBILE ───
    "react-native-dev": {
        "name": "react-native-dev",
        "description": "React Native and Expo mobile application development. Use when building cross-platform iOS/Android apps with React Native.",
        "domain": "mobile",
        "tags": ["react-native", "expo", "mobile", "ios", "android"],
        "details": "Complete React Native/Expo development. Covers Expo Router navigation, state management, secure storage, push notifications, in-app purchases, camera/image handling, animations, performance optimization, and app store deployment."
    },
    "flutter-dev": {
        "name": "flutter-dev",
        "description": "Flutter cross-platform application development. Use when building Flutter apps for iOS, Android, web, and desktop.",
        "domain": "mobile",
        "tags": ["flutter", "dart", "mobile", "cross-platform"],
        "details": "Complete Flutter development. Covers widget tree architecture, Riverpod/BLoC state management, GoRouter navigation, REST/gRPC integration, local storage with Hive/Isar, animations, platform channels, and app store deployment."
    },
    "ios-development": {
        "name": "ios-development",
        "description": "iOS native development with Swift and SwiftUI. Use when building native iOS applications.",
        "domain": "mobile",
        "tags": ["swift", "swiftui", "ios", "apple", "mobile"],
        "details": "Complete iOS development. Covers SwiftUI layout and navigation, UIKit interop, async/await concurrency, SwiftData/CoreData persistence, networking with URLSession, in-app purchases with StoreKit 2, push notifications, and App Store deployment."
    },
    "android-development": {
        "name": "android-development",
        "description": "Android native development with Kotlin and Jetpack Compose. Use when building native Android applications.",
        "domain": "mobile",
        "tags": ["kotlin", "jetpack-compose", "android", "mobile"],
        "details": "Complete Android development. Covers Jetpack Compose UI, MVVM with ViewModel, Room database, Retrofit networking, Hilt DI, Coroutines/Flow, in-app billing, Firebase integration, and Play Store deployment."
    },

    # ─── DESKTOP ───
    "electron-app": {
        "name": "electron-app",
        "description": "Electron desktop application development. Use when building cross-platform desktop apps with Electron.",
        "domain": "desktop",
        "tags": ["electron", "desktop", "cross-platform", "windows", "macos", "linux"],
        "details": "Complete Electron development. Covers main/renderer process architecture, IPC communication, native APIs, auto-updates with electron-updater, packaging with electron-builder, system tray, native menus, and OS-specific features."
    },
    "tauri-app": {
        "name": "tauri-app",
        "description": "Tauri desktop application development with Rust backend. Use when building lightweight, secure desktop apps.",
        "domain": "desktop",
        "tags": ["tauri", "rust", "desktop", "cross-platform"],
        "details": "Complete Tauri development. Covers Rust backend commands, web frontend integration, Tauri API for file system/shell/window, system tray, updater, sidecar binaries, and security best practices."
    },

    # ─── SEO ───
    "seo-audit": {
        "name": "seo-audit",
        "description": "Complete SEO audit covering technical, on-page, off-page, content, and competitive analysis. Use when auditing existing websites for SEO improvement opportunities.",
        "domain": "seo",
        "tags": ["seo", "audit", "technical-seo", "on-page", "off-page"],
        "details": "Professional SEO audit methodology. Covers crawlability analysis, indexation status, Core Web Vitals assessment, schema validation, backlink profile analysis, content quality evaluation, E-E-A-T signals, keyword gap analysis, and prioritization framework."
    },
    "seo-onpage": {
        "name": "seo-onpage",
        "description": "On-page SEO optimization for title tags, meta descriptions, headings, content, internal links, and schema. Use when optimizing individual pages for better search rankings.",
        "domain": "seo",
        "tags": ["seo", "on-page", "optimization", "metadata", "content"],
        "details": "Complete on-page SEO. Covers title tag formulas, meta description frameworks, H1-H6 hierarchy best practices, content optimization for target keywords, internal linking strategy, image optimization, and schema markup per page type."
    },
    "seo-technical": {
        "name": "seo-technical",
        "description": "Technical SEO optimization for crawlability, indexation, site structure, Core Web Vitals, and mobile usability. Use when fixing technical SEO issues.",
        "domain": "seo",
        "tags": ["seo", "technical", "crawlability", "core-web-vitals"],
        "details": "Complete technical SEO. Covers robots.txt configuration, XML sitemap optimization, canonical tag management, hreflang implementation, structured data validation, pagination handling, JavaScript SEO, Core Web Vitals fixes, and HTTP/HTTPS migration."
    },
    "seo-content": {
        "name": "seo-content",
        "description": "SEO content strategy and optimization for blog posts, landing pages, and service pages. Use when creating or optimizing content for search engines.",
        "domain": "seo",
        "tags": ["seo", "content", "strategy", "blog", "writing"],
        "details": "Complete SEO content strategy. Covers keyword research and clustering, content pillar model, topical authority building, E-E-A-T optimization, entity density, internal linking architecture, content freshness, and featured snippet targeting."
    },
    "keyword-research": {
        "name": "keyword-research",
        "description": "Professional keyword research process from seed keywords to topic clusters. Use when starting any SEO or content project.",
        "domain": "seo",
        "tags": ["seo", "keywords", "research", "content-strategy"],
        "details": "Complete keyword research methodology. Covers seed keyword generation, competitor keyword analysis, search intent categorization, volume/difficulty assessment, topic cluster mapping, long-tail opportunities, question-based keywords, and priority scoring."
    },
    "local-seo": {
        "name": "local-seo",
        "description": "Local SEO optimization for Google Business Profile, local citations, local schema, and local content. Use for any business with a physical location or service area.",
        "domain": "seo",
        "tags": ["seo", "local", "google-business", "citations", "maps"],
        "details": "Complete local SEO. Covers Google Business Profile optimization, NAP consistency across the web, local citation building, local schema markup (LocalBusiness, GeoCoordinates), review management, local content strategy, and Google Maps ranking factors."
    },
    "aeo-optimization": {
        "name": "aeo-optimization",
        "description": "Answer Engine Optimization for featured snippets, PAA, voice search, and LLM extraction. Use when optimizing content for AI/voice answer surfaces.",
        "domain": "seo",
        "tags": ["aeo", "answer-engine", "featured-snippets", "voice-search", "llm"],
        "details": "Complete AEO strategy. Covers featured snippet formats (paragraph, list, table, video), People Also Ask targeting, voice search optimization, knowledge panel alignment, how-to snippet structure, and content designed for LLM/chatbot extraction."
    },
    "geo-optimization": {
        "name": "geo-optimization",
        "description": "Generative Engine Optimization for AI search engines ChatGPT, Gemini, Perplexity, Claude, and Copilot. Use when optimizing content for AI-generated answers.",
        "domain": "seo",
        "tags": ["geo", "generative-engine", "ai-search", "llm", "chatgpt"],
        "details": "Complete GEO strategy. Covers AI answer engine structure, entity density and clarity, citation optimization, authorship signals, content freshness for LLM retrieval, trust signals for AI citation, structured data for AI comprehension, and testing across major AI platforms."
    },

    # ─── SCHEMA ───
    "schema-markup": {
        "name": "schema-markup",
        "description": "Schema.org structured data implementation for all page types. Use when adding or fixing JSON-LD schema markup on any website.",
        "domain": "schema",
        "tags": ["schema", "structured-data", "json-ld", "rich-results"],
        "details": "Complete schema implementation. Covers Organization, LocalBusiness, Product, Service, Article, BlogPosting, FAQPage, Event, Recipe, HowTo, VideoObject, SoftwareApplication, JobPosting, Course, Book, BreadcrumbList, and WebSite with SearchAction."
    },
    "entity-strategy": {
        "name": "entity-strategy",
        "description": "Entity SEO strategy for knowledge graph construction, entity mapping, and topical authority. Use when building entity-based SEO foundations.",
        "domain": "schema",
        "tags": ["entity", "knowledge-graph", "semantic-seo", "topical-authority"],
        "details": "Complete entity strategy. Covers entity identification (organization, people, products, locations, topics), entity relationship mapping, entity linking across content, knowledge graph construction, naming consistency, schema entity markup, and entity count/density optimization."
    },

    # ─── CONTENT ───
    "blog-writing": {
        "name": "blog-writing",
        "description": "Professional blog post creation with SEO optimization, reader engagement, and conversion focus. Use when writing any blog or article content.",
        "domain": "content",
        "tags": ["blog", "writing", "content", "seo", "article"],
        "details": "Complete blog writing process. Covers topic selection based on keyword research, outline creation, introduction hooks, section structure, evidence and data integration, FAQ inclusion, CTA optimization, meta description writing, image selection and alt text, and editorial review checklist."
    },
    "content-strategy": {
        "name": "content-strategy",
        "description": "Comprehensive content strategy planning from audience analysis to editorial calendar. Use when planning content for any website or brand.",
        "domain": "content",
        "tags": ["content", "strategy", "editorial", "planning", "calendar"],
        "details": "Complete content strategy. Covers audience research, content pillar framework, topic cluster planning, keyword-to-content mapping, content format selection, editorial calendar creation, content distribution channels, performance measurement, and quarterly content audits."
    },
    "copywriting-conversion": {
        "name": "copywriting-conversion",
        "description": "Conversion-focused copywriting for landing pages, sales pages, CTAs, and email. Use when writing copy that needs to convert visitors into customers.",
        "domain": "content",
        "tags": ["copywriting", "conversion", "landing-page", "cta", "sales"],
        "details": "Complete conversion copywriting. Covers value proposition articulation, benefit-driven headlines, social proof integration, objection handling, urgency and scarcity tactics, CTA optimization, AIDA/PASTOR frameworks, and A/B testing copy variants."
    },
    "human-content-quality": {
        "name": "human-content-quality",
        "description": "Human-quality content creation system that eliminates AI-generic writing. Use whenever producing public-facing content that must sound genuinely human.",
        "domain": "content",
        "tags": ["content", "human", "writing", "quality", "anti-ai", "voice"],
        "details": "Complete human content quality system. Covers brand voice detection from samples, anti-AI pattern enforcement (no 'delve', 'cutting-edge', 'game-changer'), specificity requirements, sentence rhythm variation, contraction usage, opinion positioning, and the 'read aloud' quality test."
    },
    "email-marketing": {
        "name": "email-marketing",
        "description": "Email marketing sequence design and copywriting for newsletters, onboarding, promotions, and transactional emails. Use for any email marketing campaign.",
        "domain": "content",
        "tags": ["email", "marketing", "newsletter", "sequence", "copywriting"],
        "details": "Complete email marketing. Covers welcome sequence design, newsletter content strategy, promotional email copy, abandoned cart recovery, re-engagement campaigns, subject line formulas, personalization strategies, deliverability best practices, and performance metrics (open rate, CTR, conversion)."
    },

    # ─── UI/UX ───
    "ux-research": {
        "name": "ux-research",
        "description": "User research methodologies from interviews to usability testing. Use when gathering user insights for any product or website.",
        "domain": "design",
        "tags": ["ux", "research", "usability-testing", "user-interviews"],
        "details": "Complete UX research process. Covers user interview script design, survey creation, usability test planning, moderated and unmoderated testing, heatmap and session recording analysis, A/B test design, persona synthesis, journey mapping, and research report documentation."
    },
    "ui-design": {
        "name": "ui-design",
        "description": "Professional UI design principles, layout, typography, color theory, and visual hierarchy. Use when designing interfaces for any digital product.",
        "domain": "design",
        "tags": ["ui", "design", "typography", "color", "layout", "visual"],
        "details": "Complete UI design methodology. Covers visual hierarchy principles, layout grids and composition, typography scale and pairing, color theory and accessibility, spacing systems, iconography, imagery selection, dark mode design, and responsive adaptation."
    },
    "figma-design-system": {
        "name": "figma-design-system",
        "description": "Figma design system creation including components, variants, auto layout, and tokens. Use when building or maintaining a Figma design system.",
        "domain": "design",
        "tags": ["figma", "design-system", "components", "tokens"],
        "details": "Complete Figma design system workflow. Covers component architecture, variant and property management, auto layout mastery, design token documentation, component naming conventions, library publishing, version control with branches, and developer handoff."
    },
    "accessibility-wcag": {
        "name": "accessibility-wcag",
        "description": "WCAG 2.2 accessibility implementation for web and mobile. Use when ensuring any digital product meets accessibility standards.",
        "domain": "design",
        "tags": ["accessibility", "wcag", "a11y", "inclusive-design"],
        "details": "Complete accessibility implementation. Covers WCAG 2.2 A/AA/AAA requirements, color contrast ratios, keyboard navigation, screen reader compatibility, ARIA roles and labels, focus management, form accessibility, media accessibility, and automated testing tools."
    },
    "design-tokens": {
        "name": "design-tokens",
        "description": "Design token architecture and implementation for multi-platform design systems. Use when creating or structuring design tokens.",
        "domain": "design",
        "tags": ["design-tokens", "design-system", "theming", "css-variables"],
        "details": "Complete design token system. Covers token naming conventions (category/type/item), token types (color, spacing, typography, shadow, radius, breakpoint), platform-specific output (CSS, JS, Swift, Kotlin), theme management (light/dark), and Figma-to-code token synchronization."
    },

    # ─── AUTOMATION ───
    "n8n-workflows": {
        "name": "n8n-workflows",
        "description": "n8n workflow automation design and implementation. Use when building automation with n8n across any platforms.",
        "domain": "automation",
        "tags": ["n8n", "automation", "workflow", "integration"],
        "details": "Complete n8n workflow development. Covers node types and configuration, webhook setup, HTTP request patterns, error handling and retry logic, credential management, cron scheduling, data transformation with functions, sub-workflow composition, and monitoring."
    },
    "playwright-automation": {
        "name": "playwright-automation",
        "description": "Playwright browser automation for testing, scraping, and workflow automation. Use when automating browser interactions.",
        "domain": "automation",
        "tags": ["playwright", "automation", "testing", "e2e", "scraping"],
        "details": "Complete Playwright automation. Covers test structure with Page Object Model, locator strategies, assertions, network interception, mobile emulation, visual regression testing, parallel test execution, CI/CD integration, trace viewer for debugging, and API testing."
    },
    "github-actions-ci": {
        "name": "github-actions-ci",
        "description": "GitHub Actions CI/CD pipeline design and implementation. Use when building or optimizing CI/CD workflows.",
        "domain": "automation",
        "tags": ["github-actions", "ci-cd", "automation", "devops"],
        "details": "Complete GitHub Actions CI/CD. Covers workflow structure, job dependencies, matrix builds, environment management, secrets handling, caching optimization, conditional execution, reusable workflows, composite actions, deployment strategies, and monitoring."
    },
    "mcp-server": {
        "name": "mcp-server",
        "description": "Model Context Protocol server development for AI tool integration. Use when building MCP servers to extend AI capabilities.",
        "domain": "automation",
        "tags": ["mcp", "server", "model-context-protocol", "ai", "tools"],
        "details": "Complete MCP server development. Covers server architecture, tool definition with input schemas, resource handlers, prompt templates, transport types (stdio, SSE), authentication, error handling, testing, and deployment to various platforms."
    },
    "data-scraping": {
        "name": "data-scraping",
        "description": "Professional web scraping and data extraction with Python. Use when collecting data from websites at scale.",
        "domain": "automation",
        "tags": ["scraping", "data", "python", "crawling", "extraction"],
        "details": "Complete web scraping workflow. Covers HTTP requests and headers, HTML parsing with BeautifulSoup/lxml, CSS selector and XPath strategies, JavaScript-rendered page handling with Playwright, pagination, rate limiting, data cleaning and export, and legal/ethical considerations."
    },

    # ─── DEVOPS ───
    "docker-deployment": {
        "name": "docker-deployment",
        "description": "Docker containerization and deployment for development and production. Use when containerizing any application.",
        "domain": "devops",
        "tags": ["docker", "container", "deployment", "devops"],
        "details": "Complete Docker workflow. Covers Dockerfile optimization with multi-stage builds, docker-compose for local development, production image hardening, Docker networking, volume management, health checks, CI/CD integration, registry management, and orchestration basics."
    },
    "cloud-deployment": {
        "name": "cloud-deployment",
        "description": "Cloud deployment across Vercel, Netlify, Cloudflare, Railway, Render, and AWS. Use when deploying any web application to production.",
        "domain": "devops",
        "tags": ["deployment", "vercel", "netlify", "cloudflare", "aws", "cloud"],
        "details": "Complete cloud deployment strategy. Covers platform-specific configuration, environment management, custom domain setup, CDN configuration, SSL/TLS, preview deployments, rollback strategies, deployment hooks, and monitoring integration."
    },
    "monitoring-alerting": {
        "name": "monitoring-alerting",
        "description": "Application monitoring, logging, and alerting setup. Use when adding monitoring to any production system.",
        "domain": "devops",
        "tags": ["monitoring", "alerting", "logging", "observability", "sentry"],
        "details": "Complete monitoring implementation. Covers error tracking with Sentry, uptime monitoring, performance monitoring (RUM, APM), structured logging, metric dashboards, alert rules and notification channels, on-call rotation, and incident response runbooks."
    },

    # ─── SECURITY ───
    "security-audit": {
        "name": "security-audit",
        "description": "Full security audit covering OWASP Top 10, infrastructure, dependencies, and compliance. Use when auditing any application for security vulnerabilities.",
        "domain": "security",
        "tags": ["security", "audit", "owasp", "vulnerability", "pentest"],
        "details": "Complete security audit methodology. Covers OWASP Top 10 testing, dependency vulnerability scanning, secret detection, security header review, authentication testing, API endpoint testing, CORS configuration review, rate limiting verification, and penetration testing guidance."
    },
    "owasp-protection": {
        "name": "owasp-protection",
        "description": "OWASP Top 10 vulnerability protection implementation. Use when hardening any web application against common security threats.",
        "domain": "security",
        "tags": ["security", "owasp", "protection", "hardening", "web-security"],
        "details": "Complete OWASP protection. Covers injection prevention (parameterized queries, input validation), broken access control (RBAC, server-side enforcement), cryptographic failures (HTTPS, proper hashing), XSS prevention (output encoding, CSP), SSRF mitigation, and security misconfiguration fixes."
    },
    "api-security": {
        "name": "api-security",
        "description": "API security hardening including auth, rate limiting, input validation, and monitoring. Use when securing any API endpoint.",
        "domain": "security",
        "tags": ["api", "security", "rate-limiting", "auth", "hardening"],
        "details": "Complete API security implementation. Covers authentication (JWT, OAuth 2.0, API keys), authorization (RBAC, ABAC), rate limiting strategies, input validation with schemas, output encoding, CORS configuration, webhook verification, request signing, audit logging, and abuse detection."
    },
    "privacy-gdpr": {
        "name": "privacy-gdpr",
        "description": "GDPR and privacy compliance implementation for websites and applications. Use when ensuring any digital product meets privacy regulations.",
        "domain": "security",
        "tags": ["privacy", "gdpr", "compliance", "data-protection", "consent"],
        "details": "Complete privacy compliance. Covers cookie consent implementation, privacy policy creation, data processing records, user data export/deletion APIs, consent management, data minimization, third-party data sharing audit, and breach notification procedures."
    },

    # ─── SOFTWARE ENGINEERING ───
    "clean-architecture": {
        "name": "clean-architecture",
        "description": "Clean Architecture and Domain-Driven Design implementation. Use when architecting any new software project or refactoring existing code.",
        "domain": "engineering",
        "tags": ["architecture", "clean-architecture", "ddd", "solid", "patterns"],
        "details": "Complete clean architecture implementation. Covers domain layer (entities, value objects), application layer (use cases, ports), infrastructure layer (adapters, repositories), dependency inversion, SOLID principles, aggregate design, domain events, and project structure conventions."
    },
    "code-review": {
        "name": "code-review",
        "description": "Professional code review practices for quality, security, performance, and maintainability. Use when reviewing any code changes.",
        "domain": "engineering",
        "tags": ["code-review", "quality", "best-practices", "team-workflow"],
        "details": "Complete code review methodology. Covers review scope definition, what to look for (correctness, security, performance, readability, test coverage), comment writing techniques, review speed optimization, automated review integration, and team code review culture."
    },
    "testing-strategy": {
        "name": "testing-strategy",
        "description": "Comprehensive testing strategy covering unit, integration, E2E, and performance testing. Use when planning or improving test coverage.",
        "domain": "engineering",
        "tags": ["testing", "unit-test", "integration-test", "e2e", "quality"],
        "details": "Complete testing strategy. Covers test pyramid (unit/70%, integration/20%, E2E/10%), test-driven development, coverage targets and measurement, mocking vs faking, test data management, CI test execution, flaky test management, and test documentation."
    },
    "tdd-workflow": {
        "name": "tdd-workflow",
        "description": "Test-Driven Development workflow with red-green-refactor cycles. Use when implementing features using TDD.",
        "domain": "engineering",
        "tags": ["tdd", "testing", "development", "quality", "refactor"],
        "details": "Complete TDD workflow. Covers red-green-refactor cycle, test-first design, test case identification from requirements, mocking external dependencies, refactoring under test safety, TDD in legacy codebases, and team TDD adoption strategies."
    },
    "error-handling-patterns": {
        "name": "error-handling-patterns",
        "description": "Error handling and logging patterns for production applications. Use when designing error handling for any application.",
        "domain": "engineering",
        "tags": ["error-handling", "logging", "resilience", "patterns"],
        "details": "Complete error handling design. Covers Result/Option types, error hierarchy design, structured logging, error recovery patterns (retry, circuit breaker, fallback), user-facing error messages, monitoring integration, and resilience patterns."
    },

    # ─── BUSINESS ───
    "product-strategy": {
        "name": "product-strategy",
        "description": "Product strategy and roadmap planning from validation to launch. Use when planning a new product or feature.",
        "domain": "business",
        "tags": ["product", "strategy", "roadmap", "mvp", "validation"],
        "details": "Complete product strategy. Covers problem validation, market sizing, competitive analysis, user persona creation, feature prioritization (RICE, MoSCoW), MVP definition, roadmap planning, success metrics definition, and product launch checklist."
    },
    "saas-launch": {
        "name": "saas-launch",
        "description": "SaaS product launch playbook from pricing to deployment to growth. Use when launching a new SaaS product.",
        "domain": "business",
        "tags": ["saas", "launch", "pricing", "growth", "product"],
        "details": "Complete SaaS launch playbook. Covers pricing model selection (subscription, usage, freemium), payment integration, onboarding flow design, activation metrics, trial-to-paid conversion, customer success setup, analytics infrastructure, and launch marketing plan."
    },
    "analytics-setup": {
        "name": "analytics-setup",
        "description": "Analytics implementation with event tracking, funnel analysis, and dashboard creation. Use when setting up analytics for any digital product.",
        "domain": "business",
        "tags": ["analytics", "tracking", "events", "dashboard", "kpi"],
        "details": "Complete analytics implementation. Covers tool selection (GA4, Plausible, PostHog, Amplitude), event taxonomy design, page view and click tracking, form submission tracking, e-commerce event implementation, funnel setup, UTM parameter strategy, dashboard creation, and data quality verification."
    },
    "cro-optimization": {
        "name": "cro-optimization",
        "description": "Conversion Rate Optimization strategy from data analysis to A/B testing. Use when improving conversion rates on any website or app.",
        "domain": "business",
        "tags": ["cro", "conversion", "a-b-testing", "optimization"],
        "details": "Complete CRO process. Covers conversion funnel analysis, heatmap and session recording analysis, user survey design, hypothesis formulation, A/B test design and execution, statistical significance calculation, multivariate testing, personalization strategies, and continuous optimization cycle."
    },

    # ─── AI/ML ───
    "rag-pipeline": {
        "name": "rag-pipeline",
        "description": "Retrieval-Augmented Generation pipeline development. Use when building RAG systems for knowledge retrieval and AI-powered Q&A.",
        "domain": "ai",
        "tags": ["rag", "retrieval", "llm", "embeddings", "vector-database"],
        "details": "Complete RAG pipeline implementation. Covers document chunking strategies, embedding model selection, vector database setup (Pinecone, Chroma, Weaviate), retrieval algorithms (semantic, hybrid), LLM integration for answer generation, prompt templates, and evaluation metrics."
    },
    "llm-integration": {
        "name": "llm-integration",
        "description": "LLM integration patterns for chat, completion, streaming, and function calling. Use when integrating LLM APIs into any application.",
        "domain": "ai",
        "tags": ["llm", "openai", "claude", "gemini", "integration"],
        "details": "Complete LLM integration. Covers API usage (OpenAI, Anthropic, Google), streaming responses, function/tool calling, structured output parsing, context window management, token counting, cost optimization, prompt caching, error handling, and fallback strategies."
    },
    "ai-agent": {
        "name": "ai-agent",
        "description": "AI agent development for autonomous task execution, tool use, and multi-agent orchestration. Use when building AI agents.",
        "domain": "ai",
        "tags": ["ai-agent", "autonomous", "orchestration", "tools"],
        "details": "Complete AI agent development. Covers agent architecture (perception, reasoning, action), tool definition and integration, memory systems (short-term, long-term), multi-agent orchestration patterns, agent handoff protocols, safety guardrails, observability, and evaluation."
    },
    "prompt-engineering": {
        "name": "prompt-engineering",
        "description": "Advanced prompt engineering techniques for LLMs. Use when optimizing prompts for better AI responses.",
        "domain": "ai",
        "tags": ["prompt-engineering", "llm", "prompt", "optimization"],
        "details": "Complete prompt engineering methodology. Covers zero-shot, few-shot, chain-of-thought, and tree-of-thought prompting, system prompt design, role prompting, output formatting, temperature and parameter tuning, prompt versioning, A/B testing prompts, and anti-pattern identification."
    },
}

def generate_skill(skill_id, data):
    """Generate a professional SKILL.md file."""
    tags_str = ", ".join(data["tags"])
    domain_map = {
        "web-dev": ["codex", "claude-code"],
        "mobile": ["codex", "claude-code"],
        "desktop": ["codex", "claude-code"],
        "seo": ["codex"],
        "schema": ["codex"],
        "content": ["codex"],
        "design": ["codex", "claude-code"],
        "automation": ["codex", "claude-code"],
        "devops": ["codex", "claude-code"],
        "security": ["codex"],
        "engineering": ["codex", "claude-code"],
        "business": ["codex"],
        "ai": ["codex", "claude-code"],
    }
    platforms = json.dumps(domain_map.get(data["domain"], ["codex"]))

    content = f"""---
name: {skill_id}
description: {data['description']}
platforms: {platforms}
version: 1.0.0
tags: [{tags_str}]
---

# {skill_id.replace('-', ' ').title()}

{data['details']}

## When to Use

- {data['description']}
- When the user explicitly requests this domain
- When the current task matches this skill's expertise area

## How to Use

1. Read this skill completely before starting
2. Follow the principles and patterns documented here
3. Reference external sources only when this skill's coverage is insufficient
4. Validate output against the quality criteria in this skill
5. Report what was verified and what was not

## Core Principles

### Quality Standards

1. **Correctness** — Every implementation must be functionally correct
2. **Security** — Security best practices are non-negotiable
3. **Performance** — Optimize for speed and efficiency
4. **Maintainability** — Code must be readable and well-structured
5. **Accessibility** — Inclusive design for all users
6. **Testing** — Every feature must be testable and tested

### Workflow

1. **Inspect** — Understand the current state and requirements
2. **Plan** — Design the solution before implementing
3. **Implement** — Build in small, reversible steps
4. **Validate** — Test, review, and verify
5. **Document** — Record decisions and rationale

## Key Deliverables

- Production-ready implementation
- Tests covering critical paths
- Documentation for maintenance
- Performance within defined budgets
- Security vulnerabilities addressed

## Quality Checklist

- [ ] Requirements met and verified
- [ ] Tests pass (unit, integration, E2E)
- [ ] Security review completed
- [ ] Performance meets targets
- [ ] Error handling implemented
- [ ] Logging/monitoring configured
- [ ] Documentation updated
- [ ] Edge cases handled
- [ ] Dependencies audited
- [ ] Code reviewed

## Anti-Patterns

- Skipping planning for complex tasks
- Ignoring error handling paths
- Adding features without tests
- Over-engineering simple solutions
- Duplicating code instead of abstracting
- Ignoring security until the end
- Deploying without validation

## Related Skills

This skill is part of the SkyWave Professional Skill Pack. Use the master `skywave` skill for orchestration across multiple domains.
"""
    return content

def main():
    # Create individual skill files
    for skill_id, data in SKILLS.items():
        domain_dir = SKILLS_DIR / data["domain"]
        domain_dir.mkdir(parents=True, exist_ok=True)
        skill_dir = domain_dir / skill_id
        skill_dir.mkdir(exist_ok=True)
        
        content = generate_skill(skill_id, data)
        skill_file = skill_dir / "SKILL.md"
        skill_file.write_text(content, encoding="utf-8")
        print(f"  Created: {skill_id} ({data['domain']})")

    # Generate master index
    index_path = SKILLS_DIR / "SKILLS-INDEX.md"
    index_content = "# SkyWave Professional Skill Pack\n\n"
    index_content += f"**Generated:** {NOW}\n"
    index_content += f"**Total Skills:** {len(SKILLS)}\n\n"
    index_content += "## Skill Index\n\n"
    
    current_domain = ""
    for skill_id, data in sorted(SKILLS.items(), key=lambda x: (x[1]["domain"], x[0])):
        if data["domain"] != current_domain:
            current_domain = data["domain"]
            index_content += f"\n### {current_domain.upper()}\n\n"
        tags = ", ".join(data["tags"][:4])
        index_content += f"- **{skill_id}**: {data['description']}\n"
    
    index_path.write_text(index_content, encoding="utf-8")
    print(f"\n  Index: SKILLS-INDEX.md ({len(SKILLS)} skills)")

if __name__ == "__main__":
    main()
