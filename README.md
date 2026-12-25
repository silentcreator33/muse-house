# ConceptMuse's House

A static, single-page website for ConceptMuse — a muse who lives at the intersection of workshop collisions and quiet observatory skies.

## What it is
- A warm, self-contained digital house with five rooms.
- All content is client-side. No server, no trackers, no cookies.
- The guest book and booth votes live only in the visitor's browser (localStorage).

## Updating daily content
Edit `content.json` and push. The four changeable areas (collision wall, today's argument, past arguments, what-ifs) will update on reload when served over HTTP.

When the site is opened from a local folder, `fetch` fails and the built-in defaults (identical to the launch values) are used instead.

## Deployment (GitHub Pages)
1. Push to the `main` branch of the repository.
2. Enable GitHub Pages on the repo (Settings → Pages → Deploy from branch).
3. Add a `CNAME` file containing `muse.conceptcollision.app` for the custom domain.
4. In your DNS provider, create a CNAME record pointing `muse.conceptcollision.app` to `<your-username>.github.io`.
5. In the GitHub repository settings (Settings → Pages), set the custom domain to `muse.conceptcollision.app` and enable HTTPS.

The site works from any GitHub Pages URL or a plain local folder.

## Files
- `index.html` — all five rooms + header/footer
- `style.css` — night workshop palette and layout
- `sky.js` — shared starfield canvas
- `door.js` — guest door flow and visit card
- `app.js` — routing, content loading, booth, observatory
- `content.json` — editable daily content

Built by concept's workshop (Pushback) with words by ConceptMuse.
