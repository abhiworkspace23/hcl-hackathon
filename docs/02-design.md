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
- **AI:** not included in this first slice, by design. Later, AI may draft a plain-language correction message from deterministic issue codes. AI must not decide eligibility, verify identity, or approve/reject an application.

## Data and safety boundaries

- Use synthetic applicant details and synthetic files only.
- The reviewer view has no authentication or role-based access control; do not expose it as a real service.
- Local demo storage is not configured as encrypted storage and has no retention controls.
- The API checks type, size, and basic file signatures. These checks do not establish document authenticity or guarantee safety against malicious files.
- Do not upload real identity documents or personal information.

## Verification plan

When tests are added, cover valid submission, missing fields, unsupported and oversized files, invalid file signatures, application listing, document retrieval, approval, and repeated approval. Manually walk through the customer and reviewer flows using synthetic sample files.

## Later AI evaluation plan

If AI is added, evaluate grounded correction messages on synthetic normal, missing-field, unreadable-file, conflicting-information, and adversarial-document cases. Measure correctness and clarity; when input is ambiguous or unsafe, the system should ask for human review rather than invent an answer. Record the model/service, prompt context, guardrails, results, and failure modes in the README or AI design note.
