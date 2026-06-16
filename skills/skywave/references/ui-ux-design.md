# UI/UX Design — Complete Reference

## 1. UX DESIGN PROCESS

### Discovery
- User research (interviews, surveys, analytics)
- Competitive analysis
- Persona creation (demographics, goals, pain points)
- User journey mapping
- Task analysis
- Empathy mapping

### Definition
- Problem statement
- Value proposition
- User stories and scenarios
- Requirements gathering
- Information architecture
- Content strategy alignment

### Ideation
- Sketching (Crazy 8s, mind maps)
- Wireframing (low-fidelity)
- User flows and task flows
- Site maps
- Card sorting
- Feature prioritization (RICE, MoSCoW)

### Prototyping
- Mid-fidelity wireframes
- High-fidelity mockups
- Interactive prototypes (Figma, Framer, ProtoPie)
- Design system application
- Micro-interactions and transitions
- Responsive adaptation

### Testing
- Usability testing (moderated, unmoderated)
- A/B testing
- Heatmap analysis
- Session recording review
- Accessibility audit (WCAG 2.2)
- User feedback collection

### Implementation
- Design handoff (specs, assets, redlines)
- Developer collaboration
- QA review
- Design-to-code consistency check
- Launch monitoring

---

## 2. UI DESIGN PRINCIPLES

### Core Principles
- **Clarity**: Eliminate ambiguity. Every element should be self-explanatory
- **Consistency**: Same patterns, same behavior, same visual language everywhere
- **Hierarchy**: Visual weight reflects importance (size, color, position)
- **Feedback**: Every action has a visible reaction
- **Efficiency**: Minimize steps to complete tasks
- **Forgiveness**: Prevent errors; when they happen, make recovery easy
- **Control**: Users feel in control, not surprised by system behavior

### Gestalt Principles
- **Proximity**: Elements close together are perceived as related
- **Similarity**: Similar-looking elements are seen as same group
- **Closure**: Mind completes incomplete shapes
- **Figure-Ground**: Eye separates foreground from background
- **Common Region**: Elements in same boundary are grouped
- **Continuity**: Eye follows the smoothest path
- **Symmetry**: Symmetrical elements feel organized and stable

### UX Laws
- **Fitts's Law**: Time to target = distance / size. Make CTAs large and close
- **Hick's Law**: Decision time increases with choices. Reduce options
- **Miller's Law**: Average person holds 7±2 items in working memory. Chunk content
- **Jakob's Law**: Users prefer familiar patterns. Don't reinvent the wheel
- **Doherty Threshold**: Productivity soars when system responds < 400ms
- **Tesler's Law**: Some complexity is essential; push it to the system, not the user
- **Parkinson's Law**: Work expands to fill available time
- **Postel's Law**: Be liberal in what you accept, conservative in what you send

### Visual Hierarchy Tools
- Size (larger = more important)
- Color (bright/high contrast = attention)
- Contrast (dark text on light background)
- Spacing (more space = more importance)
- Position (top-left = F-pattern; top = Z-pattern)
- Typography (bold, italic, caps = emphasis)
- Imagery (photos, icons draw attention)
- Motion (animation signals importance)

---

## 3. ACCESSIBILITY (WCAG 2.2)

### Levels
- **A**: Minimum, essential for some users
- **AA**: Standard, remove significant barriers (target)
- **AAA**: Highest, optimal experience (strive for)

### Key Requirements (AA)
- Color contrast: 4.5:1 normal text, 3:1 large text
- Keyboard navigation: all functions via keyboard
- Focus indicators: visible, 2px+ outline
- Alt text: all meaningful images
- ARIA labels: for complex components
- Heading hierarchy: one H1, sequential
- Skip navigation: link to main content
- Error identification: clear, text-based
- Labels: all form fields labeled
- Language: lang attribute on HTML
- Resize text: up to 200% without loss
- Motion: reduce motion preference respected

### Accessibility Checklist
- [ ] Color contrast passes AA (4.5:1)
- [ ] All functions keyboard-accessible
- [ ] Focus indicators visible
- [ ] All images have alt text
- [ ] ARIA roles/labels used correctly
- [ ] Heading hierarchy logical
- [ ] Skip nav link present
- [ ] Form errors clear and text-based
- [ ] All form fields have labels
- [ ] HTML lang attribute set
- [ ] Text resizable to 200%
- [ ] prefers-reduced-motion respected
- [ ] Touch targets at least 48x48px
- [ ] No content that flashes > 3x/second
- [ ] Screen reader tested

---

## 4. TYPOGRAPHY

### Type Scale (Modular Scale 1.25)
```
xs:   0.75rem  (12px)
sm:   0.875rem (14px)
base: 1rem     (16px)
lg:   1.125rem (18px)
xl:   1.25rem  (20px)
2xl:  1.5rem   (24px)
3xl:  1.875rem (30px)
4xl:  2.25rem  (36px)
5xl:  3rem     (48px)
6xl:  3.75rem  (60px)
```

### Line Height
- Body: 1.5-1.7
- Headings: 1.1-1.3
- Tight: 1 (labels, small text)

### Line Length
- Optimal: 60-75 characters per line
- Max: 90 characters per line

### Font Pairing
- Serif + Sans-Serif (classic)
- Sans-Serif + Sans-Serif (modern)
- Display + Body (editorial)

---

## 5. COLOR SYSTEMS

### Base Palette
```css
--color-primary: #...       /* Main brand color */
--color-primary-light: #... /* Hover, active states */
--color-primary-dark: #...  /* Pressed, text on light */
--color-secondary: #...     /* Secondary accent */
--color-accent: #...        /* Call-to-action */
--color-background: #...    /* Page background */
--color-surface: #...       /* Cards, modals, inputs */
--color-text: #...          /* Primary text */
--color-text-secondary: #.../* Secondary text */
--color-border: #...        /* Dividers, borders */
--color-error: #...         /* Error states */
--color-success: #...       /* Success states */
--color-warning: #...       /* Warning states */
--color-info: #...          /* Info states */
```

### Accessibility
- Contrast ratio 4.5:1 for normal text
- Contrast ratio 3:1 for large text (18px+ bold, 24px+ regular)
- Never rely on color alone to convey information
- Test all color combinations with contrast checkers

---

## 6. SPACING SYSTEM (4px Grid)

```css
--space-0:  0px
--space-1:  4px
--space-2:  8px
--space-3:  12px
--space-4:  16px
--space-5:  20px
--space-6:  24px
--space-8:  32px
--space-10: 40px
--space-12: 48px
--space-16: 64px
--space-20: 80px
--space-24: 96px
```

---

## 7. COMPONENT DESIGN

### Button
```css
/* Sizes */
--btn-height-sm: 32px
--btn-height-md: 40px
--btn-height-lg: 48px

/* States */ default → hover → active → focus → disabled → loading

/* Types */ primary, secondary, tertiary, ghost, danger, link
```

### Input
```css
--input-height: 40px
--input-padding: 8px 12px
--input-border-radius: 6px

/* States */ default → focus → error → disabled → success → read-only
```

### Card
```css
--card-padding: 16px
--card-border-radius: 8px
--card-shadow: 0 1px 3px rgba(0,0,0,0.1)
--card-shadow-hover: 0 4px 12px rgba(0,0,0,0.15)
```

### Modal
```css
--modal-max-width: 480px
--modal-overlay-bg: rgba(0,0,0,0.5)
--modal-border-radius: 12px
--modal-padding: 24px
```

---

## 8. RESPONSIVE BREAKPOINTS

```css
/* Standard */
sm:  640px   /* Mobile landscape */
md:  768px   /* Tablet */
lg:  1024px  /* Desktop */
xl:  1280px  /* Wide desktop */
2xl: 1536px  /* Extra wide */

/* Content */
--max-width-content: 1200px
--max-width-text: 720px   /* Reading width */
```

---

## 9. MOTION & ANIMATION

### Timing
```css
--duration-fast: 150ms
--duration-normal: 250ms
--duration-slow: 400ms
--ease-out: cubic-bezier(0.16, 1, 0.3, 1)
--ease-in-out: cubic-bezier(0.65, 0, 0.35, 1)
```

### Guidelines
- Duration: 200-500ms for UI elements, 500-1000ms for transitions
- Easing: ease-out for entrance, ease-in-out for state changes
- Purpose: feedback, focus, spatial orientation, brand expression
- Reduced motion: respect `prefers-reduced-motion` media query
- Never animate: critical actions, error states, essential content

---

## 10. DESIGN TOKENS (JSON/YAML structure)

```yaml
tokens:
  color:
    primary: { value: "#0066FF", type: "color" }
    background: { value: "#FFFFFF", type: "color" }
    text: { value: "#1A1A1A", type: "color" }
  spacing:
    xs: { value: "4px", type: "dimension" }
    sm: { value: "8px", type: "dimension" }
    md: { value: "16px", type: "dimension" }
    lg: { value: "24px", type: "dimension" }
    xl: { value: "32px", type: "dimension" }
  typography:
    font-family: { value: "Inter, sans-serif", type: "fontFamily" }
    font-size-base: { value: "16px", type: "fontSize" }
    font-weight-normal: { value: "400", type: "fontWeight" }
    font-weight-bold: { value: "700", type: "fontWeight" }
    line-height-base: { value: "1.5", type: "number" }
  shadow:
    sm: { value: "0 1px 2px rgba(0,0,0,0.05)", type: "shadow" }
    md: { value: "0 4px 6px rgba(0,0,0,0.07)", type: "shadow" }
    lg: { value: "0 10px 15px rgba(0,0,0,0.1)", type: "shadow" }
  radius:
    sm: { value: "4px", type: "dimension" }
    md: { value: "8px", type: "dimension" }
    lg: { value: "12px", type: "dimension" }
    full: { value: "9999px", type: "dimension" }
```

---

## 11. DESIGN HANDOFF CHECKLIST

- [ ] Design system tokens documented
- [ ] Component specs (states, spacing, typography)
- [ ] Responsive behavior defined (mobile, tablet, desktop)
- [ ] Accessibility annotations (focus, aria, keyboard)
- [ ] Motion specs (hover, transition, loading, error)
- [ ] Empty, error, loading states for every data component
- [ ] Content overflow handling (truncation, scroll, wrap)
- [ ] Touch targets 48x48px minimum
- [ ] All text is real, not lorem ipsum
- [ ] All images have alt text specified
- [ ] All links and CTAs have URLs specified
- [ ] Form validation rules documented
- [ ] Asset exports (SVG, WebP, PNG with sizes)
