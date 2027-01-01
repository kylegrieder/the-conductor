# Licence for the map data

`resort.json` is a database derived from [OpenStreetMap](https://www.openstreetmap.org/copyright), © OpenStreetMap contributors. It is available under the [Open Database License (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/1-0/). It also covers what is made from that file: `queues.json`, where the queues stand, and `page/mini/park.json`, the tiny park. It does not cover the code around them, which is under the [MIT License](../../LICENSE).

To keep the file small, every outline and line in it is stored as steps from one point to the next, written as text. `page/map/packed-map.ts` turns them back into places.

To rebuild it from the current map:

```sh
npm run map -- --fetch
```

Unless OpenStreetMap gives a building's height, most of those over 100 square metres were measured from the United States Geological Survey's airborne lidar (`CA_CaliforniaGaps_B23`), and the rest are worked out from their storeys or guessed from their size. The choice of which fences to draw, some paving and planting, and some trees come from that survey and from the Department of Agriculture's aerial photographs of May 2024. Both are in the public domain, and `tools/survey.json` holds what was read off them. Fifteen ride positions were placed by hand; `tools/ride-places.ts` lists them.

`rocks.json` holds the heights of the rockwork in Star Wars: Galaxy's Edge, sampled from the same lidar survey, which is in the public domain. It holds nothing from OpenStreetMap.

`1955.json` is Disneyland as it stood on 31 December 1955. The railroad, rivers, main paths, halls, first car parks and hotel come from [OpenHistoricalMap](https://www.openhistoricalmap.org), which is in the public domain under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/); `tools/ohm-1955.json` holds the extract. The rest was placed by hand in `tools/places-1955.ts`, by eye from aerial photographs of 1955, and no photograph is copied here. It holds nothing from OpenStreetMap. To rebuild it, run `npm run 1955`.
