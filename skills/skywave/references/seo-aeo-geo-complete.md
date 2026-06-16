# Complete SEO, AEO & GEO Playbook

Use this for any public-facing website, content project, or SEO optimization task.

## 1. SEO AUDIT CHECKLIST

### Technical SEO
- [ ] Crawlability: robots.txt allows important pages, disallows duplicate/thin
- [ ] XML Sitemap: submitted to GSC, all important URLs, <lastmod> accurate
- [ ] Canonical Tags: every page has self-referencing or correct canonical
- [ ] Hreflang: correct for multi-language/region sites
- [ ] 301 Redirects: old URLs → new, no redirect chains
- [ ] 404 Handling: custom 404, no soft 404s
- [ ] HTTPS: valid SSL, HTTP → 301 redirect
- [ ] robots.txt: no disallow of important pages
- [ ] Pagination: rel="next"/"prev" or proper canonical
- [ ] Mobile: responsive, no separate mobile site unless required
- [ ] Core Web Vitals: LCP < 2.5s, CLS < 0.1, INP < 200ms, TTFB < 800ms
- [ ] Schema: correct types, valid JSON-LD, no errors

### On-Page SEO
- [ ] Title Tag: unique, 50-60 chars, primary keyword near front
- [ ] Meta Description: unique, 150-160 chars, includes CTA
- [ ] H1: one per page, includes primary keyword, matches intent
- [ ] H2-H6: logical hierarchy, includes secondary keywords
- [ ] URL: short, descriptive, includes keyword, no stop words
- [ ] Image Alt Text: descriptive, includes keyword when relevant
- [ ] Internal Links: 2-5 relevant links per page, good anchor text
- [ ] External Links: relevant, authoritative, nofollow when needed
- [ ] Content Quality: E-E-A-T signals, original research, depth
- [ ] Keyword Density: natural, not stuffed, LSI terms present
- [ ] Readability: grade level matches audience, short paragraphs
- [ ] Multimedia: images, videos, tables, charts as relevant
- [ ] CTAs: clear, contextual, relevant to page intent

### Content SEO
- [ ] Topic Clusters: pillar page + cluster pages with interlinking
- [ ] Keyword Research: head terms + long-tail + question-based
- [ ] Search Intent: informational, navigational, commercial, transactional
- [ ] Content Freshness: regular updates, last modified dates
- [ ] Entity Coverage: people, places, things, concepts in content
- [ ] Competitor Gap: topics competitors cover that you don't
- [ ] Featured Snippet Opportunity: questions, lists, tables defined

### Local SEO
- [ ] Google Business Profile: claimed, verified, complete, accurate
- [ ] NAP Consistency: name, address, phone same everywhere
- [ ] Local Citations: relevant directories, quality over quantity
- [ ] Local Schema: LocalBusiness, GeoCoordinates, opening hours
- [ ] Local Content: city-specific pages, local events, partnerships
- [ ] Reviews: respond to all, encourage positive reviews

### Off-Page SEO
- [ ] Backlink Profile: quality vs. quantity, toxic backlink removal
- [ ] Anchor Text Diversity: branded, generic, exact match, partial
- [ ] Domain Authority Signals: linking domains, referral traffic
- [ ] Social Signals: shares, mentions (correlation, not ranking factor)

---

## 2. AEO (ANSWER ENGINE OPTIMIZATION)

### Featured Snippet Optimization
- Identify pages ranking #2-5 with snippet potential
- Structure answers as: direct answer in 40-50 words, then expand
- Use bullet lists for list snippets
- Use tables for comparison snippets
- Use step-by-step for how-to snippets
- Mark snippet content with `div class="answer"` or similar

### PAA (People Also Ask) Optimization
- Research PAA questions for target keywords
- Create dedicated FAQ blocks answering these questions
- Use FAQ schema markup
- Keep answers concise (40-60 words)
- Link from FAQ answers to relevant detailed sections

### Voice Search Optimization
- Target conversational long-tail keywords
- Use question format: Who, What, When, Where, Why, How
- Answer in natural language, not keyword-stuffed
- Aim for position zero (featured snippet)
- Schema markup for quick answers

---

## 3. GEO (GENERATIVE ENGINE OPTIMIZATION)

### AI Answer Engine Strategy
Design content for retrieval by ChatGPT, Gemini, Perplexity, Claude, Copilot:

- **Clear Signal**: Put the answer in the first 100 words
- **Entity-Rich**: Repeat key entities naturally throughout
- **Cite Sources**: Link to authoritative external sources
- **Structured Format**: Lists, tables, code blocks, headings
- **Avoid Fluff**: AI engines skip vague marketing language
- **Author Authority**: Show credentials, experience, expertise
- **Update Freshness**: LLMs prefer recently updated content
- **Comprehensive Coverage**: Fully answer the query in one place

### Schema for AI Retrieval
- Use all relevant schema types (see full schema reference)
- Ensure schema matches visible content exactly
- Add `sameAs` links to verify entity identity
- Use `citation`, `hasPart`, `isPartOf` for content relationships

### E-E-A-T Signals for AI
- **Experience**: Original research, case studies, real examples
- **Expertise**: Author bios, credentials, professional history
- **Authoritativeness**: Citations, backlinks, mentions from authoritative sources
- **Trustworthiness**: Clear about: page, contact info, privacy policy, terms

---

## 4. KEYWORD RESEARCH PROCESS

1. **Seed Keywords**: Brainstorm 10-20 core topics
2. **Expand**: Use tools (Ahrefs, SEMrush, GSC, KW Finder, Ubersuggest)
3. **Categorize by Intent**: Info, Nav, Commercial, Transactional
4. **Filter by Volume**: High (1000+), Medium (100-1000), Low (10-100)
5. **Filter by Difficulty**: Easy, Medium, Hard
6. **Map to Topics**: Assign to pillar or cluster content
7. **Map to Pages**: Assign primary keyword to each page
8. **Map to Stages**: Top of funnel, middle, bottom

---

## 5. KEYWORD-TO-INTENT MAP

| Intent | Example | Page Type | Content Style |
|--------|---------|-----------|---------------|
| Informational | "what is X" | Blog, guide | Educational, comprehensive |
| Navigational | "X login" | Sign-in page | Direct, functional |
| Commercial | "best X for Y" | Comparison, review | Comparative, features |
| Transactional | "buy X" | Product page, checkout | Persuasive, conversion |

---

## 6. CONTENT STRATEGY FRAMEWORK

### Pillar-Cluster Model
- 1 Pillar Page (comprehensive guide on broad topic)
- 5-20 Cluster Pages (specific subtopics)
- All interlinked bi-directionally
- Pillar links to all clusters; clusters link back to pillar

### Content Calendar
- Monthly: 1 pillar page, 4-8 cluster pages
- Weekly: 1-2 blog posts
- Ongoing: update top-performing content
- Quarterly: content audit, prune/update thin content

---

## 7. TRACKING & MEASUREMENT

### KPIs
- Organic Traffic (by page, query, device, country)
- Keyword Rankings (top 3, top 10, top 100)
- Click-Through Rate (from SERP)
- Bounce Rate / Engagement Time
- Conversion Rate (organic traffic → goal)
- Core Web Vitals Pass Rate
- Indexed Pages Count
- Backlinks (total, new, lost, referring domains)
- Featured Snippets Captured
- Brand Mentions
- Pages with Schema
- Content Freshness Score

### Tools
- Google Search Console
- Google Analytics 4
- Google PageSpeed Insights
- Ahrefs / SEMrush / Moz
- Screaming Frog / Sitebulb
- Schema.org Validator
- Rich Results Test
- ChatGPT / Gemini / Perplexity (AEO/GEO testing)
