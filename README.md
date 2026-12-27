# CloudWise

## 1. Project overview

CloudWise is an educational cloud cost-advisory and workload simulation application for ABES Cloud Hackathon 2026, Problem 2. It compares service and deployment models, five cost options, and hourly capacity needs. **It does not create or provision real cloud infrastructure.**

## 2. Student and problem

- Student name: **TUSHAR CHAUDHARY**
- Roll number: **2500320101245**
- Chosen problem: **Problem 2 — CloudWise**

## 3. Summary

CloudWise compares cloud costs, recommends workload models, and simulates hourly elasticity.

## 4. System parameters

The exact fictional ABES rate card and simulator parameters live in [`src/lib/config.ts`](./src/lib/config.ts).

| Parameter | Value |
|---|---:|
| Month | 30 days / 720 hours |
| IaaS Small | 100 RPS, ₹4/hour, 2 vCPU, 4 GB RAM |
| IaaS Medium | 200 RPS, ₹8/hour, 4 vCPU, 8 GB RAM |
| IaaS Large | 400 RPS, ₹16/hour, 8 vCPU, 16 GB RAM |
| Reserved IaaS discount | 40%, charged for all 720 hours |
| PaaS | 150 RPS per instance, ₹6/hour |
| SaaS | ₹150/user/month |
| On-premise | ₹240,000 per large-server equivalent, amortized over 36 months, plus ₹3,000/month upkeep |
| Storage | ₹2/GB-month |
| Outbound transfer | ₹5/GB |
| Elasticity | 70% target utilization, at least 1 instance, configured scale-up delay of 1 hour |

The cost model reports compute, storage, and transfer separately. Estimates are educational comparisons, not provider quotations.

## 5. Technical architecture

```mermaid
flowchart LR
  subgraph Browser["User browser"]
    User[User]
    UI[CloudWise Next.js UI]
    Session[(sessionStorage<br/>temporary estimate result)]
    Compare[Compare owned scenarios]
    User --> UI
    UI --> Session
    UI --> Compare
  end

  subgraph Hosting["Next.js application / Vercel deployment"]
    Estimate[POST /api/estimate]
    ScenarioAPI[GET POST /api/scenarios<br/>owner-filtered list and save]
    DeleteAPI[DELETE /api/scenarios/id<br/>owner-checked]
    DetailAPI[GET /api/scenarios/id<br/>public share read]
    DetailPage[/scenario/id<br/>public share page]
    Health[GET /health]
    Calc[Shared validation and cost engine]
    Recs[Recommendation engine]
    Elasticity[24-hour elasticity simulation]
    Owner[HttpOnly owner cookie<br/>SHA-256 hash stored]
    Estimate --> Calc
    Calc --> Recs
    Calc --> Elasticity
    ScenarioAPI --> Calc
    ScenarioAPI --> Owner
    DeleteAPI --> Owner
  end

  Neon[(Neon PostgreSQL<br/>saved_scenarios)]
  UI --> Estimate
  UI --> ScenarioAPI
  UI --> DeleteAPI
  UI --> DetailAPI
  UI --> DetailPage
  ScenarioAPI --> Neon
  DeleteAPI --> Neon
  DetailAPI --> Neon
  DetailPage --> Neon
  Health --> Hosting
```

![CloudWise architecture diagram](docs/cloudwise-architecture.png)

The frontend pages and backend Route Handlers are deployed together as one Next.js application on Vercel. `src/app` contains pages and Route Handlers; `src/components` contains the UI; `src/lib` contains shared calculations, recommendation rules, and server-side database/ownership helpers. Neon Serverless PostgreSQL hosts persistent saved scenarios in JSONB columns in `saved_scenarios`. Estimate results between `/estimate` and `/results` use browser `sessionStorage` as temporary client-side data; they are not persistent database records. No separate cloud file or object storage service is used. The application does not provision IaaS, PaaS, or SaaS resources.

Saved scenario listing and deletion are limited to the browser holding the scenario-owner cookie. Only its SHA-256 hash is stored in Neon. Public `/scenario/{id}` links remain read-only. Older records with no owner hash remain in the database and can be opened by a known share URL, but do not appear in an owner's list and cannot be deleted through the owner API. Clearing the browser's cookies loses access to its owned-scenario list; it does not delete those records.

## 6. Application locations

- **Frontend:** Next.js pages and components in `src/app` and `src/components`, served by Vercel
- **Backend/API:** Next.js Route Handlers in `src/app/api` and `src/app/health`, running in the same Vercel application
- **Database:** Existing Neon Serverless PostgreSQL database through `src/lib/db.ts`
- **Persistent scenario storage:** Neon PostgreSQL `saved_scenarios` JSONB fields
- **Temporary estimate storage:** browser `sessionStorage`
- **File/object storage:** none
- **Deployment:** CloudWise is deployed on Vercel, with its Next.js frontend pages and backend API routes running in the same application.

## 7. Service models

- **IaaS (Infrastructure as a Service):** Rent virtual machines and manage the operating system and application.
- **PaaS (Platform as a Service):** Deploy an application while the platform manages the server environment.
- **SaaS (Software as a Service):** Use a complete provider-managed application; this rate-card model charges per user.

A service model describes **what the customer and provider manage**. CloudWise's recommendations are deterministic educational rules, not a cloud-provider selection or provisioning action.

## 8. Deployment models

- **Public Cloud:** Provider infrastructure reached over a network; CloudWise defaults to it when no campus-only data requirement is stated.
- **Private Cloud:** Infrastructure reserved for one organization; the current rule uses it for campus-only data when neither external-capacity threshold is met.
- **Hybrid Cloud:** Connected private and public environments; the current rule uses it for campus-only data when monthly transfer is at least 1,000 GB or users are at least 200.

## 9. Zero-cost deployment status

The source uses open-source Next.js/React packages and can be configured for provider free tiers. **A zero-cost deployment has not been verified.** No account eligibility, current provider limits, payment-card requirement, or deployed bill has been checked. Free-tier availability and terms can change; confirm them in the actual Vercel and Neon accounts before submission. No paid APIs are required by the estimate calculation code.

## 10. Scaling toward 800 users

The estimator accepts user counts through 800 and above, but user count is not a measured concurrency or load test. The Vercel-hosted application can scale request handling within its plan limits; Neon connection, compute, storage, and request limits still apply. A production plan should be selected from measured usage, not this simulator's fictional rates.

## 11. Likely bottlenecks

Likely first constraints are Neon query/write quotas and latency, followed by scenario-list size, concurrent anonymous scenario creation, and browser chart rendering. The owner cookie prevents cross-owner listing/deletion but is not account authentication or a durable abuse/rate-limit service. **No 800-user load test has been performed.**

## 12. Local setup

PowerShell:

```powershell
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. Estimates work without Neon configuration; saving and retrieving scenarios require one database URL. The API creates/upgrades the scenario table when database access is configured. The SQL setup is also in [`sql/saved-scenarios.sql`](./sql/saved-scenarios.sql). Never commit `.env.local`.

Useful checks:

```powershell
npm run typecheck
npm run lint
npm test
npm run build
```

The optional Neon integration test creates uniquely named test rows and cleans up only those IDs. Run it only against a disposable/test Neon branch after configuring `.env.local`:

```powershell
$env:CLOUDWISE_RUN_DB_TESTS = "1"
npm run test:integration
Remove-Item Env:CLOUDWISE_RUN_DB_TESTS
```

Do not enable this against production data.

## 13. Environment variables

Configure these in `.env.local` for local use or the deployment environment. Do not put real values in Git.

| Variable | Required when | Description |
|---|---|---|
| `NEON_DATABASE_URL` | Saving/listing scenarios | Preferred Neon connection URL. |
| `DATABASE_URL` | Alternative to `NEON_DATABASE_URL` | Existing fallback; configure either database variable, not both. |
| `STUDENT_ROLL_NUMBER` | Submission health metadata | The student's actual roll number; do not use a placeholder in deployment. |
| `GITHUB_COMMIT` | Submission health metadata | Commit identifier for the deployed source. Set it in deployment/CI to the checked-out Git SHA; the app does not infer it from the repository. |

The health endpoint returns HTTP 503 with the missing variable names until both required submission metadata values are configured. `.env.example` contains empty placeholders only.

## 14. API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/estimate` | Validate workload and return recommendations, five cost breakdowns, and 24-hour elasticity. |
| `GET` | `/api/scenarios` | List scenarios owned by the browser's HttpOnly owner cookie. |
| `POST` | `/api/scenarios` | Validate and save a scenario for that browser owner. |
| `GET` | `/api/scenarios/[id]` | Public read by scenario ID for sharing. |
| `DELETE` | `/api/scenarios/[id]` | Delete only a scenario owned by the requesting browser; legacy/unowned IDs are not deletable. |
| `GET` | `/health` | Return roll number, problem number, and deployment commit; return 503 if metadata is incomplete. |

Malformed workload JSON returns 400; invalid workload data returns 422. Missing scenarios return 404. Missing database configuration returns 503, and unexpected database errors return 500 without returning credentials or SQL details.

## 15. Live demo

[https://cloudwise-jet.vercel.app/](https://cloudwise-jet.vercel.app/)

## 16. Health endpoint

[https://cloudwise-jet.vercel.app/health](https://cloudwise-jet.vercel.app/health)

Local: `http://localhost:3000/health`

## 17. GitHub repository

[https://github.com/TusharChaudhary-tcc/CloudWise](https://github.com/TusharChaudhary-tcc/CloudWise)

## 18. Demonstration video

[Unlisted YouTube demonstration video](https://youtu.be/l5MnwsAZoyw)

## 19. Architecture diagram

[View the CloudWise architecture diagram](docs/cloudwise-architecture.png)

## 20. Declaration of individual work

**Student confirmation required:** Before submission, confirm and complete the hackathon's individual-work declaration. Do not submit this statement as confirmed until it accurately describes your contribution and complies with the event rules.

## 21. AI tools used

GitHub Copilot was used for coding assistance, debugging, and documentation support. The student is responsible for reviewing, understanding, testing, and verifying the submitted source and calculations. Update this section if any other AI tools were used.
