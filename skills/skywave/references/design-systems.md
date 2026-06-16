# Design Systems — Professional Reference

## 1. Design Token Architecture

### Token Categories
```yaml
global:
  color:
    primary: { value: "#0066FF" }
    secondary: { value: "#7C3AED" }
    neutral: { value: "#1A1A1A" }
    background: { value: "#FFFFFF" }
    surface: { value: "#F5F5F5" }
    text: { value: "#1A1A1A" }
    text-secondary: { value: "#666666" }
    border: { value: "#E5E5E5" }
    error: { value: "#DC2626" }
    success: { value: "#16A34A" }
    warning: { value: "#F59E0B" }
    info: { value: "#3B82F6" }
  spacing:
    0: { value: "0px" }
    1: { value: "4px" }
    2: { value: "8px" }
    3: { value: "12px" }
    4: { value: "16px" }
    5: { value: "20px" }
    6: { value: "24px" }
    8: { value: "32px" }
    10: { value: "40px" }
    12: { value: "48px" }
    16: { value: "64px" }
    20: { value: "80px" }
    24: { value: "96px" }
  typography:
    font-family: { value: "Inter, system-ui, sans-serif" }
    font-family-mono: { value: "JetBrains Mono, monospace" }
    font-size-xs: { value: "0.75rem" }
    font-size-sm: { value: "0.875rem" }
    font-size-base: { value: "1rem" }
    font-size-lg: { value: "1.125rem" }
    font-size-xl: { value: "1.25rem" }
    font-size-2xl: { value: "1.5rem" }
    font-size-3xl: { value: "1.875rem" }
    font-size-4xl: { value: "2.25rem" }
    font-size-5xl: { value: "3rem" }
    font-size-6xl: { value: "3.75rem" }
  font-weight:
    normal: { value: "400" }
    medium: { value: "500" }
    semibold: { value: "600" }
    bold: { value: "700" }
  line-height:
    tight: { value: "1.1" }
    normal: { value: "1.5" }
    relaxed: { value: "1.75" }
  radius:
    none: { value: "0px" }
    sm: { value: "4px" }
    md: { value: "8px" }
    lg: { value: "12px" }
    xl: { value: "16px" }
    full: { value: "9999px" }
  shadow:
    sm: { value: "0 1px 2px rgba(0,0,0,0.05)" }
    md: { value: "0 4px 6px rgba(0,0,0,0.07)" }
    lg: { value: "0 10px 15px rgba(0,0,0,0.1)" }
    xl: { value: "0 20px 25px rgba(0,0,0,0.15)" }
  breakpoint:
    sm: { value: "640px" }
    md: { value: "768px" }
    lg: { value: "1024px" }
    xl: { value: "1280px" }
    2xl: { value: "1536px" }
```

## 2. Component Library

### Core Components
```
Button           — variant (primary/secondary/ghost/danger), size (sm/md/lg), loading, disabled, icon
Input            — label, placeholder, error, helper, disabled, prefix, suffix, password-toggle
Select           — label, options, placeholder, error, disabled, searchable, multi
Textarea         — label, placeholder, error, disabled, rows, maxLength
Checkbox         — label, checked, indeterminate, error, disabled
Radio            — label, checked, error, disabled, group
Switch           — label, checked, disabled, loading
Modal            — title, size, closeable, footer, overlay-click-close
Drawer           — title, position (left/right), size, closeable
Toast            — variant (success/error/warning/info), duration, dismissable, action
Tooltip          — content, position (top/bottom/left/right), delay
Popover          — content, trigger (click/hover), position
Dropdown Menu    — items, sections, dividers, icons, shortcuts
Tabs             — variant (underline/pills/buttons), orientation
Accordion        — multiple, default-open, icon
Card             — padding, shadow, hover, clickable
Table            — sort, filter, pagination, select, sticky-header
Badge            — variant, size, dot, count
Avatar           — image, initials, size, status-dot
Progress Bar     — value, indeterminate, variant, label
Skeleton         — variant (text/card/avatar/table), count
Empty State      — icon, title, description, action
Error State      — title, description, retry-action
Loading State    — spinner, skeleton, progress
Pagination       — page, total, pageSize, siblings
Breadcrumb       — items, home-icon, separator
Alert            — variant, title, description, dismissable, action
Form             — validation, submission, field-array, wizard
Date Picker      — single, range, presets, min/max
File Upload      — single, multi, drag-drop, preview, size-limit
Autocomplete     — async, debounce, min-chars, highlight
Rating           — star, heart, custom-icon, half, read-only
Timeline         — items, icon, active, vertical/horizontal
Stepper          — steps, active, vertical/horizontal, clickable
```

## 3. Theming Architecture

### Theme Structure
```typescript
interface Theme {
  mode: 'light' | 'dark';
  tokens: DesignTokens;
  components: ComponentTheme;
}

interface ComponentTheme {
  Button: {
    base: CSSProperties;
    variants: {
      primary: CSSProperties;
      secondary: CSSProperties;
      ghost: CSSProperties;
      danger: CSSProperties;
    };
    sizes: {
      sm: CSSProperties;
      md: CSSProperties;
      lg: CSSProperties;
    };
    states: {
      hover: CSSProperties;
      active: CSSProperties;
      disabled: CSSProperties;
      loading: CSSProperties;
      focus: CSSProperties;
    };
  };
  // ... similar for all components
}
```

### Dark Mode Strategy
- CSS custom properties for tokens
- `prefers-color-scheme` media query
- Manual toggle with localStorage persistence
- System preference as default
- Smooth transition between modes (300ms)

## 4. Documentation

### Storybook Structure
```
stories/
├── Introduction.mdx
├── GettingStarted.mdx
├── Changelog.mdx
├── tokens/
│   ├── Colors.stories.ts
│   ├── Typography.stories.ts
│   ├── Spacing.stories.ts
│   └── Shadows.stories.ts
├── components/
│   ├── Button/
│   │   ├── Button.stories.ts
│   │   ├── Button.variants.stories.ts
│   │   └── Button.test.ts
│   └── ...
└── patterns/
    ├── Forms.stories.ts
    ├── Navigation.stories.ts
    └── DataDisplay.stories.ts
```

## 5. Component API Standards

```typescript
// Consistent prop naming across all components
interface BaseProps {
  className?: string;
  style?: CSSProperties;
  id?: string;
  'data-testid'?: string;
  'aria-label'?: string;
}

interface DataProps<T> {
  data: T[];
  loading?: boolean;
  error?: Error | null;
  empty?: ReactNode;
  onRetry?: () => void;
}

interface SelectionProps<T> {
  value: T;
  onChange: (value: T) => void;
  defaultValue?: T;
}

interface SizeProps {
  size?: 'sm' | 'md' | 'lg';
}

interface VariantProps {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
}

interface ValidationProps {
  error?: string;
  helper?: string;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
}
```

## 6. Accessibility Requirements

| Component | ARIA Role | Keyboard | Focus |
|-----------|-----------|----------|-------|
| Button | button | Enter/Space | Native |
| Input | textbox | All keys | Native |
| Select | combobox | Arrow keys, Enter | Managed |
| Modal | dialog | Escape, Tab trap | Managed |
| Drawer | dialog | Escape, Tab trap | Managed |
| Tabs | tablist | Arrow keys | Managed |
| Accordion | button (each) | Enter/Space, Arrow | Managed |
| Switch | switch | Enter/Space | Native |
| Tooltip | tooltip | Escape | Hover/Focus |
| Toast | alert | Escape | Auto/managed |
| Table | grid/table | Arrow keys | Managed |
| Menu | menu | Arrow keys, Enter | Managed |
