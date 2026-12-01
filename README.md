# CareCircle Lite

A shared caregiving coordination app that helps families organize everyday care, track responsibilities, and stay informed about their loved ones.

Families often coordinate an aging parent's care through WhatsApp messages, phone calls, and scattered reminders. CareCircle Lite provides a shared place to keep track of care tasks, who is responsible for them, what has been completed, and what still needs attention.

**Live Demo:** https://care-circle-lite.vercel.app/

---

## Features

### Caregiver & Care Recipient Management
- Manage caregivers and care recipients.
- Associate caregivers with care recipients.
- Switch between caregivers within the application.
- Maintain shared caregiving context.

### Task Management
- Create, edit, assign, and complete tasks.
- Categorize tasks as:
  - Medication
  - Appointment
  - Check-in
  - Other
- Organize tasks into **Overdue**, **Due**, and **Done** sections.
- Set task due dates and times.
- Assign tasks to caregivers.
- Record who completed a task and when.

### AI Assistant
- Ask caregiving-related questions through the **Ask AI** interface.
- Generate responses using relevant care context and daily tasks.
- Stream responses progressively using Server-Sent Events (SSE).
- Record AI interactions for later review.

### AI Interaction Logging
AI interactions are persisted to support review and future improvements. Logged information includes:

- User question
- Context supplied to the model
- Generated answer
- Selected model
- Response latency

### Activity Logs
- Review recorded caregiving activity.
- Browse log entries.
- Open individual log details.

### User Experience
- Responsive interface designed for mobile usage.
- Clear task status and hierarchy.
- Reusable UI components.
- Animated interactions.
- Success and error toast notifications.
- Caregiver switching without navigating away from the application.

---

## Live Demo

Try CareCircle Lite here:

**[care-circle-lite.vercel.app](https://care-circle-lite.vercel.app/)**

---

## Tech Stack

| Area | Technology |
|---|---|
| Frontend | React |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Animations | Framer Motion |
| Routing | React Router |
| Icons | Phosphor Icons |
| Backend | Python |
| API Framework | FastAPI |
| ORM | SQLAlchemy |
| Database | PostgreSQL |
| Database Driver | Psycopg 3 |
| AI Integration | LLM API |
| AI Streaming | Server-Sent Events (SSE) |
| Testing | pytest |
| Containerization | Docker & Docker Compose |

---

## Architecture

CareCircle Lite uses a frontend-backend architecture. The frontend is responsible for rendering the interface and managing user interactions, while the backend handles API requests, application logic, persistence, and AI integration.

```mermaid
flowchart TD
    U[Caregiver] --> FE[React + TypeScript Frontend]

    FE --> P[Pages]
    FE --> C[Reusable Components]
    P --> S[Frontend Service Layer]
    C --> S

    S --> API[FastAPI REST API]

    API --> R[API Routers]
    R --> BL[Business Logic & Validation]
    BL --> ORM[SQLAlchemy]
    ORM --> DB[(PostgreSQL)]

    API --> AI[AI Integration Layer]
    AI --> LLM[LLM Provider]
    LLM --> AI
    AI --> SSE[SSE Response Stream]
    SSE --> S
    S --> FE
```

### Request Flow

1. The caregiver interacts with the React frontend.
2. Page components and reusable components invoke frontend service functions.
3. Service functions communicate with the FastAPI backend.
4. Backend routers validate and process incoming requests.
5. Database operations are performed through SQLAlchemy.
6. AI-related requests are handled by the AI integration layer.
7. AI responses are streamed back to the frontend through SSE.

---

## AI Response Streaming

The AI assistant uses **Server-Sent Events (SSE)** to stream generated responses from the backend to the frontend.

Rather than waiting for an entire answer before displaying anything, the frontend progressively receives and renders the response.

### Streaming Flow

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant Backend
    participant Model as LLM Provider

    User->>Frontend: Submit question
    Frontend->>Backend: AI request
    Backend->>Model: Generate response
    Model-->>Backend: Response chunks
    Backend-->>Frontend: SSE events
    Frontend->>Frontend: Buffer incoming chunks
    Frontend->>Frontend: Render progressively
    Frontend-->>User: Streamed answer
```

### Frontend Rendering Strategy

Incoming stream consumption and UI rendering are handled separately:

- Incoming response chunks are buffered.
- Buffered content is progressively rendered.
- UI updates are synchronized with the browser's rendering cycle.

A frame-synchronized rendering approach using `requestAnimationFrame` was explored to coordinate updates with the browser's rendering cycle.

Since model responses arrived very quickly, the streaming effect was not always visually noticeable. A controlled reveal rate was therefore introduced on the frontend for the demonstration, making streaming easier to observe without artificially slowing down backend response generation.

---

## Database

CareCircle Lite uses PostgreSQL for persistent storage and SQLAlchemy for database interactions.

### Core Data Models

| Entity | Purpose |
|---|---|
| Care Recipient | Represents the person receiving care |
| Caregiver | Represents a family member or caregiver participating in care |
| Caregiver-Recipient Association | Links caregivers with care recipients |
| Task | Represents a caregiving responsibility with its due time, assignment, and completion status |
| AI Interaction | Stores conversational AI interactions for review and analysis |

The data model supports shared caregiving workflows where multiple caregivers can be associated with a care recipient and coordinate responsibilities.

---

## API

The backend exposes REST endpoints through FastAPI.

### Tasks

Task operations support creating, retrieving, updating, and completing tasks.

The **Today** endpoint organizes tasks into their relevant states:

- Overdue
- Due
- Done

Task completion records the caregiver responsible for completing the task and the completion time.

### Caregivers & Care Recipients

Operations support retrieving and managing caregivers and care recipients, including their associations.

### AI Assistant

The AI endpoint accepts questions and relevant care context, then streams the generated response through SSE.

AI interaction records are persisted for subsequent review.

### API Documentation

FastAPI provides interactive API documentation when the backend is running.

| Documentation | URL |
|---|---|
| Swagger UI | `http://localhost:8000/docs` |
| ReDoc | `http://localhost:8000/redoc` |

---

## Project Structure

```text
CareCircle-Lite/
├── backend/
│   ├── main.py
│   ├── database.py
│   ├── models.py
│   ├── schemas.py
│   ├── routers/
│   └── ...
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── lib/
│   │   └── types/
│   └── ...
│
├── docker-compose.yml
└── README.md
```

### Backend

| Directory / File | Responsibility |
|---|---|
| `main.py` | FastAPI application entry point |
| `database.py` | Database connection and configuration |
| `models.py` | SQLAlchemy database models |
| `schemas.py` | Request and response validation schemas |
| `routers/` | API routes and endpoint handling |

### Frontend

| Directory | Responsibility |
|---|---|
| `components/` | Reusable UI components |
| `context/` | Shared application state |
| `pages/` | Page-level views |
| `services/` | API communication |
| `lib/` | Utilities and helper functions |
| `types/` | TypeScript types and interfaces |

---

## Setup & Running

CareCircle Lite can be run using Docker Compose or by setting up the backend and frontend individually.

### Prerequisites

- Git
- Docker & Docker Compose *(for the Docker setup)*
- Python
- [uv](https://docs.astral.sh/uv/) *(for the manual backend setup)*
- Node.js & npm *(for the manual frontend setup)*

### 1. Clone the repository

```bash
git clone <repository-url>
cd CareCircle-Lite
```

### 2. Configure environment variables

Configure the required environment variables for the backend, database, and AI provider.

Ensure API keys and other sensitive values are not committed to version control.

### Option A: Run using Docker Compose

The application uses Groq for its AI assistant. Before starting the application, you'll need a Groq API key.

#### 1. Create a Groq API key

- Visit [Groq Console](https://console.groq.com/keys).
- Sign in or create an account.
- Create a new API key and copy it.

#### 2. Set the API key in your terminal

From the project root, export your API key:

```bash
export GROQ_API_KEY="your_groq_api_key"
```

This makes the key available to Docker Compose for the current terminal session.

Ensure the backend service in `docker-compose.yml` forwards the variable to the container:

```yaml
environment:
  GROQ_API_KEY: ${GROQ_API_KEY}
```

Add this to the backend's existing `environment` section.

#### 3. Start the application

From the project root:

```bash
docker compose up --build
```

Docker Compose builds and starts the configured services. The frontend is built and served through Nginx, while Docker Compose handles the backend and database services.

### Option B: Run manually

#### Backend

Navigate to the backend directory:

```bash
cd backend
```

Install dependencies:

```bash
uv sync
```

Start the API server:

```bash
uv run uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

#### Frontend

In a separate terminal, navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

### 3. Access the application

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend | http://localhost:8000 |
| Swagger UI | http://localhost:8000/docs |
| ReDoc | http://localhost:8000/redoc |

---

## Testing

Backend tests are written using **pytest**.

### Run tests using Docker

The testing service uses a separate test database and runs in a disposable container.

```bash
docker compose --profile testing run --rm test
```

### Run tests manually

From the backend directory:

```bash
uv run pytest
```

Tests cover backend behavior including task retrieval, task status handling, and application logic.

---

## Design Decisions

### Separation of Frontend Responsibilities

Frontend pages, reusable components, API services, shared context, and utilities are separated to avoid coupling request handling with presentation logic.

### Shared Caregiver State

Caregiver information and the currently active caregiver are maintained through shared context. This allows components such as task completion and caregiver switching to access the same application state without passing it through multiple layers of props.

### API Service Layer

API communication is centralized in service functions. This keeps page components focused on UI behavior and makes API interactions easier to maintain.

### Task Status Organization

Tasks are grouped into Overdue, Due, and Done categories to make the current state of caregiving responsibilities easy to understand at a glance.

### Progressive AI Rendering

The assistant streams responses instead of waiting for the entire generation to finish. The frontend buffers incoming chunks and manages progressive rendering independently of stream consumption.

### Error Handling & Feedback

The application uses error handling around API operations and reusable toast notifications to communicate successful actions and failures without unnecessarily interrupting the user.

### Containerized Development

Docker Compose provides a repeatable development environment for the backend infrastructure and database, reducing manual setup requirements.

### Automated Daily Demo Data

The live demo uses a persistent database, which means the tasks created during initial seeding don't automatically refresh as the date changes. Over time, this could leave the **Due** section empty when someone visits the application, making it harder to demonstrate the task management workflow using the live deployment.

I also wanted to continue using the deployed application for my own testing without having to repeatedly reseed the database, reset existing data, or manually create tasks just to keep the demo populated.

To address this, I added a daily task generation workflow using GitHub Actions.

The workflow runs once a day and can also be triggered manually. It uses a Python script to retrieve the existing caregiving context from the backend, generates a relevant task using Groq, and creates it through the existing task creation API. The task is scheduled for later that day, ensuring it appears in the **Due** section.

A daily marker is included to prevent the workflow from creating duplicate demo tasks if it is triggered multiple times on the same day.

This allows the live demo to remain populated with a relevant task each day while preserving existing database records and avoiding unnecessary reseeding. It also means that reviewers can explore the deployed application without depending on when the database was initially seeded or when I last manually updated it.

**Implementation:** GitHub Actions (scheduled workflow), Python, Groq API, existing FastAPI task endpoint.

---

## AI Tools & Usage Disclosure

**The entire codebase for CareCircle Lite was generated using ChatGPT.**

AI was my primary development tool throughout the project. I used ChatGPT to generate the frontend, backend, database integration, API endpoints, application logic, UI components, and supporting code.

My workflow involved using AI to:

- Generate code for the application's features and overall structure.
- Compare alternative implementation approaches before choosing how to proceed.
- Understand unfamiliar concepts, libraries, and patterns introduced during development.
- Explain generated code, including how individual functions, components, and flows work.
- Debug errors, investigate unexpected behavior, and iterate on implementations.
- Explore architectural and design decisions.
- Generate, modify, and refine code as the application evolved.

Rather than writing code manually line by line, I work by defining what I want to build, using AI to generate implementations, understanding the approaches and code involved, evaluating the results, testing the behavior, and iterating based on what works and what needs to change.

This reflects the way I currently approach development, including the workflow I used during my previous internship.

**ChatGPT was used for code generation across the project, not merely for isolated snippets or suggestions.** I am transparent about this because AI-assisted development is an intentional part of my workflow. My focus throughout the project was on understanding the implementation, making decisions about the approaches used, testing the application, and being able to reason about and modify the resulting code.

---

## Proposed Enhancements

These are potential improvements identified during development. They are **not presented as completed features**.

### 1. Structured API Responses & Result Metadata

Introduce a consistent response structure across API endpoints that returns the primary data alongside relevant metadata describing the result set and the request.

This could include information such as:

- Total elements and result counts
- Pagination details, such as current page, page size, total pages, and whether another page exists
- Sorting configuration and applied sort criteria
- Search parameters and searchable fields
- Applied filters
- Endpoint-specific metadata

This idea was influenced by my experience working with BondScanner, where API responses included metadata alongside the actual data. For example, information such as `totalElements`, pagination details, sorting configuration, search parameters, and applied filters were returned as part of the response.

Having this information available directly from the API meant that the frontend could use it without independently deriving or reconstructing the state of the returned result set.

Applying a similar approach to CareCircle could:

- Reduce redundant calculations on the frontend.
- Keep pagination, filtering, and sorting state consistent with the backend.
- Make API responses more predictable across endpoints.
- Simplify frontend integration by providing the information required to render and manage a result set directly from the response.
- Establish a reusable response structure that can accommodate additional metadata as the application evolves.

The goal would be to make API responses more descriptive and self-contained, with the data and its associated metadata providing a clearer contract between the backend and frontend.

### 2. Prompt Injection Protection with Prompt Guard

Explore a lightweight prompt injection detection layer using Meta's Prompt Guard models before forwarding user input to the primary conversational model.

Since CareCircle's AI assistant operates on contextual caregiving information, it is important to investigate ways to detect potentially malicious instructions attempting to manipulate the model, override its system instructions, or influence it outside its intended boundaries.

The proposed flow would evaluate incoming prompts before they reach the primary model.

```mermaid
flowchart TD
    A[Incoming User Prompt] --> B[Prompt Guard]
    B --> C{Classification}
    C -->|Allowed| D[Primary AI Model]
    C -->|Suspicious| E[Reject or Handle Safely]
    D --> F[Generate Response]
    F --> G[Return Response]
```

This would introduce an additional security layer while keeping the existing AI interaction flow largely unchanged.

The exploration would evaluate:

- Detection effectiveness
- False positives
- Inference latency
- Additional request overhead
- Impact on the overall AI request pipeline

### 3. AI Failure Observability & Debugging

Improve visibility into AI operations, particularly when model requests fail, fallback mechanisms are triggered, or unexpected provider errors occur.

Successful AI interactions already record information such as:

- User question
- Context
- Generated answer
- Selected model
- Response latency

However, during development, debugging failures involving unavailable models and API errors proved difficult because the information surfaced to users was intentionally generic.

This enhancement would introduce more detailed structured logging around AI execution, capturing:

- Attempted models
- Failure reasons
- Exception types
- Provider error details
- Fallback attempts
- Final request outcomes

The goal is to distinguish issues such as invalid model identifiers, rate limits, provider outages, connection failures, and errors during response generation without exposing sensitive technical details to end users.

This would make the AI integration easier to diagnose, maintain, and monitor as the application evolves.

### 4. Cached Page Data & Improved Navigation UX

Currently, navigating between pages may trigger fresh data fetching and display loading states even when the user has previously visited the page.

Explore retaining previously fetched data so that returning to a page immediately displays existing content while fresh data is retrieved in the background.

Potential improvements include:

- Avoiding unnecessary full-page loading states during repeated navigation.
- Retaining previously fetched data between page visits.
- Refreshing stale data in the background.
- Preserving existing content if background refreshes fail.

The objective is to make navigation feel faster and more continuous without compromising data freshness.

---