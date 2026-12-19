# Security labs and reports

A static page listing the machines, rooms and blue-team labs I have worked through, plus the reports and
engagements that came out of them. No build step, no server, no external requests.

## Files

- `index.html` - the page and the small script that renders and filters the list
- `data.js` - every entry lives here; this is the only file you edit to add something
- `styles.css` - all styling
- `fonts/` - Inter and JetBrains Mono, bundled and subset so nothing loads from the internet

## Adding an entry

Open `data.js` and copy one `{ ... }` block inside `entries`. The shape of an entry is documented at the
top of that file.

- `kind: "lab"` puts it in **Machines and rooms**; `kind: "report"` puts it in **Reports and engagements**.
- Labs use `difficulty` (Easy, Medium, Hard). Reports use `meta` for anything that should sit next to the
  date, for example `"Team of three"`, and `severity` for the findings breakdown.
- `status` is `Solved` or `In Progress` for a lab, `Completed` or `In Progress` for a report.
- Entries appear in the order they are written, so put the strongest first.

The counters, the filter pills and the section headings all follow from the data. Open `index.html` in a
browser to check it; everything works offline.
