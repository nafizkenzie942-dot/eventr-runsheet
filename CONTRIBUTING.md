# Contributing to EVENTR Run Sheet

We welcome bug reports, accessibility improvements, documentation fixes and code contributions. Use fictional event data when sharing a report.

## Report a problem

[Open a feedback report](https://github.com/nafizkenzie942-dot/eventr-runsheet/issues/new?title=Run+sheet+feedback+%E2%80%93+&body=This+report+will+be+public.+Please+leave+out+names%2C+personal+information%2C+event+files+and+private+schedules.%0A%0A%2A%2AWhat+did+you+try%3F%2A%2A+%28Sample+%2F+rehearsal+%2F+real+event%29%0A%0A%2A%2AWhere+did+you+get+stuck%2C+or+what+helped%3F%2A%2A%0A%0A%2A%2AWhat+single+change+would+make+this+more+useful%3F%2A%2A%0A%0A%2A%2ADevice+and+browser%2A%2A+%28optional%29%0A) or [browse existing issues](https://github.com/nafizkenzie942-dot/eventr-runsheet/issues) first. Use a descriptive title and include these details.

- What you did, starting from **Open → Load sample event**
- What you expected and what happened instead
- Browser and operating system, including whether you opened a file or a web address
- The smallest example that reproduces the problem

Never attach real production notes or customer information. If a bug could expose private details, use the repository's private vulnerability reporting option when available. Avoid posting sensitive material in a public issue.

## Make a change

1. Fork the project and create a branch for one change.
2. Keep the app usable offline. Avoid new runtime dependencies, remote assets and telemetry.
3. Put time and scheduling rules in `schedule.js`. Keep rendering and storage in `app.js`. Escape user text before inserting it into markup.
4. Use Node.js 20 or later. Run `node --test` and `node --check app.js` locally. Add a regression test for any changed scheduling rule.
5. Open a pull request explaining who benefits, how you tested and any limitations. For visual changes, include a desktop and narrow-screen screenshot using sample data.

## Manual checks

- Load the sample. Select **Review the clash** and confirm the 15-minute shift. Check that the feedback link contains only generic questions. Undo the change and verify that the prompt returns.
- Dismiss the sample hint or create a new event and verify the walkthrough stays hidden.
- Open the client agenda. Confirm the sound check, production notes and crew assignments are absent, including from the print preview.
- Mark an approved cue complete. Change its time and verify it returns to review.
- Add a cue at 23:50 lasting 20 minutes. Check the next day's end date in the crew CSV.
- Export a JSON backup and open it again. Verify that malformed data is rejected without replacing the working event.
- Navigate by keyboard. Test at 360 px width, at 200% zoom and in a full desktop window.

## Ideas for a first contribution

- Add an opt-in 12-hour clock while keeping internal times unambiguous.
- Add a Malayalam translation with a review from a fluent speaker.
- Design a printable, crew-only checklist distinct from the client agenda.

Discuss a change to the backup schema before implementation. Existing backups should have a documented migration path.
