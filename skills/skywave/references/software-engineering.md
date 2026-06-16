# Software Engineering — Professional Reference

## 1. Architecture Patterns

### Clean Architecture (Hexagonal/Ports & Adapters)
```
┌──────────────────────────────┐
│         Domain Layer         │  ← Entities, Value Objects, Domain Services
├──────────────────────────────┤
│       Application Layer      │  ← Use Cases, Ports (interfaces)
├──────────────────────────────┤
│      Infrastructure Layer    │  ← Adapters (DB, API, File, Queue)
├──────────────────────────────┤
│         Presentation         │  ← UI, Controllers, API endpoints
└──────────────────────────────┘
```

**Rules:**
- Inner layers have NO dependencies on outer layers
- Dependencies point INWARD
- Domain layer has zero external dependencies
- Use cases orchestrate domain + infrastructure via ports

### Domain-Driven Design (DDD)
- **Entity**: Object with identity (id-based equality)
- **Value Object**: Immutable, equality by value
- **Aggregate**: Cluster of entities/value objects with a root
- **Repository**: Collection-like interface for aggregates
- **Domain Event**: Something meaningful that happened
- **Service**: Stateless operations that don't fit entity/vo
- **Factory**: Complex object creation logic

### CQRS (Command Query Responsibility Segregation)
- **Commands**: Writes (mutations) — return void/ID
- **Queries**: Reads — return data, no side effects
- Separate models for read vs write
- Eventual consistency between command and query models

### Event Sourcing
- Store all changes as a sequence of events
- Current state = fold over all events
- Event store is source of truth
- Projections for read models

### Microservices
- Single responsibility per service
- Bounded context (from DDD)
- Service communication: async (events/queue) preferred
- API gateway for external access
- Service discovery, circuit breakers, retries
- Distributed tracing (OpenTelemetry)
- Saga pattern for distributed transactions

---

## 2. SOLID Principles

### S — Single Responsibility
A class/function should have ONE reason to change.

### O — Open/Closed
Open for extension, closed for modification. Use interfaces/abstraction.

### L — Liskov Substitution
Subtypes must be substitutable for their base types.

### I — Interface Segregation
Many specific interfaces > one general interface.

### D — Dependency Inversion
Depend on abstractions, not concretions. High-level modules don't depend on low-level modules.

---

## 3. Design Patterns

### Creational
| Pattern | Use Case | Example |
|---------|----------|---------|
| Singleton | One instance needed | Config, Logger, DB pool |
| Factory | Object creation varies by context | Payment gateway factory |
| Abstract Factory | Families of related objects | UI theme factory |
| Builder | Complex object construction | Query builder, HTTP request builder |
| Prototype | Clone existing objects | Deep copy with modifications |

### Structural
| Pattern | Use Case | Example |
|---------|----------|---------|
| Adapter | Incompatible interfaces | Third-party API wrapper |
| Decorator | Add behavior dynamically | Middleware, logging decorator |
| Facade | Simplify complex subsystem | Service layer |
| Proxy | Control access | Lazy loading, caching proxy |
| Composite | Tree structures | UI component tree, file system |

### Behavioral
| Pattern | Use Case | Example |
|---------|----------|---------|
| Observer | State change notifications | Event emitter, pub/sub |
| Strategy | Interchangeable algorithms | Sorting, payment methods |
| Command | Encapsulate requests | Undo/redo, task queue |
| Chain of Responsibility | Request processing pipeline | Middleware chain |
| State | Object behavior changes with state | Order status workflow |
| Mediator | Decouple components | Chat room, form coordinator |
| Template Method | Algorithm skeleton with overridable steps | Data processing pipeline |

---

## 4. Error Handling

### Result Pattern (Rust/Go inspired)
```typescript
type Result<T, E = Error> = { ok: true; value: T } | { ok: false; error: E };

function divide(a: number, b: number): Result<number> {
  if (b === 0) return { ok: false, error: new Error("Division by zero") };
  return { ok: true, value: a / b };
}
```

### Error Hierarchy
```
AppError
├── ValidationError     — Invalid input
├── AuthError           — Authentication/authorization
├── NotFoundError       — Resource not found
├── ConflictError       — Duplicate, state conflict
├── RateLimitError      — Too many requests
├── ExternalServiceError — Third-party failure
└── InternalError       — Unexpected system failure
```

### Logging Levels
```typescript
FATAL — System unusable (process exits)
ERROR — Definitely broken, needs human intervention
WARN  — Something unexpected but recoverable
INFO  — Normal operations (startup, shutdown, milestones)
DEBUG — Detailed diagnostic info
TRACE — Step-by-step execution flow
```

---

## 5. Testing Strategy

### Test Pyramid
```
    ╱╲
   ╱ E2E ╲        ← 5-10% — Critical user flows
  ╱────────╲
 ╱Integration╲     ← 20-30% — API, DB, external services
╱──────────────╲
╱   Unit Tests   ╲  ← 60-75% — Pure logic, utilities, edge cases
```

### Coverage Targets
- Unit: 80%+ line coverage
- Integration: all critical paths + error paths
- E2E: all user journeys (happy path + error states)

### Testing Principles
- Test behavior, not implementation
- One assertion per test (or one concept)
- Arrange → Act → Assert (AAA)
- Avoid mocks for simple tests; use real objects
- Use Fakes over Mocks when possible
- Test the public API, not private methods
- Write tests before code (TDD) for complex logic

---

## 6. API Design Standards

### REST Conventions
```
GET    /api/v1/resource          — List (paginated)
POST   /api/v1/resource          — Create
GET    /api/v1/resource/:id      — Read
PATCH  /api/v1/resource/:id      — Partial update
PUT    /api/v1/resource/:id      — Full update
DELETE /api/v1/resource/:id      — Delete

Query params: ?page=1&per_page=20&sort=created_at&order=desc&filter=status:active
Response format: { data: [...], meta: { page, per_page, total, total_pages } }
Error format: { error: { code: "VALIDATION_ERROR", message: "...", details: [...] } }
```

### GraphQL
- Queries for reads, Mutations for writes, Subscriptions for real-time
- Input types for complex mutation arguments
- DataLoader for N+1 prevention
- Pagination: connection spec (cursor-based)
- Error handling: errors array with extensions

### gRPC
- Protocol Buffers for definition
- Unary, Server Streaming, Client Streaming, Bidirectional
- Health check protocol
- Interceptors for auth, logging, metrics
- Deadline/timeout propagation

---

## 7. Database Design

### Normalization (3NF)
1NF: Atomic columns, no repeating groups
2NF: 1NF + all non-key columns depend on full primary key
3NF: 2NF + no transitive dependencies

### Indexing Strategy
- Index foreign keys (JOIN performance)
- Index columns used in WHERE, ORDER BY, GROUP BY
- Composite indexes for multi-column queries (column order matters)
- Partial indexes for filtered queries
- Covering indexes for query-only access
- Avoid over-indexing (write performance cost)

### Migration Strategy
- One migration file per change
- Reversible (up + down)
- Test migrations in CI
- Never edit existing migrations (create a new one)
- Zero-downtime migrations for production
- Backward-compatible schema changes

---

## 8. Performance Patterns

### Caching Strategy
```
┌─────────┐     ┌──────────┐     ┌───────────┐
│ Browser │────▶│   CDN    │────▶│  App Cache │
└─────────┘     └──────────┘     └───────────┘
                                        │
                                  ┌─────▼──────┐
                                  │ Redis/Memcached│
                                  └─────┬──────┘
                                        │
                                  ┌─────▼──────┐
                                  │  Database   │
                                  └────────────┘
```

### Caching Patterns
- **Cache Aside**: App reads cache → miss → reads DB → writes cache
- **Read Through**: Cache layer reads DB on miss
- **Write Through**: Write to cache + DB synchronously
- **Write Behind**: Write to cache, async write to DB
- **Cache Invalidation**: TTL, event-based, manual

### Concurrency Patterns
- Optimistic locking (version number)
- Pessimistic locking (SELECT FOR UPDATE)
- Distributed locks (Redis Redlock)
- Queue-based load leveling
- Circuit breaker pattern
- Bulkhead pattern (resource isolation)
