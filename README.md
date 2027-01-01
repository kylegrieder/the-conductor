# The Conductor

A living map of the Disneyland Resort in Anaheim, conducted by a 1930-style cartoon mouse. Live ride waits, the last 24 hours, and the rest of today's forecast.

**Status:** milestone 4 of 6. The page opens on a live 3D park under Anaheim's real sky, conducted by Mickey, with a timeline that replays the last 24 hours and plays the rest of today's forecast. A plain table is one click away. The Claude guide and the engineering view come next.

## Ask Mickey

Mickey's answers are powered by Claude. A question passes from the cheapest check to the dearest, so most abuse costs nothing:

1. A signed session, which needs a human check (Cloudflare Turnstile).
2. Limits for each visitor, and a reservation from the site's daily and monthly budget.
3. A small model decides whether the question is about Disney.
4. Claude answers with eight tools: five read the park's data, and three move the 3D view.

Claude is told never to type a wait. Tools hand it references such as `{{w3}}`, and the server swaps in the real ride and number, so those figures cannot drift or attach to the wrong ride.

The page sends questions straight to the function, because Hosting holds a reply back until it is complete, and the answer would arrive all at once. That is another host, so the session travels in a header instead of a cookie.

It is closed until the settings document in Firestore opens it. The server holds no Claude key: it runs as its own Google account and swaps a Google-signed token for a Claude one that lasts ten minutes. `tools/setup-guide.sh` sets that up, and `npm run eval` measures the guard and the answers against the real models, which costs money.

## How it works

```
Browser
   |  GET /api/park        cached by the CDN for 60 s
   v
Firebase Hosting -- static files; passes /api to the functions
   |-- api    returns the ready-made snapshot
   |-- poll   every five minutes: reads the feeds, updates the day
   v
Firestore -- one document of state, one ready-made snapshot
```

- **Nothing is invented.** A ride that is open with no posted wait, a ride that is down, and a time the server was not watching are three different things, and the page says which.
- **The logic is pure.** Each run takes the old state and one set of readings, and returns the new state. The network and database sit at the edges, so tests need neither.
- **Visitors never reach the data source.** One scheduled job does, every five minutes.

## Run it

```sh
npm ci && npm ci --prefix functions
npm test
npm run local    # live data and the page on http://localhost:8787
```

Test data is invented. Recorded park data is never committed, because its terms do not allow republishing it.

## Tools

Mickey's dance is traced from *The Barnyard Concert* (1930, public domain in the US), Internet Archive item `17-the-barnyard-concert-1930`, which is not kept here. `npm run trace -- path/to/film.mp4` decodes his first turn as a conductor in the installed Chrome, traces each drawing into filled outlines, mends the film's flaws (ears, baton, tongue, specks) and rewrites `page/scene/mickey/dance.bin`.

## Tiny park

`/mini/` is a 160-pixel-wide park for embedding on [kyleg.net](https://kyleg.net/projects), the only site that `firebase.json` lets frame it. It is drawn in plain WebGL from `page/mini/park.json`, which `npm run mini` makes from the map. Run it again whenever the map changes; a test fails until you do.

## Deploy

Merging to `main` runs the checks, deploys to Firebase and confirms the live data is fresh. GitHub signs in to Google without a stored key. `tools/setup-deploy.sh` holds the one-time setup, run by a project owner in Google Cloud Shell.

Each pull request gets a comment linking a preview of its page, which uses the live site's data and server code. `tools/setup-previews.sh` is its one-time setup.

The live data needs no keys. A free [Parky key](https://parkypass.com/developers/keys) raises its request limits: `tools/setup-parky.sh`, run by a project owner in Google Cloud Shell, checks the key and stores it in Secret Manager. `tools/setup-themeparks.sh` does the same for a free ThemeParks.wiki key, which lets the record book start 29 days back instead of 6.

Previews and `npm run local` also have developer tools behind a **Dev** button, or the backquote key: time and date, weather, waits, layers, quality and camera. **Copy link** puts the settings in the address. A normal build leaves them out.

## Credits

Live waits, shows and crowd levels by [Parky](https://parkypass.com/). Hourly forecasts, history and the backup for the rest are [Powered by ThemeParks.wiki](https://www.themeparks.wiki). Weather by [Open-Meteo](https://open-meteo.com) (CC BY 4.0). Freeway speeds by [Caltrans](https://cwwp2.dot.ca.gov/). Hourly traffic shares by the [Federal Highway Administration](https://www.fhwa.dot.gov/policyinformation/pubs/our_nations_highways_2026/). Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the [Open Database License](page/map/LICENSE.md).

## License

The code is under the [MIT License](LICENSE): use it, change it and share it, for anything, as long as you keep the copyright notice. These parts are different:

- **Map data.** `page/map/resort.json`, and `page/map/queues.json` and `page/mini/park.json`, which are made from it, come from OpenStreetMap. They are under the [Open Database License](page/map/LICENSE.md), so credit OpenStreetMap contributors and share changes to the data under the same license.
- **Live data.** Parky, ThemeParks.wiki and the other services have their own terms. Get your own keys and credit them as they ask.
- **Logo.** `page/public/kg.svg` is the author's own mark and is not licensed for reuse.
- **Disney.** The license covers only this project's code. It gives no rights to Disney's names, characters or designs.

Unofficial. Not affiliated with Disney.
