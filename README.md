# Shobai (সবাই)

**One world. Different ways to access it.**

Shobai is an adaptive accessibility web application concept that helps people access supported digital content in different ways. A user provides text, an image, or a supported PDF; the product is intended to produce clearly distinguished source text and accessible adaptations such as simplified Bangla, audio narration, image descriptions, and visual learning cards. Users choose access preferences rather than being assigned a disability label.

> **Repository status:** This repository is an initial project scaffold and documentation baseline. The processing, AI, audio, upload, and persistence workflows are not implemented yet. Do not describe planned features as working. The first build target is one safe, testable upload-to-adaptive-output workflow.

## Product principle

**Information should adapt to the person—not force the person to adapt to the information.**

Shobai prioritizes usable core workflows, user control, source traceability, and transparent uncertainty. It is not a diagnostic tool, an accessibility certification, or a replacement for a teacher, professional, or original source.

## MVP scope

The proposed P0 experience is a responsive reader with customizable preferences; pasted text and explicitly supported PDF/image input; structured extraction; plain-language/Bangla explanations; image descriptions where supported; an Adaptive Switch for Audio-first, Simplified Reading, and Visual Learning Cards; and an accessibility/transformation quality report. Audio is in scope only after Bangla voice quality and controls have been tested. Keyboard operation, visible focus, semantic structure, clear errors, and mobile usability are core requirements.

Voice commands, captions, communication cards, BdSL reference links, saved history, and downloads are conditional follow-on work. Automated sign-language recognition, speech-to-BdSL translation, offline AI, and broad website repair are out of MVP scope. See [PRD.md](PRD.md) and [PLAN.md](PLAN.md).

## Technology baseline

The proposal recommends a modular monolith using Next.js and TypeScript, server-side route handlers, a validated shared content representation, and provider-neutral AI/speech adapters. Provider, database, file-storage, and deployment choices remain open until language support, privacy controls, operating limits, and cost have been tested. Secrets must stay server-side. See [ARCHITECTURE.md](ARCHITECTURE.md), [AI_SPEC.md](AI_SPEC.md), and [SECURITY_PRIVACY_ETHICS.md](SECURITY_PRIVACY_ETHICS.md).

## Getting started

Prerequisites: Node.js 20.9+ and npm. This bootstrap uses Next.js App Router and TypeScript.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open <http://localhost:3000>. The current landing route is a scaffold, not an implemented transformation service. No AI key is needed to inspect the scaffold. Do not put real credentials in `.env.example`, source control, client components, or browser-visible variables. Before adding a provider, document its server-only environment variables and validate the integration locally.

Useful commands:

```bash
npm run dev       # local development
npm run build     # production build
npm run start     # run the production build
npm run lint      # static checks
npm run typecheck # TypeScript validation
```

## Repository map

```text
app/                 App Router pages and future server endpoints
components/          Shared UI grouped by product responsibility
lib/                 Provider adapters, parsing, validation, security utilities
  ai/                Server-only AI/TTS/STT interfaces and adapters
  processing/        Text, PDF, and image extraction
  validation/        Shared input/output schemas
  security/          Upload, access-control, and rate-limit helpers
 types/              Shared TypeScript domain types
 tests/              Unit, integration, and accessibility test suites
 public/              Static assets
```

Directories are introduced as implementation boundaries; add working modules as features are built rather than leaving placeholder code or misleading API stubs.

## Documentation and working agreements

- [PRD.md](PRD.md) — users, requirements, non-goals, and acceptance criteria.
- [PLAN.md](PLAN.md) — sequenced work, milestones, and definition of done.
- [ARCHITECTURE.md](ARCHITECTURE.md) — proposed system boundaries and data flow.
- [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) — accessible interaction and visual rules.
- [AI_SPEC.md](AI_SPEC.md) — safe, validated AI transformation behavior.
- [SECURITY_PRIVACY_ETHICS.md](SECURITY_PRIVACY_ETHICS.md) — privacy and safety baseline.
- [TESTING.md](TESTING.md) — functional, security, and accessibility test plan.
- [RESEARCH.md](RESEARCH.md) — assumptions, validation questions, and evidence log.
- [DEMO_SCRIPT.md](DEMO_SCRIPT.md) — truthful product demonstration outline.
- [AGENT.md](AGENT.md) and [SKILL.md](SKILL.md) — contributor and coding-agent rules.

## Current limitations

No upload, OCR, document storage, AI transformation, audio generation, speech recognition, account system, or production deployment is provided by this scaffold. Supported file formats and size limits must be set and enforced before file upload is enabled. Bangla model and speech quality have not been established here. Do not claim WCAG conformance or measured user impact without appropriate audits and evidence.

## Project and competition context

The proposal targets the TechArenaX Vibe Coding Challenge — Season 01, theme **Empower People**, with Accessibility & Digital Inclusion as the primary category. Competition dates and team/submission details in the source proposal should be confirmed with the organizers before use. The pitch is: **Shobai makes digital information adapt to people—not the other way around.**

## Contributing

Read [AGENT.md](AGENT.md), [SKILL.md](SKILL.md), and the relevant design, security, AI, and testing documents before implementation. Keep pull requests focused on a complete workflow, include tests, preserve source/adaptation distinctions, document unsupported cases, and never claim a capability that has not been verified.
