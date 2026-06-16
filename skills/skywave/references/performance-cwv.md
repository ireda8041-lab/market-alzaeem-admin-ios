# Performance & Core Web Vitals — Complete Reference

## 1. CORE WEB VITALS

| Metric | Good | Needs Improvement | Poor |
|--------|------|-------------------|------|
| LCP | ≤ 2.5s | 2.5s - 4.0s | > 4.0s |
| INP | ≤ 200ms | 200ms - 500ms | > 500ms |
| CLS | ≤ 0.1 | 0.1 - 0.25 | > 0.25 |
| FID | ≤ 100ms | 100ms - 300ms | > 300ms |
| TTFB | ≤ 800ms | 800ms - 1.8s | > 1.8s |

## 2. LCP OPTIMIZATION

### Largest Contentful Paint
- **Images**: WebP/AVIF, responsive srcset, lazy loading, CDN, preload hero image
- **Fonts**: `font-display: swap`, preload, subset fonts, self-host
- **Server**: SSR/SSG, CDN, caching, TTFB optimization, edge rendering

### Action items
- [ ] Optimize hero image (WebP/AVIF, compress, resize)
- [ ] Add `fetchpriority="high"` to LCP image
- [ ] Preload LCP image with `<link rel="preload">`
- [ ] Minimize render-blocking resources
- [ ] Defer non-critical CSS/JS
- [ ] Use CDN for static assets
- [ ] Enable text compression (Brotli)

## 3. CLS OPTIMIZATION

### Cumulative Layout Shift
- **Images**: Explicit width/height or aspect-ratio CSS
- **Fonts**: `font-display: swap`, size-adjust
- **Ads/Embeds**: Reserve space, use containers
- **Dynamic Content**: Pre-measure, use placeholders
- **Animations**: Only use transform/opacity (no layout-triggering props)

### Action items
- [ ] Add width/height to all images and videos
- [ ] Set `aspect-ratio` CSS for responsive media
- [ ] Use `font-display: swap` for all web fonts
- [ ] Reserve space for embeds (iframes, widgets)
- [ ] Reserve space for ads with container
- [ ] Avoid inserting content above existing content
- [ ] Use stable table/column widths

## 4. INP OPTIMIZATION

### Interaction to Next Paint
- **Event Handlers**: Keep under 50ms, debounce/throttle
- **Main Thread**: Break up long tasks, use `requestIdleCallback`
- **JavaScript**: Code splitting, lazy load, tree shake
- **Rendering**: Avoid forced reflow, batch DOM updates
- **Web Workers**: Heavy computation off main thread

### Action items
- [ ] Optimize event handlers (avoid setTimeout in handlers)
- [ ] Break up long tasks (> 50ms)
- [ ] Use `isInputPending()` for interruptible tasks
- [ ] Defer non-critical JavaScript
- [ ] Use passive event listeners for scroll/touch
- [ ] Avoid forced synchronous layouts
- [ ] Use `content-visibility: auto` for below-fold content

## 5. ADDITIONAL OPTIMIZATIONS

### Images
- Format: WebP with JPEG fallback, AVIF for supported browsers
- Responsive: `srcset` with multiple sizes
- Lazy loading: `loading="lazy"` for below-fold
- CDN: Image optimization service (Cloudinary, imgix, Cloudflare)
- Blur placeholder: small base64 or low-res version

### Fonts
- `font-display: swap` — show fallback font, swap when loaded
- Preload main fonts
- Subset fonts (only needed characters)
- Variable fonts for fewer files
- Self-host fonts (no external requests)

### JavaScript
- Code splitting (dynamic imports)
- Tree shaking (unused code removal)
- Minification + compression
- Module/nomodule pattern for modern browsers
- Async/defer for non-critical scripts

### CSS
- Critical CSS inline in `<head>`
- Purge unused CSS (Tailwind JIT)
- Minification
- Avoid @import

### Caching
- Static assets: immutable cache (1 year)
- HTML: short TTL (CDN + SWR)
- API: CDN cache or service worker
- ETag/Last-Modified for validation

### Server/Network
- CDN for static + dynamic (edge cache)
- HTTP/2 or HTTP/3 multiplexing
- Brotli compression (better than gzip)
- Keep-Alive connections
- Reduce redirects
- Preconnect to third-party origins

## 6. MEASUREMENT

### Tools
- **Lab**: Lighthouse, PageSpeed Insights, WebPageTest
- **Field**: Chrome UX Report, GSC Core Web Vitals, RUM (Real User Monitoring)
- **Library**: `web-vitals` npm package for RUM

### RUM Implementation
```javascript
import { onLCP, onINP, onCLS } from 'web-vitals';

onLCP(metric => sendToAnalytics(metric));
onINP(metric => sendToAnalytics(metric));
onCLS(metric => sendToAnalytics(metric));
```

### Budget
- JS bundle: < 200KB (gzipped)
- CSS bundle: < 50KB (gzipped)
- Total page weight: < 1MB
- Total requests: < 50
- Lighthouse score: 90+ all categories
