# Conductor

Conductor is a high-performance recruitment scheduling platform designed to streamline hiring workflows. It seamlessly connects client availability windows, candidate bookings, Notion databases, and Google Calendar into a cohesive, fully automated scheduling pipeline.

## 🌟 Key Portions of the Platform

1. **Tethr Control Panel (Internal Dashboard)**: A central control room for the Tethr team to manage clients, link job roles to Notion boards, monitor candidates' stages, review communication logs, and manually approve/send scheduling links.
2. **Client-Facing Portal**: A dedicated interface for clients to set up and manage their interview availability windows, and perform a one-time Google Calendar connection (via OAuth) to sync their schedules.
3. **Candidate Booking Page**: A secure, tokenized scheduling interface for candidates to select from live-calculated availability slots and confirm their interviews.

---

## 🏗️ Architecture (Goal-Wise Zone Layout)

The codebase is structured into **six logical responsibility zones** within the `src` directory to guarantee a clean separation of concerns:

```text
src/
├── integrations/    # Raw API integrations with third-party tools (Google, Notion)
├── services/        # Core business logic (availability slots, booking locks, notification logic)
├── routes/          # Express route registration and webhook receivers
├── jobs/            # Scheduled background tasks (cron) for digests, expirations, and status transitions
├── data/            # Prisma Client initialization and direct database query helpers
├── utils/           # Shared utility helper files (logging, error handling, calculations)
└── index.ts         # Main bootstrapper (Express server, cron jobs, DB connection)
```

### Zone Breakdown

- **`integrations/`**: Strictly API integrations.
  - `notion/`: Client setup, retrieving candidate stages, and database mappings.
  - `google/`: OAuth management, Calendar freebusy reads, Event creations, and sending emails via the Gmail API.
- **`services/`**: The decision-making layer.
  - `availability/`: Merges client availability windows and Google Calendar busy slots to compute live bookable slots.
  - `booking/`: Handles atomic slot locking (preventing double-bookings), confirmation sequences, and slot releases.
  - `candidates/`: Handles stage transitions, token generation, and validation.
  - `clients/`: Client creation and retrieval helper services.
  - `notifications/`: Generates and sends link emails, confirmations, and team approval check emails.
  - `pipeline/`: Syncs candidate info from Notion and updates Notion boards.
- **`routes/`**: Receives webhooks and client/candidate requests, passing them to the services.
- **`jobs/`**: Background schedules managed via `node-cron`.
  - `dailyDigest.ts`: Emails the daily interview report to the team.
  - `expireTokens.ts`: Runs hourly to clean up 7-day-old unused tokens.
  - `autoStageUpdate.ts`: Automatically flags past-due candidate interviews as "Pending Feedback."
- **`data/`**: Scoped DB queries grouped by tables, reducing inline SQL/Prisma calls in logic layers.
- **`utils/`**: Generic helpers like the identifier code generator (`CLI-XXX`), time math, and logging formatters.

---

## 🛠️ Tech Stack & Dependencies

- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL (configured via Prisma ORM)
- **Database ORM**: Prisma
- **Cron Engine**: `node-cron`
- **Integrations**: Google Calendar API, Gmail API, Notion API SDK

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- npm or yarn
- PostgreSQL (or run in Mock Mode for localized sandbox trials)

### 1. Environment Configuration
Create a `.env` file in the root directory. You can copy the template from `.env.example`:

```bash
cp .env.example .env
```

Define the variables:
- `DATABASE_URL`: Your PostgreSQL connection string.
- `USE_MOCK_SERVICES`: Set to `true` to run the server in a self-contained local sandbox mode without requiring database setup or live Google/Notion API integrations.
- `NOTION_API_KEY` & `NOTION_CANDIDATE_DATABASE_ID`: For Notion sync.
- `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET`: For client calendar integrations.
- `GMAIL_REFRESH_TOKEN` & `GMAIL_USER_EMAIL`: System email sender configuration.

### 2. Install Dependencies
```bash
npm install
```

### 3. Database Migration & Setup (If not using Mock Mode)
Initialize the database schemas and generate the Prisma client:
```bash
npm run prisma:generate
npm run prisma:migrate
```

### 4. Running the Server

#### Development Mode
Runs the server with live reloading using `tsx`:
```bash
npm run dev
```

#### Production Mode
Build and run the compiled JavaScript bundle:
```bash
npm run build
npm start
```

### 5. Running Tests
Execute the local test suite:
```bash
npm run test
```
