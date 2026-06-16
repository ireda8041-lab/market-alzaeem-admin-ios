# Analytics & Conversion — Complete Reference

## 1. ANALYTICS TOOLS

### Recommendations
| Use Case | Recommended |
|----------|-------------|
| Basic web analytics | Plausible, Fathom, Umami |
| Advanced marketing | GA4 + GTM |
| Product analytics | PostHog, Amplitude, Mixpanel |
| Session recording | Hotjar, Microsoft Clarity, FullStory |
| A/B testing | VWO, Optimizely, Google Optimize |

---

## 2. EVENT TRACKING PLAN

### Standard Events
| Event | Trigger | Properties |
|-------|---------|------------|
| page_view | Every page load | url, referrer, title, path |
| click | Every click on tracked element | element, text, url, position |
| form_submit | Form submission | form_id, form_name, success |
| scroll_depth | 25%, 50%, 75%, 100% | depth_percentage |
| outbound_click | Click on external link | url, domain, text |
| video_start | Video play | video_title, duration |
| video_complete | Video ends | video_title, duration |
| search | Site search | query, results_count |
| error | JS error | message, source, line |

### E-commerce Events
| Event | Trigger | Properties |
|-------|---------|------------|
| view_item | Product page view | id, name, price, category |
| add_to_cart | Add to cart | id, name, price, quantity |
| remove_from_cart | Remove from cart | id, name, price, quantity |
| begin_checkout | Checkout start | items, total |
| add_shipping_info | Shipping info entered | shipping_tier, cost |
| add_payment_info | Payment info entered | payment_type |
| purchase | Successful purchase | transaction_id, total, items, currency |

### Conversion Events
| Event | Trigger | Properties |
|-------|---------|------------|
| sign_up | Account creation | method, source |
| login | User login | method |
| subscribe | Newsletter/email signup | list, source |
| contact_request | Contact form submit | department, source |
| download | File download | file_name, file_type |
| trial_start | Free trial begins | plan, source |
| upgrade | Paid upgrade | from_plan, to_plan, value |
| cta_click | Any CTA click | cta_text, cta_location |

---

## 3. UTM PARAMETERS

### Structure
```
?utm_source=google
&utm_medium=cpc
&utm_campaign=spring_sale
&utm_term=keyword+phrase
&utm_content=ad_variant_a
```

### Standard Sources
| Source | Medium | Campaign |
|--------|--------|----------|
| Google Ads | cpc | campaign_name |
| Organic Search | organic | — |
| Direct | direct | — |
| Facebook | social | campaign_name |
| LinkedIn | social | campaign_name |
| X/Twitter | social | campaign_name |
| Email Newsletter | email | newsletter_name |
| Referral | referral | site_name |

---

## 4. CONVERSION FUNNEL

### Generic Funnel
```
Awareness → Interest → Consideration → Intent → Purchase → Retention
```

### SaaS Funnel
```
Visit → Sign Up → Activate → Subscribe → Retain → Refer
```

### E-commerce Funnel
```
Browse → Product View → Add to Cart → Checkout → Purchase → Repeat
```

---

## 5. CRO (CONVERSION RATE OPTIMIZATION)

### Optimization Checklist
- [ ] Clear value proposition above the fold
- [ ] Single primary CTA per page
- [ ] CTA contrast vs background
- [ ] Urgency elements (limited time, stock)
- [ ] Social proof (testimonials, reviews, logos)
- [ ] Trust signals (security badges, guarantees)
- [ ] Reduced form fields (only essential)
- [ ] Exit-intent offers
- [ ] Mobile-optimized checkout
- [ ] Abandoned cart/flow recovery

### A/B Testing
- One hypothesis at a time
- Statistical significance: 95% confidence
- Minimum sample size: 1000+ visitors per variant
- Run for 2+ weeks (full business cycle)
- Segment results (device, source, new vs returning)

---

## 6. DASHBOARD KPIs

### Acquisition
- Sessions, Users, New Users
- Traffic by Source/Medium
- Traffic by Channel
- Top Landing Pages
- Top Search Queries

### Behavior
- Pages/Session
- Avg Session Duration
- Bounce Rate
- Pages per Session
- Event Counts

### Conversion
- Conversion Rate
- Goal Completions
- Funnel Drop-off
- E-commerce Revenue
- Average Order Value
- Customer Lifetime Value (LTV/LTV)

### Retention
- Returning vs New Visitors
- Session Frequency
- Churn Rate
- Active Users (DAU/WAU/MAU)
- Cohort Retention
