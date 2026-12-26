# EVENTR Run Sheet

An offline planner for stage managers, volunteer crews and event organisers. Build a timed running order, catch double bookings and print an agenda that leaves production notes backstage.

**[Try the interactive demo](https://eventr-runsheet.nafiz-kenzie-1119.chatgpt.site)** · [Share feedback](https://github.com/nafizkenzie942-dot/eventr-runsheet/issues/new?title=Run+sheet+feedback+%E2%80%93+&body=This+report+will+be+public.+Please+leave+out+names%2C+personal+information%2C+event+files+and+private+schedules.%0A%0A%2A%2AWhat+did+you+try%3F%2A%2A+%28Sample+%2F+rehearsal+%2F+real+event%29%0A%0A%2A%2AWhere+did+you+get+stuck%2C+or+what+helped%3F%2A%2A%0A%0A%2A%2AWhat+single+change+would+make+this+more+useful%3F%2A%2A%0A%0A%2A%2ADevice+and+browser%2A%2A+%28optional%29%0A) · [Contribute](CONTRIBUTING.md)

![Two bookings overlap on the main stage. The run sheet suggests moving the rehearsal to 15:45.](run-sheet.svg)

## Try it in a minute

1. [Open the sample event](https://eventr-runsheet.nafiz-kenzie-1119.chatgpt.site) in your browser. No account or download is needed to try it. If you have already used the app, export your current plan before choosing **Open → Load sample event**.
2. In the fictional **Kochi Design Social** schedule, sound check and speaker rehearsal both need the main stage from 15:30 to 15:45.
3. Select **Review the clash → Move cue**. Check that the rehearsal finishes by 16:15 and registration stays on time. **Undo** restores the original schedule.
4. Open **Client agenda** and preview the five public activities. Production notes and crew assignments stay out of the printout.

### Can it handle your event?

Try planning three activities from a rehearsal or workshop with made-up names. Which step would you still need a spreadsheet for? [Tell us what happened](https://github.com/nafizkenzie942-dot/eventr-runsheet/issues/new?title=Run+sheet+feedback+%E2%80%93+&body=This+report+will+be+public.+Please+leave+out+names%2C+personal+information%2C+event+files+and+private+schedules.%0A%0A%2A%2AWhat+did+you+try%3F%2A%2A+%28Sample+%2F+rehearsal+%2F+real+event%29%0A%0A%2A%2AWhere+did+you+get+stuck%2C+or+what+helped%3F%2A%2A%0A%0A%2A%2AWhat+single+change+would+make+this+more+useful%3F%2A%2A%0A%0A%2A%2ADevice+and+browser%2A%2A+%28optional%29%0A) or reply directly to whoever shared the demo. GitHub issues are public. Please leave out names, contact details and actual event files.

If you find the project useful, a GitHub star helps other organisers discover it.

## Run it offline

Choose **Code → Download ZIP** on GitHub. Extract the folder and open [index.html](index.html) in a modern browser with JavaScript enabled. Keep the HTML, CSS and JavaScript files together. No installation or build is required.

If a mobile file viewer blocks JavaScript or linked files, open the project in a full browser via a static web server. For a local desktop server, run the following command from the extracted folder and visit [localhost](http://localhost:8000).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

## Using it on event day

A **cue** is one scheduled activity. Give it a start time and duration. Add a location and crew or lead if you want clash detection. Tap a cue to edit it, and tick its box when the work is done. **Undo** restores up to 30 changes during the current session.

- **Schedule checks** compare one location and one crew per cue. Labels match after Unicode normalisation and ignoring case and extra spaces. Empty labels are ignored. Use a consistent name for each resource. Back-to-back bookings are allowed. Add setup and travel time as explicit cues.
- **Suggested moves** find the earliest later slot free for both resources. Other cues stay in place. Check dependencies and breaks before accepting a move.
- **Client approvals** track decisions you record yourself. Changing an approved cue's time, duration, title, location or visibility sends it back for review. Changing the event date or venue also reopens approvals. The app never contacts clients.
- **Overnight schedules** use the venue's local clock. A cue can start on the event date or the following day. The schedule covers two calendar days with a limit of 300 cues and 24 hours per cue. Daylight-saving changes and time-zone conversions are outside its scope.

## Sharing and privacy

| Output | What it contains | Intended use |
| --- | --- | --- |
| Client agenda | Event details and explicitly included cues with their titles, times and locations | Preview or print for clients |
| Crew CSV | All cues, locations, crew, approval states, completion and notes | Internal production spreadsheet |
| JSON backup | The entire editable event, including internal notes | Restore with **Open** or move to another device |

The client agenda can include cues still waiting for approval. Check the warning and review all visible names and titles before sending a copy. When printing, turn off browser headers and footers to keep local file paths off the page.

The app processes schedules in your browser without analytics or event uploads. The hosted demo loads its files over the network. The feedback and source links open GitHub only when you follow them. You need a GitHub account to post an issue or give a star. It stores one current event in the browser when storage is available. Local storage is unencrypted and may be cleared by the browser. Different browsers, devices or file paths can have separate storage. **Export a JSON backup before closing the page or replacing the event.** There is no live sync or automatic cloud recovery.

Keep real events, contact details and exported files out of public issues, screenshots and commits. Treat incoming backups as untrusted. The importer validates a versioned schema and limits files to 1 MiB. The CSV writer quotes values and prefixes common spreadsheet formula markers with an apostrophe.

## Development

Use Node.js 20 or later for the dependency-free test suite.

```sh
node --test
```

[schedule.js](schedule.js) contains the reusable scheduling functions. [app.js](app.js) connects them to the browser interface. [style.css](style.css) includes the responsive layout and print styles. [schedule.test.js](schedule.test.js) covers overlap detection, approval rules, date rollover, imports and exports.

The engine accepts start times as integer minutes since midnight on the event date.

```js
const {clashes, nextFree, when} = require('./schedule.js');
const sound = {id: 'sound', area: 'Stage', crew: 'AV', start: 900, duration: 45};
const talk = {id: 'talk', area: 'Stage', crew: 'Hosts', start: 930, duration: 30};
const cues = [sound, talk];

console.log(clashes(cues)[0].overlap); // 15
console.log(when(nextFree(cues, talk))); // 15:45
```

`nextFree` returns `null` if there is no room left within the two-day window.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for test instructions, how to report a problem and ideas for a first contribution. This is an early standalone project. Feedback from real event crews is welcome.

## License

[MIT](LICENSE)
