# Automation & Workflow Playbook

## 1. N8N WORKFLOW DESIGN

### Core Concepts
- **Nodes**: Individual operations (trigger, action, webhook, HTTP request)
- **Workflows**: Connected nodes forming an automation pipeline
- **Credentials**: API keys, tokens, authentication for services
- **Execution**: Each workflow run processes data through connected nodes
- **Webhook**: Trigger workflow from external services via HTTP POST
- **Scheduling**: Cron-based or interval-based execution

### Common Node Types
- **Triggers**: Webhook, Schedule (cron), Email (IMAP), RSS, Form
- **Actions**: HTTP Request, Send Email, Database (Postgres, MySQL), File operations
- **Logic**: IF, Switch, Merge, Split, Loop, Wait
- **Data**: Set, Get, Function, Code (JavaScript/Python), Aggregation
- **AI**: OpenAI, Claude, GPT nodes, Vector Store, Embeddings
- **Services**: Slack, Discord, Telegram, Google Sheets, Airtable, Notion, HubSpot

### Workflow Patterns

**Webhook → Process → Respond**
- External service sends data via webhook
- Process and transform data
- Respond with result or status

**Schedule → Fetch → Transform → Store**
- Cron trigger at regular intervals
- Fetch data from API
- Transform/clean data
- Store in database

**Event → Enrich → Route**
- Event triggers workflow
- Enrich data with additional API calls
- Route to appropriate service based on conditions

**Form → Validate → Notify → Log**
- Form submission via webhook
- Validate data
- Notify team (Slack, email)
- Log to spreadsheet or database

### Error Handling
- **Retry**: Auto-retry on failure (configurable attempts + backoff)
- **Error Workflow**: Trigger separate workflow on error
- **Fallback**: Default values when data is missing
- **Logging**: Capture errors and execution data

### Best Practices
- Use small, focused workflows (one job per workflow)
- Name nodes descriptively
- Use credentials instead of raw API keys
- Set proper error handling on every workflow
- Use environment variables for configuration
- Monitor failed executions regularly
- Use sub-workflows for reusable logic

---

## 2. PLAYWRIGHT AUTOMATION

### Commands
```javascript
// Navigation
await page.goto('https://example.com');
await page.goto('https://example.com', { waitUntil: 'networkidle' });

// Locators
await page.locator('button:has-text("Submit")').click();
await page.getByRole('button', { name: 'Submit' }).click();
await page.getByPlaceholder('Enter email').fill('user@example.com');
await page.getByTestId('submit-button').click();

// Assertions
await expect(page).toHaveTitle('Expected Title');
await expect(page.locator('.success')).toBeVisible();
await expect(page.locator('table')).toContainText('Expected Data');

// Screenshots
await page.screenshot({ path: 'screenshot.png', fullPage: true });

// Network
await page.route('**/api/**', route => route.fulfill({ body: mockData }));
const [response] = await Promise.all([
  page.waitForResponse('**/api/submit'),
  page.getByText('Submit').click()
]);
```

### Use Cases
- **Testing**: E2E, form validation, user flows, visual regression
- **Scraping**: Data extraction, monitoring, content aggregation
- **Automation**: Form filling, document generation, cross-browser checks
- **Monitoring**: Uptime checks, performance measurement, content verification

---

## 3. GITHUB ACTIONS

### Basic Structure
```yaml
name: CI/CD Pipeline
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm ci
      - run: npm test
      - run: npm run build
```

### Common Workflows
- **CI**: Lint → test → build on push/PR
- **CD**: Build → test → deploy on merge to main
- **Release**: Tag → build → publish to npm/registry
- **Cron**: Scheduled tasks (cleanup, reports, updates)
- **Security**: Dependency audit, SAST, secrets scanning
- **Automation**: Issue labeling, PR review, stale management

---

## 4. MCP SERVER CREATION

### Structure
```
mcp-server/
├── src/
│   ├── index.ts          # Server entry point
│   ├── tools/            # Tool definitions
│   ├── resources/        # Resource handlers
│   └── utils/            # Helpers
├── package.json
└── tsconfig.json
```

### Tool Definition
```typescript
server.tool(
  "tool-name",
  "Tool description",
  {
    param1: z.string().describe("Parameter description"),
    param2: z.number().optional()
  },
  async ({ param1, param2 }) => {
    // Logic
    return { content: [{ type: "text", text: result }] };
  }
);
```

### Resource Definition
```typescript
server.resource(
  "resource-name",
  "resource://path/{param}",
  async (uri, { param }) => {
    return { contents: [{ uri: uri.href, text: content }] };
  }
);
```

---

## 5. CUSTOM AUTOMATION PATTERNS

### API Integration Pattern
```
Input → Validate → Authenticate → Fetch → Transform → Store → Respond
```

### Data Pipeline Pattern
```
Extract (API/DB/File) → Transform (clean, map, enrich) → Load (DB/API/File)
```

### Notification Pattern
```
Event (webhook/schedule/change) → Check condition → Format message → Send (Slack/Email/SMS)
```

### Content Generation Pattern
```
Plan (topic, keywords, brief) → Research → Draft → Review → Publish → Distribute
```

### Monitoring Pattern
```
Check (HTTP/DB/API) → Compare (threshold/expected) → Alert if failed → Log → Report
```
