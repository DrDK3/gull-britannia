# groundeye: the ground at a gull's eye (22 December)

Brief: `reports/agents/briefs/groundeye.md`. Branch `agent/groundeye`. Drawing only: no height, solid, tree, bench or
building's number changes, so **no bake**. The record is in `docs/1967/groundeye.md`; pictures are in
`docs/screenshots/groundeye/`, each `<view>_before.jpg` and `<view>_after.jpg` (with `_high_` for the high preset).

## 1. Paving, quays and yards: done

- **Stones for smears.** Tar, gravel and flags took their near grain from a noise cut at its peaks, which drew pale dashes
  on a smear. They now have a bed of uneven stones (`gStones`, `src/render/ground67/grain.ts`), the same for the ground,
  the roads and the platform, faded to its mean before a stone is a pixel.
- **Dull puddles.** The sky-blue pools are gone: roughness 0.8 on the ground and 0.6 on the roads, with a rim of silt.
- **Wear.** Flags have grit, stains and a walked line; walls have grime and weed at their feet. The course field's blue
  channel is now the distance to the nearest house wall. The working quays' setts have moss, rope rings and tar.
- **Kingswear.** The platform's slabs are paving. The Lower Ferry's cream slab is a pitched stone slip with a granite
  margin and weed below high water (`src/render/ground67/slips.ts`).
- **Sandquay's yard.** The hole of bare mud with a pale kerb round it is the yard's gravel.
- `emb_035`, `quay_035`, `quay_18`, `bay_18`, `float_035`, `kplat_035`, `sq_035`, `klf_road_18`; the review's
  `c_people_embankment_5m`, `u05_sandquay_yard_eye`, `k04_along_platform`.

The changes at Bayard's Cove, on the Embankment's pavement and in `k04` are slight: those were the better grounds already.

## 2. The inn's hard and the New Ground: done, on an inferred surface

Both sheets show open, undivided ground at both places and neither gives a surface. Both are now rolled gravel with thin
grass; today's islands, bays, kerbs and pale strips are gone. The lanes across the New Ground are drawn as the gravel they
cross, and the strips by Mayor's Avenue are grass verges. Mayor's Avenue keeps both carriageways, driven and tar (D97).
Coronation Park's mown lawn runs down to the turn of the road (`VERGES`, `src/render/green/greenMask.ts`, which no plan
reads). Below high water the hard is wet shingle with no grass. The repaint is in the ground's mask and the roads' shader,
not in the satellite picture, so `drapeDrawn` was not needed. `fb_perch`, `fb_air`, `ng_035`, `ng_air`, `gd_18`, `bus_18`.

## 3. St Saviour's: done

The list entry has local stone rubble with dressings of Bath and Salcombe stone. The walls, buttresses, porch and the
tower's lower body are drawn so (`FINISH.masonry`, `rubbleWall`); from the air it fades to the old grey. `sav_east`.
The colours are inferred. The church alone has it (D169).

## 4. The Lower Ferry's slip from the road: partly

From the road at 1.8 m (`lf_road_18`) a parked car and a van fill the lane's mouth, so little of Dartmouth's slip can be
seen: what the picture shows is the tar, which is mended. The fault that was plain was at Kingswear (`klf_road_18`, above).
The Higher Ferry's Dartmouth end (`hf_slip_18`) is a road drawn over its slip, and still reads as tar.

## 5. Small lettering: the blinds done, the number plates not

The buses' blinds read DARTMOUTH and TOTNES in place of a cream dash, near and plain models both (`bus_18`): a place, no
operator and no number. The measured shapes are unchanged. **Number plates are still blocks**: a plate on every model is
a triangle count for every car in the town, and I did not take it on.

## Frame times

`tools/groundeye/mk.cjs` has the fixed cameras. Milliseconds for one draw of the whole scene with a read-back, 1280×720 on
the software renderer, mean of five / least of five. The machine was shared, so the least is the figure to read.

| View | Default before | Default after | High before | High after |
| --- | --- | --- | --- | --- |
| `emb_035` | 1443 / 1153 | 1160 / 1152 | 1761 / 1642 | 2342 / 2108 |
| `emb_18` | 1404 / 1204 | 1270 / 1205 | 1808 / 1663 | 1718 / 1653 |
| `nemb_18` | 1455 / 1164 | 1105 / 1089 | 1555 / 1474 | 1522 / 1510 |
| `quay_035` | 1183 / 1051 | 1067 / 1049 | 1509 / 1457 | 1331 / 1317 |
| `quay_18` | 1199 / 1147 | 1441 / 1140 | 1786 / 1559 | 1414 / 1371 |
| `bay_035` | 1006 / 996 | 1025 / 1007 | 1362 / 1330 | 1374 / 1332 |
| `bay_18` | 1202 / 1057 | 1159 / 1065 | 1461 / 1390 | 1446 / 1440 |
| `float_035` | 1200 / 1068 | 1163 / 1081 | 1629 / 1577 | 1523 / 1515 |
| `float_18` | 1189 / 1122 | 1244 / 1126 | 2162 / 1739 | 1490 / 1474 |
| `kplat_035` | 995 / 932 | 955 / 944 | 1804 / 1474 | 1378 / 1372 |
| `kplat_18` | 1069 / 1014 | 1024 / 1020 | 1656 / 1482 | 1473 / 1459 |
| `ksq_035` | 1124 / 1096 | 1170 / 1156 | 1669 / 1582 | 1581 / 1537 |
| `ksq_18` | 1334 / 1216 | 1228 / 1214 | 1785 / 1653 | 1661 / 1651 |
| `sq_035` | 908 / 866 | 877 / 861 | 1219 / 1171 | 1218 / 1196 |
| `sq_18` | 1143 / 971 | 872 / 863 | 1329 / 1205 | 1246 / 1220 |
| `lf_road_18` | 1159 / 1109 | 1184 / 1131 | 1508 / 1466 | 1468 / 1430 |
| `lf_road_035` | 1085 / 1069 | 1117 / 1094 | 1409 / 1361 | 1453 / 1373 |
| `klf_road_18` | 1256 / 1216 | 1323 / 1255 | 1891 / 1710 | 1700 / 1654 |
| `hf_slip_18` | 1121 / 1028 | 1038 / 1027 | 1519 / 1413 | 1439 / 1432 |
| `fb_road_18` | 925 / 896 | 920 / 917 | 1662 / 1530 | 1378 / 1297 |
| `fb_perch` | 1204 / 1165 | 1241 / 1179 | 1790 / 1748 | 1747 / 1654 |
| `fb_air` | 1482 / 1252 | 1281 / 1240 | 1790 / 1780 | 1793 / 1712 |
| `ng_035` | 1240 / 1064 | 1343 / 1102 | 1371 / 1336 | 1326 / 1310 |
| `gd_18` | 908 / 884 | 920 / 903 | 1486 / 1343 | 1341 / 1327 |
| `ng_18` | 1043 / 973 | 989 / 984 | 1410 / 1355 | 1543 / 1383 |
| `ng_air` | 1241 / 1188 | 1263 / 1228 | 1779 / 1719 | 1897 / 1735 |
| `bus_18` | 961 / 929 | 981 / 966 | 1353 / 1329 | 1429 / 1400 |
| `sav_east` | 928 / 897 | 922 / 907 | 1430 / 1417 | 1472 / 1430 |
| `sav_south` | 959 / 946 | 944 / 931 | 1466 / 1451 | 1627 / 1491 |
| `sav_perch` | 1236 / 1188 | 1205 / 1188 | 1869 / 1798 | 2117 / 1848 |
| `quay_air` | 1512 / 1388 | 1507 / 1417 | 2056 / 2026 | 2085 / 2007 |
| **Mean of the least** | 1072 | 1078 | 1521 | 1504 |

On the default preset the last eight rows were timed again as a pair, both builds one after the other, because my own unit
tests had been running under the first set (which put `sav_perch` at 1,586 and `quay_air` at 1,856). No view has a cost
that stands clear of the noise. `emb_035` on high reads
2,108 after against 1,642 before in the table; it was that run's first view, and timed again as a pair it is 1,629 against
1,634. A graphics card was not tried.

## Checks

On the final code, all exit 0:

- `npm run typecheck`; `npm run lint`; `npm run build`.
- `npx vitest run` on `tests/ground`, `tests/fabric`, `tests/green` and seventeen files of `tests/gull` (finish, grassOver,
  streets, churches, landmarks67, oldtown, kingswear3 to 5, platformFolk, motors, craft, moverShapes, closeup, street1967,
  listed, streams): 35 files, 220 tests. New: `tests/ground/groundeye.test.ts`.
- `npm run e2e -- --only budget`: 32 of 32, no cap raised. `npm run e2e -- --only layout`: passed.

Not run: the whole of `npm test`, and any browser suite but `budget` and `layout`. **Shimmer was not checked in motion**:
the detail fades with the pixel's size by design and the stills from the air are clean, but nobody has flown it.

## Decisions

- **D167** The New Ground and the inn's hard are rolled gravel with grass verges, on no evidence for the surface.
  Recommend: yes, until a photograph of the 1960s says otherwise.
- **D168** The Lower Ferry's slips are pitched stone with a granite margin, also inferred. Recommend: yes.
- **D169** Give the other old churches the rubble of St Saviour's, each after its own list entry. Recommend: yes, as a
  small job of its own.
- **D170** Number plates with letters, on the near model only, if the budget has room. Recommend: leave it.
