---
name: clean-architecture
description: Clean Architecture and Domain-Driven Design implementation. Use when architecting any new software project or refactoring existing code.
platforms: ["codex", "claude-code"]
version: 1.0.0
tags: [architecture, clean-architecture, ddd, solid, patterns]
---

# Clean Architecture

Complete clean architecture implementation. Covers domain layer (entities, value objects), application layer (use cases, ports), infrastructure layer (adapters, repositories), dependency inversion, SOLID principles, aggregate design, domain events, and project structure conventions.

## When to Use

- Clean Architecture and Domain-Driven Design implementation. Use when architecting any new software project or refactoring existing code.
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
