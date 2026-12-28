# Licence for the map data

`resort.json` is a database derived from [OpenStreetMap](https://www.openstreetmap.org/copyright), © OpenStreetMap contributors. It is available under the [Open Database License (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/1-0/). This applies to that file only, not to the code around it.

To keep the file small, every outline and line in it is stored as steps from one point to the next, written as text. `page/map/packed-map.ts` turns them back into places.

To rebuild it from the current map:

```sh
npm run map -- --fetch
```

Unless OpenStreetMap gives a building's height, most of those over 100 square metres were measured from the United States Geological Survey's airborne lidar (`CA_CaliforniaGaps_B23`), and the rest are worked out from their storeys or guessed from their size. The choice of which fences to draw, some paving and planting, and some trees come from that survey and from the Department of Agriculture's aerial photographs of May 2024. Both are in the public domain, and `tools/survey.json` holds what was read off them. Fifteen ride positions were placed by hand; `tools/ride-places.ts` lists them.

`rocks.json` holds the heights of the rockwork in Star Wars: Galaxy's Edge, sampled from the same lidar survey, which is in the public domain. It holds nothing from OpenStreetMap.
