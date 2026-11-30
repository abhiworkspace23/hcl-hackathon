# HCL HACKATHON

Team repository and customer onboarding prototype.

**Repository:** https://github.com/abhiworkspace23/hcl-hackathon  
**Team:** HCL HACKATHON

## Team

| GitHub account | Name |
| --- | --- |
| [abhiworkspace23](https://github.com/abhiworkspace23) | Abhijit Parida |
| [naik9920](https://github.com/naik9920) | BANOTH JAGAN NAIK |
| [mayankpippal92](https://github.com/mayankpippal92) | Mayank Pippal |
| [majlisrati](https://github.com/majlisrati) | Majlis|

Each teammate should use their own GitHub account and confirm their collaborator invitation has been accepted.

## Problem and prototype scope

**Sector assumption:** a fictional retail bank offering individual savings accounts. The challenge brief does not prescribe an industry; this is an explicit prototype assumption.

The hypothesis is that first-time applicants may submit missing information or unclear documents and lack clear guidance about corrections, creating avoidable follow-up for applicants and reviewers. The prototype explores a focused manual-review flow: customers submit an application and two supporting files; a reviewer examines the details and files, then manually approves an application to the next stage.

This is a demo, not a real banking service. It does not verify identity, determine eligibility, or approve/reject customers automatically. AI is not integrated yet. Use only synthetic names, contact details, addresses, and sample documents.

## Stack and current implementation

- Frontend: React, TypeScript, Vite (`apps/web`)
- API: Express, TypeScript (`apps/api`)
- Data: local JSON file and uploaded files under `apps/api/data/` (ignored by Git)
- UI: customer application form and reviewer queue/detail view
- Files: PDF, JPG, and PNG, maximum 5 MB each
- Statuses: pending review → next stage after a manual reviewer action
- AI: local Ollama vision model extracts name/address evidence; the API compares normalized values and saves mismatches for the reviewer

Reviewer access is not authenticated in this prototype. Do not expose it as a production system or use real personal data.

## Run locally

Requires Node.js 22.13+ and npm. Install Ollama 0.12.7 or newer, then download the local vision model:

```sh
ollama pull qwen3-vl:4b
```

Copy `.env.example` to `.env` in the repository root. The defaults use Ollama on `127.0.0.1:11434` and model `qwen3-vl:4b`. Start Ollama, then from the repository root:

```sh
npm install
npm run dev
```

Open the Vite address printed in the terminal (normally `http://localhost:5173`). The API runs on port 3000. Submissions, analysis results, and files are saved locally and persist across restarts. To reset demo submissions, stop the app and remove the ignored `apps/api/data/` folder.

## Project documents

- [`docs/01-problem-framing.md`](docs/01-problem-framing.md): problem hypothesis and evidence to gather.
- [`docs/02-design.md`](docs/02-design.md): current flow and later AI design notes.
- [`docs/ai-assisted-work.md`](docs/ai-assisted-work.md): AI-assisted engineering record.
- [`docs/submission-checklist.md`](docs/submission-checklist.md): team submission steps.

## Known limitations and next work

- This is a local demonstration with no login, authorization, encryption-at-rest configuration, or real integrations.
- The reviewer view is available in the same app; it is not access-controlled.
- AI extraction is an experimental reviewer aid. It compares the form name with the identity document and form address with proof of address. It does not verify identity or make approval decisions; reviewers must inspect original files.
- The first version rasterizes up to three PDF pages and sends images to the local vision model. Results depend on document quality and model accuracy.
- Add automated tests for submission validation, file handling, review transitions, and failure cases before the assessed final submission.
