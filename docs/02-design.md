# Prototype design

## Scope

The first slice demonstrates customer submission and a human reviewer moving an application to the next stage. The assumed scenario is a fictional individual savings account application. The industry and all relevant rules remain assumptions for the demo.

## Customer and reviewer journeys

### Customer

1. Enter name, email, phone, address, and account type.
2. Optionally add a note for the reviewer.
3. Upload an identity sample and proof-of-address sample (PDF, JPG, or PNG; up to 5 MB each).
4. Submit the application and receive its reference and pending-review status.
5. See recent submissions and their current status.

### Reviewer

1. Open the reviewer view and see pending and approved counts.
2. Select an application and inspect the submitted fields.
3. Download and manually review each supporting document.
4. Approve the application to move it to the next stage.

## System design

- **UI:** React, TypeScript, Vite. Customer and reviewer views share a local demonstration app.
- **API:** Express. Validates required fields, email shape, exactly two supported files, file sizes, and basic file signatures.
- **Data store:** local JSON file plus files under `apps/api/data/`. This directory is ignored by Git and is for local demonstration only.
- **Status model:** `pending_review` → `next_stage`, set only by the reviewer action.
- **External integrations:** none. Upload storage is local; account verification and downstream setup are not integrated.
- **AI:** a local Ollama vision model extracts the name from the identity sample and address from the proof-of-address sample. The API compares normalized values deterministically and saves mismatches with source evidence. The reviewer can run analysis again and inspect the original files. AI must not decide eligibility, verify identity, or approve/reject an application.

## Data and safety boundaries

- Use synthetic applicant details and synthetic files only.
- The reviewer view has no authentication or role-based access control; do not expose it as a real service.
- Local demo storage is not configured as encrypted storage and has no retention controls.
- The API checks type, size, and basic file signatures. These checks do not establish document authenticity or guarantee safety against malicious files.
- The AI check processes up to three pages per PDF. It stores extracted values, mismatch evidence, model name, and analysis time in the local application JSON record. Matching values are omitted from the reviewer results; unreadable/missing values are marked for manual checking.
- Ollama is expected at `OLLAMA_BASE_URL` and the configured model at `OLLAMA_MODEL`. Do not expose the local model endpoint to the public internet.
- Do not upload real identity documents or personal information.

## Verification plan

When tests are added, cover valid submission, missing fields, unsupported and oversized files, invalid file signatures, application listing, document retrieval, approval, repeated approval, local model unavailable, malformed model JSON, unreadable document, matching values, and mismatches. Manually walk through the customer and reviewer flows using synthetic sample files.

## Later AI evaluation plan

Evaluate extraction on synthetic matching, mismatching, missing-field, unreadable-file, conflicting-information, and adversarial-document cases. Confirm that evidence quotes appear in the original and that normalization does not hide differences. When input is ambiguous, return a manual-check result rather than inventing an answer. Record the model/service, prompt context, guardrails, results, and failure modes in the README or AI design note.
