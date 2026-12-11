# ADR-001: Independent Background Processing Architecture

**Status:** Proposed  
**Decision Date:** 27 November 2026  
**Category:** Backend Architecture / Infrastructure

## 1. Context

The AI chat application requires an independent processing layer for generating supporting data such as:

- Conversation topics and titles.
- Keywords and tags.
- Conversation summaries.
- Other derived metadata.

Metadata generation must not block the primary AI response or depend on the browser session or HTTP request lifecycle.

The application is currently deployed on Vercel, but the background processing infrastructure must remain portable across Vercel, VPS, Railway, Render, and other Node.js hosting platforms.

## 2. Decision

Adopt a **standalone, Dockerized Node.js worker using BullMQ and Redis**.

Use Upstash Redis initially as the managed queue backend.

Keep the worker independent of the Next.js application and hosting-provider-specific APIs.

### Selected technology stack

| Component                   | Technology                                    |
| --------------------------- | --------------------------------------------- |
| Queue library               | BullMQ OSS                                    |
| Queue backend               | Upstash Redis                                 |
| Worker runtime              | Node.js + TypeScript                          |
| Packaging                   | Docker                                        |
| AI provider                 | Gemini API                                    |
| ORM                         | Prisma                                        |
| Primary database            | PostgreSQL                                    |
| Current application hosting | Vercel                                        |
| Worker hosting              | Vercel Daemons or another compatible platform |

## 3. Architecture

```mermaid
flowchart TD
    A[Next.js Application] --> B[AI Chat Generation]
    B --> C[Persist Assistant Response]
    C --> D[message_completed Event]
    D --> E{First Conversation Turn?}
    E -->|Yes| F[Queue Producer]
    E -->|No| G[Skip]
    F --> H[BullMQ]
    H <--> I[Upstash Redis]
    H --> J[Independent Node.js Worker]
    J --> K[Retrieve Conversation via Prisma]
    K --> L[Generate Metadata using Gemini]
    L --> M[Validate JSON]
    M --> N[Persist Metadata in PostgreSQL]
```

### Processing workflow

1. User sends the first message.
2. AI generates and streams its response.
3. Persist the completed assistant response.
4. Emit `message_completed`.
5. Verify that metadata generation has not already been scheduled.
6. Publish a job containing `chatId` and `messageId`.
7. BullMQ stores and manages the job through Redis.
8. Independent worker consumes the job.
9. Worker retrieves conversation data from PostgreSQL.
10. Gemini generates structured metadata.
11. Validate the result and persist it using Prisma.
12. Mark metadata generation as completed.

## 4. Alternatives Considered

| Alternative            | Decision     | Reason                                                           |
| ---------------------- | ------------ | ---------------------------------------------------------------- |
| Vercel Queues          | Rejected     | More tightly coupled to Vercel infrastructure                    |
| Cloudflare Queues      | Rejected     | Different queue implementation and runtime model                 |
| BullMQ + Upstash       | **Selected** | Portable Node.js worker and mature queue ecosystem               |
| PostgreSQL-based queue | Deferred     | Avoid introducing additional implementation complexity initially |
| Custom Redis queue     | Rejected     | Unnecessary maintenance of queue lifecycle and retry logic       |

### Rationale

BullMQ provides job lifecycle management, retries, concurrency, delayed execution, and scheduling.

Docker allows the same worker implementation to run across different hosting environments.

Redis provides shared queue state and coordination between producers and consumers.

## 5. Portability and Vendor Independence

The architecture must avoid direct dependencies on Vercel-specific worker APIs.

Portability requirements:

- Package the worker as a standalone Docker image.
- Use standard Node.js APIs.
- Keep queue producers separate from business logic.
- Keep processors independent of BullMQ.
- Configure infrastructure through environment variables.
- Use Redis-compatible connections.
- Avoid relying on local filesystem persistence.
- Keep PostgreSQL as the source of truth.

### Future deployment options

| Component   | Current        | Migration options                      |
| ----------- | -------------- | -------------------------------------- |
| Application | Vercel         | Any Next.js-compatible host            |
| Redis       | Upstash        | Redis Cloud, Valkey, self-hosted Redis |
| Worker      | Vercel Daemons | Railway, Render, Fly.io, VPS           |
| Database    | PostgreSQL     | Managed or self-hosted PostgreSQL      |

Moving the worker should require infrastructure configuration changes rather than rewriting business logic.

## 6. Reliability and Failure Handling

### Idempotency

- Use stable job identifiers.
- Prevent duplicate metadata generation.
- Claim processing atomically in PostgreSQL.
- Make database updates safe to repeat.

### Retries

- Configure bounded retry attempts.
- Use exponential backoff.
- Distinguish transient failures from permanent failures.

### Processing status

```ts
type MetadataStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
```

### Data consistency

Persist the assistant response before publishing its metadata job.

Consider implementing the Transactional Outbox Pattern to prevent lost jobs if database persistence succeeds but queue publishing fails.

## 7. Security

- Store Redis credentials in environment variables.
- Never expose Redis credentials to client-side code.
- Restrict database and Gemini credentials to the worker.
- Validate queue payloads.
- Verify conversation ownership where applicable.
- Avoid putting sensitive conversation content directly into queue payloads.

## 8. Consequences

### Positive

- Background processing independent of chat sessions.
- No dependency on permanent HTTP connections.
- Independent scaling of chat and worker workloads.
- Portable worker deployment.
- Reusable infrastructure for future background jobs.
- Mature retry and concurrency management.

### Negative

- Additional Redis infrastructure and operational cost.
- Separate worker deployment and monitoring.
- Eventual consistency between chat completion and metadata availability.
- Additional handling required for duplicate deliveries and failed jobs.
- Redis migration requires queue-state migration planning.

## 9. Deployment Strategy

### Development

- Run Next.js locally.
- Use Docker Redis or Upstash.
- Run the BullMQ worker as a separate Node.js process.

### Production

- Deploy Next.js on Vercel.
- Use Upstash Redis for queue storage.
- Deploy the Dockerized worker on Vercel Daemons or another compatible worker host.
- Persist all application data through PostgreSQL and Prisma.

## 10. Acceptance Criteria

- [ ] Chat streaming does not wait for metadata generation.
- [ ] Metadata generation is triggered after the first completed conversation turn.
- [ ] Queue jobs survive browser disconnection.
- [ ] Worker retrieves persisted data independently.
- [ ] Gemini generates schema-valid metadata.
- [ ] Metadata is persisted using Prisma.
- [ ] Duplicate jobs do not cause duplicate side effects.
- [ ] Failed jobs support automatic retries.
- [ ] Worker supports graceful shutdown.
- [ ] The same Dockerized worker can run outside Vercel.
- [ ] No Vercel-specific API is required by the processing logic.

## 11. Final Decision

Adopt **BullMQ OSS + Upstash Redis + a standalone Dockerized Node.js worker**.

Use Vercel for the current application and an eligible worker hosting option for background execution.

Keep the queue implementation, processing logic, and deployment configuration separate.

**Architectural principle: The background processing layer must remain independently deployable and replaceable without changing the primary AI chat application or metadata-generation business logic.**
