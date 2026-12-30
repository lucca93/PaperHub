# WASTELAND: Balance

How the numbers are tuned and what they were measured with. Targets: [`WASTELAND-STRUCTURE.md`](WASTELAND-STRUCTURE.md) section 12. As of 29 December 2026.

## 1. What is used for measuring

| Tool | Purpose |
| --- | --- |
| `tools/oedland/simulation.mjs` | whole lives with the test player, `--bericht ORDNER --lang` evaluates them. Invocation in the header of the file |
| `tools/oedland/lebensspieler.mjs` | the test player. It only reads the views and sends their actions, like the interface. Three ways of playing (`MANNERS`) |
| `tools/oedland/bauweisen.mjs` | individual fights with the best possible equipped characters, looks for anything overpowered or unplayable |
| `tests/rules/oedland-balance.test.mjs` | short fixed run per style with coarse limits |

Four styles: rifle (barracks), close combat (wilderness), technique (workshop), secretiveness (courier).
Three ways of playing: **balanced** is calibrated and counts for the targets. **Cautious** avoids fights, gathers, turns back early, only takes safe goals. **Daredevil** seeks fights and elites, goes up to two stages above itself, heals late, never flees. The last two are deliberately extreme and serve only as a cross-check.

## 2. Targets and measured values

Final state of the rules of 29 December 2026, seeds 51 to 53, up to 90 expeditions per life. These seeds were never used for tuning. To the right, the same measurement with seeds 41 to 43, one step earlier (before the last small rule changes in section 4), and both series together.

**"Normal", balanced: 12 lives and 1080 expeditions each, 3104 and 3127 fights**

| | Target | Final state | 41 to 43 | both, 24 lives | |
| --- | --- | --- | --- | --- | --- |
| Rounds per fight | 3 to 7 | 4.2 | 4.1 | 4.2 | met |
| Fights won | 92 to 98 % | 95.7 % | 95.2 % | 95.5 % | met |
| Expeditions failed | 6 to 16 % | 6.6 % | 5.5 % | 6.0 % | at the lower edge |
| Level 10 after | 9 to 14 | 11.9 | 11.9 | 11.9 | met |
| Level 20 after | 28 to 40 | 32.3 | 33.7 | 33.0 | met |
| Level 30 after | 55 to 75 | 62.5 | 64.0 | 63.3 | met |
| Main story after | 60 to 90 | 81.7 (9 of 12) | 80.6 (9 of 12) | 81.1 (18 of 24) | every fourth life had not finished by 90 |
| Spread between styles, level 10 / 20 / 30 | at most 20 % | 37 / 34 / 24 % | 15 / 13 / 21 % | 22 / 19 / 22 % | narrowly missed |
| Tokens at departure | scarce, never empty | 46, 155, 366, 654, 1257, 2416 | 42, 148, 391, 657, 1231, 2589 | | scarce up to about expedition 50, no longer after that |

Tokens per section: expedition 1–10, 11–20, 21–35, 36–50, 51–70, 71–90. Spread between styles: slowest against fastest. It varies strongly with three lives per style, so the column with 24 lives is the one that counts.

Per style, both series together, 6 lives each:

| Style | won | failed | Level 10 / 20 / 30 after | Story after |
| --- | --- | --- | --- | --- |
| Rifle | 95.3 % | 5.9 % | 13.2 / 36.2 / 68.7 | 87.0 (2 of 6) |
| Close combat | 97.2 % | 2.8 % | 11.8 / 31.3 / 56.2 | 77.7 |
| Technique | 94.8 % | 8.5 % | 10.8 / 30.5 / 61.5 | 81.2 (5 of 6) |
| Secretiveness | 94.5 % | 6.9 % | 11.8 / 34.0 / 66.7 | 82.8 (5 of 6) |

Close combat is the safest and in the long run fastest style; its failure rate on its own lies below the band. Rifle is the slowest.

**Other difficulties, balanced** (Severe: seeds 41 and 42 of 29.12.2026, Light and Unrelenting: state of 28.12.2026)

| | Lives / expeditions | Target failed | measured | won | Level 10 / 20 / 30 after |
| --- | --- | --- | --- | --- | --- |
| Light | 4 / 360 | under 5 % | 0.6 % | 99.5 % | 10.5 / 28.5 / 54.0 |
| Severe | 8 / 720 | 15 to 30 % | 15.1 % | 88.7 % | 17.6 / 44.9 / 72.6 (7 of 8) |
| Unrelenting | 12 / 118 | none set | all fell, after 1 to 32 expeditions | 90.8 % | only 5 of 12 reached level 10 |

On Severe the range goes from 7.2 % (close combat) to 25.6 % (technique).

**Cross-check with a different way of playing, "Normal": 12 lives, 1080 expeditions each** (state of 28.12.2026)

| | Fights | won | failed | Level 10 / 20 / 30 after | Story by 90 |
| --- | --- | --- | --- | --- | --- |
| cautious | 1992 | 95.6 % | 2.5 % | 14.8 / 43.0 / 74.5 (8 of 12) | 0 of 12 |
| daredevil | 3482 | 89.7 % | 33.2 % | 14.9 / 39.8 / 64.9 (10 of 12) | 5 of 12 |

Both make progress and get stuck nowhere. Caution costs about a quarter more expeditions; with recklessness a third of the expeditions fail. It hits the rifle hardest (46.3 % failed), presumably because it needs cover and this player avoids it. Cautious secretiveness is the slowest (level 26 to 29 after 90); it fights only 0.8 times per expedition.

## 3. Builds

Sought: fights from level 20 in under two rounds, or builds that are not playable. 24 to 48 fights per row, with the best weapon, modules, clothing and affixes possible at that level.

| | fastest build | Rounds |
| --- | --- | --- |
| ordinary, heavy and elite groups, level 20 / 30 / 40 | blade with "Quitting Time", potions and stimulant | 2.3 / 2.4 / 2.5 |
| best single weapon, open fight without potions, level 20 / 40 | crowbar, "Tear Salt" | 3.1 / 2.6 |
| weapon with set, from hiding, level 20 / 40 | field knife or "Quitting Time" with the Runner set | 2.8 / 2.8 |
| bosses, level 20 / 30 / 40, before the change (12 fights) | sniper, continuous fire, assassin | 1.4 / 1.4 / 1.2 |
| bosses, level 20 / 30 / 40, now | sniper, blade, assassin | 3.6 / 3.5 / 3.4 |

None of it was unplayable: every talent tree on its own and every weapon ordinarily equipped, at levels 10 and 25. Weak (under 75 % won) at level 25 were a rifleman who only learns the Trade tree (71 %), and the ordinary burning glass without good modules (71 %). Against bosses, ordinarily equipped characters of the rifle and technique styles win 58 to 83 % (24 fights per stage); in whole playthroughs, with preparation, it is 88 %.

## 4. Adjustment levers

All under `modules/ch.paperhub.oedland/rules/`.

| Effect | File | Name |
| --- | --- | --- |
| Health and damage of enemies per level, has the strongest effect | `balance/kampf.mjs` | `FOE.curve` |
| Bosses: health, damage, halt at phase change | `balance/kampf.mjs` | `FOE.boss` (`hp`, `dmg`, `grow`, `hold`) |
| Abilities, turret and mine, potions | `balance/kampf.mjs`, `data/ausruestung.mjs` | `ABILITY`, `DEVICE`, `HURT`, `USES` |
| Pace of levels | `balance/held.mjs` | `XP_PACE`, `XP_BOSS`, `XP_ELITE` |
| Experience on the way | `balance/tour.mjs` | `FIGHT_XP`, `GOAL_XP`, `EVENT`, `PUZZLE`, `SNEAK.xp` |
| Strength of the styles | `balance/grund.mjs`, `balance/held.mjs` | `ATTR_FX`, `TALENT_STATS`, `TALENT_RULES`, `ORIGIN` |
| Difficulties | `balance/grund.mjs` | `DIFFICULTY` |
| Number of enemies, heavy fights, ambush | `balance/tour.mjs` | `FOES_N`, `AMBUSH` |
| Loot, rarity, focus of the regions | `balance/tour.mjs`, `data/gebiete.mjs` | `LOOT`, `LOOT_RARITY`, `LOOT_AIM`, `LOOT_MORE`, `loot` per region |
| From when unique items drop | `data/besonderes.mjs` | `UNIQUES[].from` |
| Tokens: income | `balance/tour.mjs`, `balance/basis.mjs` | `MONEY`, `TRADER_RATE`, `TRADE` |
| Tokens: expenses | `balance/basis.mjs` | `ROOM_COST`, `LAB_COST`, `CRAFT` |
| Healing between expeditions | `balance/basis.mjs` | `HOME_HEAL`, `REST_HEAL` |

Last changed, after the search in section 3:

1. Bosses change phase at most once per round and do not fall in the round of the change (`kampfkern.mjs` `leastOf`, `FOE.boss.hold`). Before, a single strong round skipped all three phases.
2. The pick-me-up works once per round.
3. Successfully avoiding a fight gives 35 % of its experience (`SNEAK.xp`).
4. "Quitting Time" and "Winter" also reliably crit in your own round after shock or frost has worn off (`kampfkern.mjs` `heroEdge`). "Winter" slows with 60 instead of 30 % (`data/besonderes.mjs` `frostc`). Before, the effect almost never occurred.

| Share of attacks with the effect, 120 fights | before | after |
| --- | --- | --- |
| "Quitting Time", level 20 | 0 of 539 (0.0 %) | 43 of 537 (8.0 %) |
| "Quitting Time", level 40 | 36 of 967 (3.7 %) | 110 of 944 (11.7 %) |
| "Winter", level 30 | 19 of 783 (2.4 %) | 109 of 784 (13.9 %) |
| "Winter", level 40 | 8 of 689 (1.2 %) | 74 of 690 (10.7 %) |

Wins and rounds, 40 fights each, before → after:

| Weapon, level | ordinary | heavy | bosses |
| --- | --- | --- | --- |
| "Quitting Time", 20 | 100 %, 4.5 → 4.4 | 100 %, 4.9 → 4.9 | 98 %, 7.0 → 6.8 |
| "Quitting Time", 40 | 100 %, 4.3 → 4.2 | 100 %, 5.0 → 4.9 | 95 %, 6.1 → 5.8 |
| "Winter", 30 | 90 %, 5.4 → 5.3 | 60 → 63 %, 6.7 → 6.9 | 65 %, 7.8 → 6.6 |
| "Winter", 40 | 55 %, 5.9 → 5.8 | 28 → 43 %, 6.4 → 6.3 | 57 → 55 %, 7.9 → 7.2 |

With 40 fights, differences of a few percentage points are chance. The rounds of the builds with "Quitting Time" in section 3 have stayed the same.

After every change to these numbers: run `oedland-kampf-balance` and `oedland-balance`, then at least eight lives with new seeds.

## 5. What the simulation does not cover

- **Humans.** The test player does not learn from defeats, never changes its way of playing and follows fixed talent lists. 26 of the 70 talents, the automatic weapons and about half of the base weapons never appear in its runs. They have only been checked in individual fights.
- **Unrelenting.** It plays the same with one life as with many. Whether a cautious human can manage it is open.
- **Time after the story.** 86 expeditions, 13 of them in the Grey Zone, never deeper than depth 1. The masteries are unmeasured.
- **Tokens at the end.** The test player never rerolls affixes. At levels 34 to 40 this usually costs 125 to 330 tokens per roll, can be done any number of times and would be the use for the surplus. Whether it is perceived as such will only show in play.
- **Unique items.** They are in hand 78 % of the time; from expedition 50 hardly any weapon find is better. Whether that is a nuisance, the simulation does not measure.
- **Variance.** Three to six lives per style are few. Failure rates per style can be off by several percentage points; the sum over all styles is more reliable.
