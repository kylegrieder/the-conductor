# Licence for the map data

`resort.json` is a database derived from [OpenStreetMap](https://www.openstreetmap.org/copyright), © OpenStreetMap contributors. It is available under the [Open Database License (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/1-0/). This applies to that file only, not to the code around it.

To keep the file small, every outline and line in it is stored as steps from one point to the next, written as text. `page/map/packed-map.ts` turns them back into places.

To rebuild it from the current map:

```sh
npm run map -- --fetch
```

Building heights that are not in OpenStreetMap are guesses. Fifteen ride positions were placed by hand; `tools/ride-places.ts` lists them.
