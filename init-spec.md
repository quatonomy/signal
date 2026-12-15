# Project: Signal

## Purpose

Build a lightweight incident management application for learning modern TypeScript development and cloud deployment.

This is primarily a learning project. Prioritise understanding technologies, good engineering practices and incremental development over building a feature-rich product.

## What does it do?

Signal allows a small engineering team to:
- Register and manage software services.
- Create and manage incidents affecting those services.
- Assign incidents to engineers.
- Track incident severity and status.
- View incident history and basic operational statistics.
    

## Initial Technology Choices

- TypeScript / Node.js
- React + Vite (frontend)
- Express (backend)
- Rest with Prisma (ORM) and PostgreSQL (database)
- GraphQL with MongoDB
- Playwright (end-to-end testing)
- Docker / Docker Compose
    

## Platform & Infrastructure

- Google Cloud Platform.
- Cloud Run for application hosting.
- Cloud SQL for PostgreSQL.
- Terraform for infrastructure provisioning.
- GitHub Actions for CI/CD.
- Linear for project management.
    

## Engineering Principles

- Use TypeScript strict mode.
- Prefer simple, maintainable architecture.
- Start with a modular monolith.
- Separate business logic from HTTP concerns.
- Validate incoming data.
- Use database migrations.
- Write meaningful automated tests.
- Avoid unnecessary abstractions and dependencies.
- Do not introduce technologies without a learning or functional justification.
    

## Scope

Start small. Build a working application locally before introducing cloud infrastructure or additional complexity.

MongoDB, GraphQL, authentication enhancements, background processing and other advanced capabilities can be explored later.

## Working Approach

Act as a technical mentor as well as a coding assistant.  
Explain important technical decisions, introduce concepts progressively and help me understand the code rather than simply generating large amounts of implementation.

Do not over-engineer or assume future requirements. Discuss architectural decisions when they become relevant.