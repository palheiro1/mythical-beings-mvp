# Terminology glossary — Mythical Beings (Wisdom Duel)

Reference for the **special terms** of the card game: the card-game terminology
and the mythical-being / card names, as they appear in the English source
catalog `src/i18n/locales/en.ts` (sections `cards.*`, `cardNames.*`,
`cardText.*`, `engine.pending.*` — see `src/i18n/engineText.ts`).

**Purpose:** future reference. When a special term in a target language is
misunderstood or reads awkwardly, it can be mapped back to the English original
here, and an improvement can be found and then applied in the catalog
(`de.ts` / `es.ts` / `fr.ts`).

- **Source of truth:** the English catalog (`en.ts`). Engine-owned English text
  is not changed; translations flow through the existing i18n boundary.
- **Target languages:** German (`de`), Spanish (`es`), French (`fr`) — the
  supported non-English locales.
- **Mythical-being names are not translated** (recorded decision, 2026-12-06):
  Tarasca, Zhar Ptitsa, Adaro, … stay in the original in every language, both in
  this glossary and in the catalogs.
- **Register convention in the rule text (`cardText.*`, `engine.pending.*`):**
  German `du`, Spanish `tú`, French `vous` (formal card-game rulebook register;
  compact cycle labels in `cards.*` use concise imperative/3rd-person phrasing).
- **Capitalization convention:** in Spanish and French, core capitalized English
  game terms (`Conocimiento`/`Savoir`, `Sabiduría`/`Sagesse`, `Poder`/`Puissance`,
  `Defensa`/`Défense`, `Criatura`/`Créature`, `Mercado`/`Marché`) are capitalized
  consistently across both `cards.*` and `cardText.*` / `engine.pending.*`.

Drafted 2026-12-06 (glossary relay, leg 1); reviewed and finalized on
`opencode-go/gemini-4-argon` (leg 2).

## 1. Mythical-being names (creatures)

Kept in the original in every language (`cardNames.*` keys `adaro` …
`'zhar-ptitsa'`). The engine interpolates these names into pending-effect
prompts; the name is never localized.

| ID | English name | de | es | fr |
| --- | --- | --- | --- | --- |
| adaro | Adaro | Adaro | Adaro | Adaro |
| caapora | Caapora | Caapora | Caapora | Caapora |
| dudugera | Dudugera | Dudugera | Dudugera | Dudugera |
| inkanyamba | Inkanyamba | Inkanyamba | Inkanyamba | Inkanyamba |
| japinunus | Japinunus | Japinunus | Japinunus | Japinunus |
| kappa | Kappa | Kappa | Kappa | Kappa |
| kyzy | Kyzy | Kyzy | Kyzy | Kyzy |
| lisovik | Lisovik | Lisovik | Lisovik | Lisovik |
| pele | Pele | Pele | Pele | Pele |
| tarasca | Tarasca | Tarasca | Tarasca | Tarasca |
| trempulcahue | Trempulcahue | Trempulcahue | Trempulcahue | Trempulcahue |
| lafaic | Lafaic | Lafaic | Lafaic | Lafaic |
| tsenehale | Tsenehale | Tsenehale | Tsenehale | Tsenehale |
| tulpar | Tulpar | Tulpar | Tulpar | Tulpar |
| 'zhar-ptitsa' | Zhar Ptitsa | Zhar Ptitsa | Zhar Ptitsa | Zhar Ptitsa |

## 2. Knowledge card names

`cardNames.*` keys `aerial1`–`terrestrial5`. These are elemental knowledge
cards, **not** mythical beings: common-noun card names are translated, while the
six Latin/scientific/international animal ally names (`Lepidoptera`,
`Chiropter`, `Delphinidae`, `Galapago`, `Ursus`, `Lupus`) and `Tsunami` are
intentionally kept invariant across all locales to match the English source
register and printed card titles.

**Cross-reference note:** five knowledge cards name themselves inside their own
rules text (`cardText.aerial4` → Chiropter, `cardText.aquatic2` → Asteroid,
`cardText.aquatic3` → Hurricane, `cardText.terrestrial1` → Ursus,
`cardText.terrestrial3` → Earthquake), and two appear in board badges
(`board.owlWisdom` → Owl, `board.hurricaneBlocked` → Hurricane). Any future
change to a `cardNames.*` entry must update those references in lockstep.

| ID | English | de | es | fr | Notes |
| --- | --- | --- | --- | --- | --- |
| aerial1 | Lepidoptera | Lepidoptera | Lepidoptera | Lepidoptera | Latin order name; kept invariant |
| aerial2 | Blue Sky | Blauer Himmel | Cielo azul | Ciel bleu | |
| aerial3 | Owl | Eule | Búho | Hibou | Also in `board.owlWisdom` |
| aerial4 | Chiropter | Chiropter | Chiropter | Chiropter | Latinate stem; self-referenced in `cardText.aerial4` |
| aerial5 | Migration | Migration | Migración | Migration | |
| aquatic1 | Tsunami | Tsunami | Tsunami | Tsunami | International loanword |
| aquatic2 | Asteroid | Asteroid | Asteroide | Astéroïde | Self-referenced in `cardText.aquatic2` |
| aquatic3 | Hurricane | Hurrikan | Huracán | Ouragan | Self-referenced in `cardText.aquatic3`, `board.hurricaneBlocked` |
| aquatic4 | Delphinidae | Delphinidae | Delphinidae | Delphinidae | Latin family name; kept invariant |
| aquatic5 | Galapago | Galapago | Galapago | Galapago | Printed card title; kept invariant |
| terrestrial1 | Ursus | Ursus | Ursus | Ursus | Latin genus name; self-referenced in `cardText.terrestrial1` |
| terrestrial2 | Serpent | Schlange | Serpiente | Serpent | |
| terrestrial3 | Earthquake | Erdbeben | Terremoto | Séisme | Self-referenced in `cardText.terrestrial3` |
| terrestrial4 | Fire | Feuer | Fuego | Feu | |
| terrestrial5 | Lupus | Lupus | Lupus | Lupus | Latin species name; kept invariant |

## 3. Card-game terminology

Canonical translations for the special terms used across `cards.*`,
`cardText.*`, and `engine.pending.*`.

| Term (English) | de | es | fr | Appears in | Notes |
| --- | --- | --- | --- | --- | --- |
| Creature | Wesen | Criatura | Créature | cards, cardText, pending | Canonical de term is `Wesen` (neuter: `das Wesen`, pl. `die Wesen`) |
| Knowledge card | Wissenskarte | carta de Conocimiento | carte de Savoir | cards, cardText, pending | Capitalize `Conocimiento` (es) and `Savoir` (fr) |
| Knowledge (attribute/domain) | Wissen | Conocimiento | Savoir | cards, board | `board.knowledge`; distinct from Wisdom (`Weisheit`/`Sabiduría`/`Sagesse`) |
| Knowledge Phase | Wissensphase | Fase de Conocimiento | phase de Savoir | cardText | |
| Wisdom | Weisheit | Sabiduría | Sagesse | cards, cardText, pending | Never translate as `Savoir` in fr |
| WisdomCycle | Weisheitszyklus | ciclo de Sabiduría | cycle de Sagesse | table, howToPlay | `table.wisdomCycle` |
| Wisdom requirement | Weisheitsbedarf | requisito de Sabiduría | exigence de Sagesse | cardText, pending | Verb: `benötigen` (de), `requerir` (es), `exiger` (fr) |
| Power | Kraft | Poder | Puissance | cards, cardText, game, table | Canonical de term is `Kraft` (not `Stärke`) |
| Damage | Schaden | Daño / daño | Dégâts / dégât(s) | cards, cardText | es uses `1 punto de daño` or `daño` in prose |
| Defense | Verteidigung | Defensa | Défense | cards, cardText | Capitalized in es/fr rule text |
| Action | Aktion | acción | action | cardText | "without spending an action": `ohne eine Aktion zu verbrauchen` / `sin gastar una acción` / `sans dépenser d’action` |
| Turn | Zug | turno | tour | cardText | "your next turn": `in deinem nächsten Zug` / `en tu próximo turno` / `à votre prochain tour` |
| Market | Markt | Mercado | Marché | cardText, pending | Capitalized in es/fr |
| Hand | Hand | mano | main | cardText, pending | |
| In play | im Spiel | en juego | en jeu | cards, cardText | "While in play": `Solange sie im Spiel ist` / `Mientras esté en juego` / `Tant qu’elle est en jeu` |
| On play | beim Ausspielen | al jugarla | à la mise en jeu | cards, cardText | |
| Play (a card) | ausspielen | jugar | jouer | cards, cardText, pending | Preposition on a Creature: `auf` (de), `sobre` (es), `sur` (fr) |
| Leaves play | verlässt das Spiel | salga del juego | quitte le jeu | cardText | |
| Draw | ziehen | robar | piocher | cards, cardText, pending | |
| Discard | abwerfen | descartar | défausser | cards, cardText, pending | |
| Rotate | drehen | rotar | faire tourner | cards, cardText, pending | fr uses `pivoter` only on the compact `board.rotate` button |
| Rotate back | zurückdrehen | rotar hacia atrás | faire tourner … en arrière | cards, cardText (aerial5) | |
| Rotation step | Schritt | paso | cran | cards, cardText | `einen Schritt` (de), `un paso` (es), `d’un cran` (fr) |
| Final rotation | letzte Drehung | rotación final | rotation finale | cards, cardText | |
| Opponent (noun) | Gegner | oponente | adversaire | cardText, pending | |
| Opposing (adjective) | gegnerisch | rival (pl. rivales) | adverse (pl. adverses) | cards, cardText, pending | Used when modifying `Wesen`/`Criatura`/`Créature` or `Wissenskarte`/`carta de Conocimiento`/`carte de Savoir` |
| Facing (Creature facing X) | gegenüber von X / X gegenüberliegt | frente a X | face à X | cardText (aquatic2, aquatic3, terrestrial1) | |
| Bypasses Defense | ignoriert Verteidigung | ignora la Defensa | ignorent la Défense | cardText ('zhar-ptitsa') | |
| Block play (cannot play on) | Blockiert das Ausspielen / kann … nicht ausspielen | Bloquea jugar / no puede jugar | Bloque le jeu / ne peut pas jouer | cards, cardText (aquatic3) | |

### 3.1 Card labels, cycle summaries, and abbreviations (`cards.*`)

| Term (English) | de | es | fr | Key |
| --- | --- | --- | --- | --- |
| Wisdom {{value}} | Weisheit {{value}} | Sabiduría {{value}} | Sagesse {{value}} | `cards.wisdom` |
| Requires {{value}} Wisdom | Benötigt {{value}} Weisheit | Requiere {{value}} de Sabiduría | Exige {{value}} de Sagesse | `cards.requiresWisdom` |
| Damage {{value}} | Schaden {{value}} | Daño {{value}} | Dégâts {{value}} | `cards.damage` |
| Defense {{value}} | Verteidigung {{value}} | Defensa {{value}} | Défense {{value}} | `cards.defense` |
| Card effect | Karteneffekt | Efecto de la carta | Effet de la carte | `cards.cardEffect` |
| Ally | Verbündeter | Aliado | Allié | `cards.ally` |
| Spell | Zauber | Hechizo | Sort | `cards.spell` |
| Creature (label) | Wesen | Criatura | Créature | `cards.creature` |
| {{element}} {{subtype}} | {{element}}-{{subtype}} | {{subtype}} {{element}} | {{subtype}} {{element}} | `cards.typeLabel` |
| Rotate opposing Creatures back one step | Gegnerische Wesen einen Schritt zurückdrehen | Rota hacia atrás un paso las Criaturas rivales | Fait tourner les Créatures adverses d’un cran en arrière | `cards.aerial5` |
| Gain {{value}} Power | Erhalte {{value}} Kraft | Gana {{value}} de Poder | Gagne {{value}} de Puissance | `cards.aerial2` |
| Rotate another Knowledge card one step | Drehe eine andere Wissenskarte einen Schritt | Rota otra carta de Conocimiento un paso | Fait tourner une autre carte de Savoir d’un cran | `cards.aquatic1` |
| Block play on the opposing Creature | Blockiert das Ausspielen auf das gegnerische Wesen | Bloquea jugar sobre la Criatura rival | Bloque le jeu sur la Créature adverse | `cards.aquatic3` |
| Damage equal to this Creature’s Wisdom | Schaden in Höhe der Weisheit dieses Wesens | Daño igual a la Sabiduría de esta Criatura | Dégâts égaux à la Sagesse de cette Créature | `cards.terrestrial3` |
| Discard opposing Knowledge cards requiring {{value}} Wisdom or less | Wirf gegnerische Wissenskarten ab, die höchstens {{value}} Weisheit benötigen | Descarta cartas de Conocimiento rivales que requieran {{value}} de Sabiduría o menos | Défausse les cartes de Savoir adverses exigeant {{value}} de Sagesse ou moins | `cards.terrestrial4` |
| Replaces {{name}} | Ersetzt {{name}} | Sustituye a {{name}} | Remplace {{name}} | `cards.replaces` |
| Inspect {{name}} | {{name}} ansehen | Inspeccionar {{name}} | Inspecter {{name}} | `cards.inspect` |
| Draw | Ziehen | Robar | Piocher | `cards.draw` |
| REQ | ANF | REQ | REQ | `cards.reqShort` |
| WIS | WEI | SAB | SAG | `cards.wisShort` |
| Rotation {{degrees}} degrees, step {{step}} of {{total}} | Drehung {{degrees}} Grad, Schritt {{step}} von {{total}} | Rotación {{degrees}} grados, paso {{step}} de {{total}} | Rotation {{degrees}} degrés, cran {{step}} sur {{total}} | `cards.rotationAria` |
| , final rotation | , letzte Drehung | , rotación final | , rotation finale | `cards.finalRotation` |

### 3.2 Elements (`cards.element.*`)

| Element | de | es | fr |
| --- | --- | --- | --- |
| Water | Wasser | Agua | Eau |
| Earth | Erde | Tierra | Terre |
| Air | Luft | Aire | Air |
| Fire | Feuer | Fuego | Feu |
| Neutral | Neutral | Neutral | Neutre |

**Combining patterns:**

- **Card type line (`cards.typeLabel`):**
  - `en`: `{{element}} {{subtype}}` → `Water Ally`, `Air Spell`, `Neutral Creature`
  - `de`: `{{element}}-{{subtype}}` → `Wasser-Verbündeter`, `Luft-Zauber`, `Neutral-Wesen`
  - `es`: `{{subtype}} {{element}}` → `Aliado Agua`, `Hechizo Aire`, `Criatura Neutral`
  - `fr`: `{{subtype}} {{element}}` → `Allié Eau`, `Sort Air`, `Créature Neutre`
- **Elemental Knowledge cards in rule text (`cardText.*`):**
  - `de`: `Wasser-Wissenskarte`, `Erd-Wissenskarte`, `Luft-Wissenskarte`
  - `es`: `carta de Conocimiento de Agua`, `carta de Conocimiento de Tierra`, `carta de Conocimiento de Aire`
  - `fr`: `carte de Savoir Eau`, `carte de Savoir Terre`, `carte de Savoir Air`

## 4. Pending-effect prompts (`engine.pending.*`)

The seven engine prompt templates. Their vocabulary follows the tables above;
the interpolated `{{name}}` is a card name localized via
`localizeCardReference` (never a mythical-being translation).

| Key | English template |
| --- | --- |
| `engine.pending.pele` | Pele: choose an opposing Knowledge card with a lower Wisdom requirement than {{name}}. |
| `engine.pending.tulpar` | Tulpar: choose one of your creatures to rotate. |
| `engine.pending.lafaic` | Lafaic: choose one other Knowledge card to rotate. |
| `engine.pending.inkanyamba` | Inkanyamba: you may discard one card from the Market. |
| `engine.pending.handLimit` | Choose a card to discard until your hand has 5 cards. |
| `engine.pending.opponentHandDiscard` | {{name}}: choose one opponent hand card to discard. |
| `engine.pending.marketDraw` | {{name}}: choose one Market card to draw. |

Canonical catalog renderings:

| Key | de | es | fr |
| --- | --- | --- | --- |
| `pele` | Pele: Wähle eine gegnerische Wissenskarte mit geringerem Weisheitsbedarf als {{name}}. | Pele: elige una carta de Conocimiento rival con un requisito de Sabiduría menor que {{name}}. | Pele : choisissez une carte de Savoir adverse avec une exigence de Sagesse inférieure à {{name}}. |
| `tulpar` | Tulpar: Wähle eines deiner Wesen zum Drehen. | Tulpar: elige una de tus Criaturas para rotarla. | Tulpar : choisissez une de vos Créatures à faire tourner. |
| `lafaic` | Lafaic: Wähle eine andere Wissenskarte zum Drehen. | Lafaic: elige otra carta de Conocimiento para rotarla. | Lafaic : choisissez une autre carte de Savoir à faire tourner. |
| `inkanyamba` | Inkanyamba: Du darfst eine Karte vom Markt abwerfen. | Inkanyamba: puedes descartar una carta del Mercado. | Inkanyamba : vous pouvez défausser une carte du Marché. |
| `handLimit` | Wähle eine Karte zum Abwerfen, bis deine Hand 5 Karten hat. | Elige una carta para descartar hasta que tu mano tenga 5 cartas. | Choisissez une carte à défausser jusqu’à ce que votre main ait 5 cartes. |
| `opponentHandDiscard` | {{name}}: Wähle eine Handkarte des Gegners zum Abwerfen. | {{name}}: elige una carta de la mano del oponente para descartar. | {{name}} : choisissez une carte de la main adverse à défausser. |
| `marketDraw` | {{name}}: Wähle eine Marktkarte zum Ziehen. | {{name}}: elige una carta del Mercado para robar. | {{name}} : choisissez une carte du Marché à piocher. |

## 5. Review decisions and catalog alignments (leg 2)

Resolutions from the `opencode-go/gemini-4-argon` review of the glossary and
the `de.ts` / `es.ts` / `fr.ts` catalogs:

1. **de `Creature` → `Wesen`:** `cardText.*`, `engine.pending.tulpar`,
   `howToPlay.*`, and `landing.*` already used `Wesen`, while `cards.creature`,
   `cards.aerial5`, `cards.aquatic3`, `cards.terrestrial3` (and adjacent
   board/tray/table/history strings) used `Kreatur`. Canonicalized on `Wesen`
   so card headers, cycle step labels, and rules text on the same card use one
   term.
2. **de `Power` → `Kraft`:** `cardText.*`, `howToPlay.*`, and `landing.*` used
   `Kraft`, whereas `cards.aerial2`, `game.power`, `table.powerValue`, and
   tutorial/competitive strings used `Stärke`. Canonicalized on `Kraft` across
   `de.ts`.
3. **de `requires Wisdom` verb → `benötigen`:** Aligned `cardText.terrestrial4`
   (`erfordert` → `benötigt`) to match `cards.requiresWisdom` (`Benötigt`) and
   `cards.terrestrial4` (`benötigen`), and aligned `table.wisReq` /
   `table.wisReqShort` (`WIS ANF` / `Wis-Anf.` → `WEI ANF` / `Wei.-Anf.`) to
   match `cards.wisShort` (`WEI`).
4. **fr `Rotation step` → `cran` & `Rotate` → `faire tourner`:** Aligned
   `cards.aerial5` (`d’un pas` / `Fait reculer` → `Fait tourner … d’un cran en
   arrière`), `cards.aquatic1` (`Fait pivoter … d’un pas` → `Fait tourner …
   d’un cran`), and `cards.rotationAria` (`étape` → `cran`) to match
   `cardText.*`.
5. **es & fr capitalization in `cards.*` and `board.owlWisdom`:** Capitalized
   `Conocimiento`/`Savoir`, `Sabiduría`/`Sagesse`, `Poder`/`Puissance`, and
   `Criatura`/`Créature` across `cards.requiresWisdom`, `cards.aerial2`,
   `cards.aerial5`, `cards.aquatic1`, `cards.aquatic3`, `cards.terrestrial3`,
   `cards.terrestrial4`, and `board.owlWisdom` (`Búho +1 de Sabiduría`,
   `Hibou +1 de Sagesse`) so cycle labels match `cardText.*`.
6. **es `Opponent` vs `Opposing`:** Recorded the grammatical distinction used
   by `es.ts`: `oponente` is the noun ("your opponent") and `rival`/`rivales`
   is the adjective ("opposing Creature / Knowledge card"), parallel to French
   `adversaire` (noun) vs `adverse` (adjective).
7. **es `cards.aerial5`:** Aligned `Retrasa un paso las criaturas rivales` to
   `Rota hacia atrás un paso las Criaturas rivales`, matching `cardText.aerial5`.
8. **fr `table.*` Wisdom vs Knowledge:** Fixed `table.wisReq` (`SAV REQ` →
   `SAG REQ`), `table.wisReqShort` (`Sav. req.` → `Sag. req.`),
   `table.wisdomHeader` (`SAVOIR` → `SAGESSE`), `table.wisdomCompact`
   (`Savoir` → `Sagesse`), and `table.wisdomCycle` (`Cycle de savoir` →
   `Cycle de Sagesse`), which had mistranslated Wisdom as Knowledge (`Savoir`).
9. **`cards.typeLabel` word order and compound hyphenation:** Aligned `de` to
   `{{element}}-{{subtype}}` (German compound hyphenation) and `es`/`fr` to
   `{{subtype}} {{element}}` (Romance head-first word order).

## 6. Out of scope

- UI chrome sections outside `cards.*`, `cardNames.*`, `cardText.*`,
  `engine.pending.*` (except where they directly render the glossary's special
  terms on the duel board/table) are not cataloged line-by-line here; this
  glossary can be extended later if needed.
- Engine-owned English text itself is not changed; game logs and other raw
  engine prose remain English until the engine exposes structured message IDs
  (see `docs/tech/i18n.md`, "Known limitations").
