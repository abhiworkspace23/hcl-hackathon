# Team submission checklist

This is a preparation checklist, not a submitted registration. The team still needs to make the required decisions and complete the assessed project.

## Repository and team

- [ ] Repository is public and the URL is correct: https://github.com/abhiworkspace23/hcl-hackathon
- [ ] All four members have accepted collaborator invitations and can access the repository.
- [ ] Replace the README name placeholders with the members' full names.
- [ ] Each member uses their own GitHub account and contributes meaningful work.
- [ ] Keep commits small and descriptive; do not rewrite shared history.

## Project and quality

- [ ] Agree on one problem and complete `01-problem-framing.md`.
- [ ] Complete `02-design.md` and any needed diagrams.
- [ ] Implement and document the UI, API, data store, and AI component; label mocks and simulations clearly.
- [ ] Use synthetic data only; check for secrets before every push.
- [ ] Add automated tests for the core flow and important failure cases.
- [ ] Record assumptions, limitations, setup, run steps, and AI assistance in the README and docs.
- [ ] Review the actual submission commit as a team.

## Registration and final handoff

- [ ] Team submits the Microsoft registration form once: https://forms.cloud.microsoft/r/vJWLiXKXUp
- [ ] Confirm all members agree to any consent requested by the form before submitting it.
- [ ] When the project is genuinely ready, create and push the final tag on the reviewed commit:

  ```sh
  git tag hackathon-final
  git push origin hackathon-final
  ```

Do not create the final tag or submit the form while the project and team details are still incomplete.
