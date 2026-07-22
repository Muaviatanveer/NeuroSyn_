<div align="center">

<img src="frontend/public/logo192.png" alt="NeuroSyn Logo" width="140" />

# 🧠 NeuroSyn

### Multi-Agent Cognitive Orchestration Platform

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&size=20&pause=1000&color=6366F1&center=true&vCenter=true&width=600&lines=Multi-Strategy+AI+Orchestration+Engine;SynapseFabric+%C2%B7+Nuclear+X+%C2%B7+ADRE+%C2%B7+ThirdEye+%C2%B7+Quantix;Reflective+Memory+%2B+Hybrid+RAG+Retrieval;Persona-Driven+Multi-Agent+Reasoning" alt="Typing SVG" />

<br/>

![Node](https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)
![Socket.io](https://img.shields.io/badge/Realtime-Socket.io-010101?logo=socket.io&logoColor=white)
![License](https://img.shields.io/badge/status-internal--docs-orange)

<img src="https://capsule-render.vercel.app/api?type=waving&color=6366F1&height=120&section=header" width="100%"/>

</div>

---

## 📚 Complete Reverse-Engineering Manual
For the complete, end-to-end technical reconstruction book containing step-by-step logic, code structures, routing paths, and detailed service flows, see the compiled documentation:
* 📄 **[Download the Full PDF Architecture Manual](NeuroSyn_Full_Documentation.pdf)**
* 📝 **[Read the Full Markdown Architecture Manual](NeuroSyn_Full_Documentation.md)**
---
## ⚡ Core Engine Features
* **SynapseFabric Routing:** Multi-engine fallback and strategy orchestration (`FAST_PATH`, `PRA`, `Apeiron Graph`, and `Metacognitive Forging`).
* **Dual-Layer Safety Ethics Guard:** Semantic LLM constitutional reviews paired with programmatic regex scanning before filesystem writes.
* **Metacognitive Mirroring:** Session state snapshots processed through reflection layers to generate long-term tactical insights.
* **Smart Hybrid RAG:** Recursive chunking retrievers using HNSW approximate nearest neighbor search coupled with symbolic keyword match re-ranking.
* **Autonomous Feature Generation (Nuclear X):** Loop-based PM planning, code generation, testing, and write cycles backed by manual human approvals.
---

## 📖 About

**NeuroSyn** is a modular, multi-system cognitive architecture built for autonomous, reflective,
and highly parallel reasoning. Raw prompts are routed through specialized orchestrators — each
tuned for a different shape of problem, from quick conversational replies to grand-challenge,
multi-substrate research tasks — backed by a stratified memory system and a hybrid RAG pipeline.

This README consolidates the reverse-engineered architecture documentation into a single
reference for onboarding, maintenance, and rebuild efforts.

---

## 🗺️ Table of Contents

- [Core Orchestration Systems](#-core-orchestration-systems)
- [Strategy Routing (SynapseFabric)](#-strategy-routing-synapsefabric)
- [Memory Architecture](#-memory-architecture)
- [RAG Pipeline](#-rag-pipeline)
- [AI Model Roster](#-ai-model-roster)
- [Multi-Agent Roster](#-multi-agent-roster)
- [Backend Infrastructure](#-backend-infrastructure)
- [Frontend Architecture](#-frontend-architecture)
- [Database Models](#-database-models)
- [Performance & Architecture Review](#-performance--architecture-review)
- [Security Notes](#-security-notes)

---

## 🧩 Core Orchestration Systems

| System | Role |
|---|---|
| 🧭 **SynapseFabric** *(Pinnacle Nexus Core)* | Apex cognitive router & strategy selector |
| ☢️ **Nuclear X** | Feature ideation + implementation orchestrator (human-in-the-loop) |
| 🔬 **ADRE** *(Autonomous Dynamic Reasoning Engine)* | Hypothesis-driven competitive exploration |
| 🔮 **ThirdEye** | Predictive analysis pipeline with dynamic state machine |
| ⚛️ **Quantix** *(Cognitive Reactor)* | Iterative step-by-step problem solver with critique loops |

---

## 🧭 Strategy Routing (SynapseFabric)

SynapseFabric evaluates an incoming prompt's `intentVector` (via `EmotionEnginePlusPlus`) and
routes it into one of four cognitive strategies.

```mermaid
graph TD
    A[User Prompt] --> B[Sanity Governor]
    B --> C[EmotionEngine++]
    C --> D{Strategy Selector}
    D -->|Default| E[Fast Path]
    D -->|High Urgency / Ethics| F[Hybrid PRA]
    D -->|Synthesis| G[Apeiron Graph]
    D -->|Grand Challenge| H[Metacognitive Forging]
    F --> I[Synthesizer Boss]
    G --> I
    H --> I
    E -->|Fail/Block| F
```

<details>
<summary><strong>⚡ FAST_PATH</strong> — default strategy</summary>
<br>

Uses `AnalyticalThinker`. If no content is returned, or a safety filter blocks the response, the
system dynamically escalates to Hybrid PRA.
</details>

<details>
<summary><strong>🌐 Parallel Realities Architecture (PRA)</strong> — high urgency / ethics flag</summary>
<br>

Spawns multiple "realities" across divergent agents (Analytical, Comprehensive, Creative,
Haystack). Over 2 rounds, realities generate thoughts, get critiqued by `MultiCriticPanel`, are
confidence-scored, and pruned via cosine similarity of embeddings. Finalists are merged by
`SynthesizerBoss`.
</details>

<details>
<summary><strong>🕸️ Apeiron Graph</strong> — knowledge synthesis tasks</summary>
<br>

`NeuroPlanner` builds a DAG of tasks (e.g. `retrieve_context`, `generate_thoughts`), executed
sequentially by topological dependency, then aggregated and synthesized.
</details>

<details>
<summary><strong>🔨 Metacognitive Forging</strong> — grand challenges</summary>
<br>

Compresses the prompt via an LLM "Context Engineer." `NeuroPlanner` designs a
`cognitiveBlueprint` of substrates (`PatternDetector`, `CausalInferenceEngine`,
`SimulationEngine`, `EthicalImpactAssessor`) executed by the `CognitiveMesh`, then translated by
`SynthesizerBoss`.
</details>

---

### ⚛️ Quantix Execution Loop

```mermaid
sequenceDiagram
    participant User
    participant Quantix
    participant Perception
    participant Planner
    participant Mesh
    participant Critic
    User->>Quantix: rawProblem
    loop Max Attempts
        Quantix->>Perception: Parse
        Perception-->>Quantix: percepts
        Quantix->>Planner: Create Plan
        Planner-->>Quantix: plan
        Quantix->>Mesh: Execute Task Graph
        Mesh-->>Quantix: thoughts
        Quantix->>Critic: Evaluate Thoughts
        Critic-->>Quantix: critique (ACCEPT/REJECT)
        alt is accepted
            Quantix->>User: Synthesized Solution
        end
    end
```

---

## 🧠 Memory Architecture

```mermaid
graph TD
    A[Problem Solving Session] -->|Tracks State| B(Working Memory)
    B -->|Snapshot| C[Cognitive Mirror]
    C -->|Extracts Insight| D[LLM gpt-4o-mini]
    D --> E{Insight Generated}
    E -->|Text + Embedding| F[(Episodic Memory)]
    B -->|Unabridged Record| G[(Cognitive Trace DB)]
```

| Layer | Implementation | Purpose |
|---|---|---|
| **Working Memory** | `src/quantix/memory/workingMemory.js` | Per-session, multi-attempt state store |
| **Episodic Memory** | `src/quantix/memory/episodicMemory.js` | Long-term generalized insight storage (lowdb, cosine similarity, 0.85 threshold) |
| **Cognitive Mirror** | `src/quantix/memory/cognitiveMirror.js` | Reflection engine — generates single-sentence strategic insights via `gpt-4o-mini` |
| **Cognitive Traces** | Mongoose model | Unabridged audit record of every cognitive cycle |

---

## 📚 RAG Pipeline

```mermaid
graph LR
    A[Query] --> B[SmartRetriever]
    B --> C{Doc Uploaded?}
    C -->|Yes| D[Document Processor In-Memory RAG]
    C -->|No| E[HNSW Vector Search]
    E --> F[Symbolic Keyword Re-ranking]
    F --> G{Chain Ref Found?}
    G -->|Yes| H[Append Linked Doc]
    G -->|No| I[Return Context]
    H --> I
    D --> I
```

- **Ingestion**: PDFs (`pdf-parse`), plain text, Word (`mammoth`) — recursive chunking, 1500 chars / 200 overlap
- **Neural Retrieval**: `hnswlib-node` approximate nearest neighbor search
- **Hybrid Score**: `(Neural × 0.7) + (Symbolic × 0.3)`
- **Document Chaining**: auto-follows `(see Doc: #ID)` citation references

---

## 🤖 AI Model Roster

<table>
<tr><th>Provider</th><th>Model</th><th>Role</th></tr>
<tr><td rowspan="6">OpenAI</td><td><code>gpt-4o</code></td><td>Primary reasoning — AnalyticalThinker, Quantix parser</td></tr>
<tr><td><code>gpt-4o-mini</code></td><td>Lightweight metacognitive synthesis (Cognitive Mirror)</td></tr>
<tr><td><code>gpt-5.5</code> (vision)</td><td>UI sketch → structured JSON layout</td></tr>
<tr><td><code>gpt-image-1</code></td><td>Image generation</td></tr>
<tr><td><code>text-embedding-3-small</code></td><td>RAG, document processing, episodic memory</td></tr>
<tr><td><code>text-embedding-3-large</code></td><td>PRA reality-diversity cosine similarity</td></tr>
<tr><td rowspan="2">Anthropic</td><td><code>claude-haiku-5</code></td><td>High-speed context engineering, boolean checks</td></tr>
<tr><td><code>claude-sonnet-4-6</code></td><td>"Master Formatter" — long-form [CONTINUE] streaming, Ethics review</td></tr>
<tr><td rowspan="2">Other</td><td><code>deepseek-chat</code> / <code>deepseek-reasoner</code></td><td>HaystackResearcher, DeepSeekThinker, Quantix fallback</td></tr>
<tr><td><code>grok-5</code></td><td>GrokThinker — real-time, witty perspective</td></tr>
</table>

---

## 🧑‍🤝‍🧑 Multi-Agent Roster

```mermaid
graph TD
    Router[AnalyticalThinker<br/>front door] -->|deep research| Comp[ComprehensiveThinker]
    Router -->|creative| Creative[CreativeThinker]
    Router -->|logic/code| DS[DeepSeekThinker]
    Router -->|real-time wit| Grok[GrokThinker]
    Router -->|scale search| Haystack[HaystackResearcher]
    Creative -->|fallback| XAI[xAI grok-5]
    XAI -->|fallback| GPT[OpenAI gpt-5.5]
    AllAgents[Any generated output] --> Ethics[EthicsCriticAgent]
    Ethics -->|Layer 1| Regex[Programmatic regex scan]
    Ethics -->|Layer 2| LLMReview[Semantic LLM review]
```

| Agent | Model | Notes |
|---|---|---|
| **AnalyticalThinker** | `gpt-5.5` | Strategic dispatcher; escalates via `SYSTEM_UNABLE_TO_FULFILL` token |
| **ComprehensiveThinker** | `gpt-5.5` | Forces parallel `search_arxiv` + `search_web` |
| **CreativeThinker** | `claude-sonnet-4-5` → `grok-5` → `gpt-5.5` | Multi-provider fallback chain |
| **DeepSeekThinker** | `deepseek-reasoner` | Complex logic / code generation |
| **GrokThinker** | `grok-5` | Real-time, personality-driven responses |
| **HaystackResearcher** | `deepseek-chat` | Large-dataset needle-in-haystack search |
| **EthicsCriticAgent** | regex + `claude-sonnet-4-6` | Dual-layer defense-in-depth review |

**Nuclear X SDLC pipeline:** `FeatureIdeationAgent` (Product Manager persona) → human approval →
`FeatureImplementationAgent` (Lead Architect persona, plans + writes files via `applyFileOperations`).

---

## 🏗️ Backend Infrastructure

```mermaid
graph TD
    A[Client Request] --> B[Rate Limiter]
    B --> C[Helmet & CORS]
    C --> D[XSS & Mongo Sanitize]
    D --> E[Session MemoryStore]
    E --> F[Auth Middleware]
    F --> G{API Routers}
    G --> H[Cognitive Services]
    G --> I[(MongoDB / Mongoose)]
```

- **Framework**: Express.js over Node `http`, real-time via `socket.io`
- **Middleware**: `helmet`, compression (SSE-aware), `express-mongo-sanitize`, `xss-clean`
- **Rate Limiting**: 200 requests / 15 min / IP on `/api/`
- **Sessions**: `express-session` + `memorystore`, 24h expiry, HTTP-only secure cookies
- **Key Endpoints**:
  - `POST /api/chat/research` → ADRE via SSE (`runCognitiveFlywheel`), 50 calls/mo free tier
  - `POST /api/chat/stream` → unified dispatcher (free-tier vs premium `SynapseFabric` routing)

---

## 🖥️ Frontend Architecture

- **Stack**: React 18, `react-router-dom` v6, `react-query`, Material-UI, `framer-motion`,
  `react-markdown` + `react-syntax-highlighter`
- **Route Tiers**: Public → Private (`<PrivateRoute>`) → Premium (`<PremiumRoute>`) → Role-based (`admin`)
- **Contexts**: `AuthContext`, `ThemeContext` (dark `#0f172a` / light `#ffffff`), `ModelContext`
- **Key Views**:
  - `AuroraChat` — SSE-driven streaming chat, multi-modal uploads, mode toggles
  - `NuclearControlPanel` — admin interface for the automated SDLC agents
  - `SketchToCode` — premium UI-sketch-to-code via GPT-5.5 vision
  - `AnalysisReportPage` — ThirdEye structured report dashboard

---

## 🗄️ Database Models

| Model | Highlights |
|---|---|
| **User** | `email`, `password` (bcryptjs, 12 rounds), `role`, `plan`, Paddle billing fields, `apiUsage` telemetry |
| **Chat** | Messages array (`role`, `content`), `userId`, `isActive` soft-delete flag |
| **CognitiveTrace / EpisodicMemory** | Unabridged cycle logs + vector embeddings |
| **PredictionReport** | ThirdEye state machine: `queued → gathering_data → analyzing → finalizing` |

---

## 📈 Performance & Architecture Review

**Hotspots**
- `DocumentProcessor` — in-memory `Map` + manual cosine similarity → blocks event loop at scale
- `EpisodicMemory` — `lowdb` linear O(N) scan per query
- ThirdEye state machine — high-frequency MongoDB writes → write amplification risk

> **Recommended remediation**: migrate vector search to a dedicated ANN store (Pinecone / Weaviate
> / pgvector); move state transitions to a message broker or Redis, persisting to MongoDB only on
> terminal states.

**SOLID/DRY**
- ✅ Strong Single Responsibility separation across agents (Ideation vs. Implementation vs. Ethics)
- ✅ Dependency injection of `{ clients }` into `SynapseFabric`
- ⚠️ Model strings hardcoded per-agent rather than centralized config
- ⚠️ Duplicated robust-JSON-parsing logic across services

---

## 🔒 Security Notes

> [!CAUTION]
> The reverse-engineering review flagged several **critical, unresolved vulnerabilities**. These
> must be patched before any production deployment — details are intentionally kept high-level
> here rather than reproducing exploitable values.

- **Hardcoded signing secret** in `auth.js`, overriding `process.env.JWT_SECRET` — allows anyone
  with source access to forge valid tokens. **Action**: remove the hardcoded value, load strictly
  from environment/secrets manager, and rotate the compromised secret immediately.
- **Auto-elevation by email match** (`DEV_ADMIN_EMAIL`) silently grants `admin` + `premium` on
  login. **Action**: remove this backdoor entirely before production; gate any dev override behind
  a build flag that never ships.
- **Nuclear X file-write path** — `FeatureImplementationAgent` writes LLM-generated code directly
  to disk. Despite the `EthicsCriticAgent` review layer, this is a real RCE / backdoor-injection
  surface via prompt injection. **Action**: sandbox execution, add path allow-listing, and require
  human review before filesystem writes land outside a scratch directory.

<br/>

<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=6366F1&height=100&section=footer" width="100%"/>

<sub>Compiled from reverse-engineering documentation · NeuroSyn Technical Engineering Manual</sub>

</div>
