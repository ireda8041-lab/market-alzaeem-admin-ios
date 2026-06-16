# Content & Blog System — Complete Playbook

## 1. CONTENT STRATEGY

### Content Pillar Model
1. Identify 3-10 core topics (pillars) relevant to the business
2. For each pillar, create one comprehensive "page" page (2500-5000 words)
3. Create 5-20 cluster articles linking to/from the pillar
4. Interlink all cluster content

### Topic Research
- **Keyword Research**: Ahrefs, SEMrush, GSC, Ubersuggest
- **Question Research**: AlsoAsked, AnswerThePublic, Reddit, Quora
- **Competitor Analysis**: What topics do competitors cover? What gaps exist?
- **Trend Research**: Google Trends, BuzzSumo, social listening
- **Customer Research**: Support tickets, sales calls, reviews, forums

### Content Audit (for existing sites)
- Identify top-performing pages (traffic, conversions)
- Identify underperforming pages (high bounce, low engagement)
- Find content gaps (topics competitors cover that you don't)
- Check content freshness (last updated, accuracy)
- Remove or consolidate thin content (< 300 words, low value)
- Update outdated information, statistics, links

---

## 2. BLOG ARCHITECTURE

### URL Structure
```
/blog/
/blog/category-name/
/blog/category-name/post-slug/
/blog/author-name/
```

### Categories
- 5-10 broad categories max
- Each post belongs to exactly one primary category
- Categories appear in URL and breadcrumbs
- Category pages have unique content (intro text)

### Tags
- Unlimited, but use sparingly
- No tag pages in sitemap (use noindex)
- Tags for internal navigation only

### Authors
- Each post has a named author
- Author has a profile page with bio
- Author schema markup on all posts
- Author entity linked via Google Knowledge Graph

---

## 3. BLOG POST STRUCTURE

### Post Template
```
Title: [Primary keyword] - [Benefit/angle]
Meta Description: [150-160 chars with keyword + CTA]
Slug: primary-keyword
Category: [One category]
Tags: [2-5 relevant tags]
Author: [Author name]
Featured Image: [1200x628px optimized WebP]
Alt Text: [Descriptive with keyword]

H1: [Same as title or close variant]
Intro: 1-2 paragraphs setting up the problem/question

H2: Section 1
- Paragraphs with examples, data, insights
- Internal link to relevant content

H2: Section 2
- ...content...

H2: Section 3
- ...content...

H2: FAQ (if applicable)
- Q&A format with FAQ schema

H2: Conclusion
- Summary of key points
- Strong CTA (link to product, service, newsletter, etc.)
```

### Content Guidelines
- **Blog posts**: 1500-2500 words for standard, 3000-5000 for pillar
- **Formatting**: Bold key terms, bullet lists (2-7 items), numbered steps (3-10), blockquotes for emphasis
- **Media**: 1 image per 300-500 words, relevant screenshots/diagrams
- **Internal Links**: 3-5 per post, contextual, varied anchor text
- **External Links**: 1-3 per post to authoritative sources
- **CTA**: 1 primary CTA near end, 1 secondary CTA in middle

---

## 4. CONTENT CALENDAR

### Frequency
- New site: 4-8 posts/month for first 3 months
- Established: 2-4 posts/month
- Pillar pages: 1-2/month

### Planning
- Weekly: 1-2 posts
- Monthly: Review analytics, adjust strategy
- Quarterly: Full content audit, refresh top content

### Editorial Process
1. Topic selection (based on keyword research)
2. Outline + keyword mapping
3. First draft
4. Editorial review (voice, accuracy, SEO)
5. Technical review (schema, links, images)
6. Publish + promote

---

## 5. CONTENT QUALITY STANDARDS

### Do
- Write for humans first, search engines second
- Use specific data, examples, and evidence
- Break up text with headings, lists, images
- Link to relevant internal resources
- Use active voice and direct language
- Match the user's search intent exactly
- Include a clear, compelling CTA

### Don't
- Stuff keywords unnaturally
- Write generic, templated content
- Use AI-sounding phrases (delve, navigate, landscape, robust)
- Make unsupported claims
- Publish without proofreading
- Forget meta descriptions and alt text
- Ignore internal linking opportunities

---

## 6. CONTENT CONVERSION

### Blog → Product/Service Linking
- Feature products as solutions to problems discussed
- Use contextual inline links ("Our [Product] helps with this")
- Add "Recommended for you" or "Related solutions" sections
- Create comparison posts (competitor vs your solution)

### Email Capture
- Content upgrades (PDF, checklist, template) for email
- Newsletter signup in posts and sidebar
- Exit-intent popup with lead magnet

### CTA Examples
- Informational: "Learn more about [topic]"
- Commercial: "See how [product] compares"
- Transactional: "Get started free" / "Book a call"
- Engagement: "Join 5,000+ subscribers" / "Share this post"

---

## 7. CONTENT FORMATS

### Article Types
| Type | Description | Length | Best For |
|------|-------------|--------|----------|
| How-to Guide | Step-by-step instructions | 2000-4000 | "how to X" queries |
| Listicle | Curated list with descriptions | 1500-2500 | "best X", "top X" queries |
| Comparison | Side-by-side analysis | 2000-3000 | "X vs Y" queries |
| Ultimate Guide | Comprehensive resource | 4000-8000 | Broad informational queries |
| Case Study | Real customer results | 1000-2000 | Bottom-of-funnel |
| Pillar Page | Complete topic coverage | 3000-5000 | Hub for topic cluster |
| What is | Definition + explanation | 1000-2000 | "what is X" queries |
| Interview | Expert Q&A | 1500-2500 | Authority building |
| Data Study | Original research | 2000-4000 | Linkable assets |
| Checklist | Actionable list | 500-1500 | Quick reference |

---

## 8. MULTIMEDIA OPTIMIZATION

### Images
- WebP format (with JPEG fallback)
- 1200x628px for featured images
- Descriptive file names (seo-keyword.jpg)
- Alt text with keyword (when relevant)
- Lazy loading with `loading="lazy"`
- Caption under images when useful
- Compress below 100KB

### Video
- Host on YouTube or Vimeo (embed on site)
- Title, description, tags optimized
- Video schema markup
- Transcribe video for SEO content
- Thumbnail with text overlay

### Infographics
- 800-2000px wide
- Embed with alt text
- Include embed code for sharing
- Link back to source page

---

## 9. DISTRIBUTION & PROMOTION

- Social media (LinkedIn, Twitter/X, Facebook, Instagram)
- Email newsletter (weekly digest)
- Syndication (Medium, Dev.to, LinkedIn Articles)
- Outreach (influencers, bloggers, journalists)
- Internal links from existing popular content
- Update old content with links to new content
- Submit to content aggregators and communities
