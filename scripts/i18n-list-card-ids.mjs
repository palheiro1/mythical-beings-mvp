#!/usr/bin/env node
/**
 * Prints every card ID exposed by the Wisdom Duel engine catalog (creatures and
 * knowledge cards), one per line.
 *
 * The i18n catalogs cover engine-owned card names and rules text under
 * `cardNames.*` / `cardText.*` (plan-il8n.md Phase 4). Those sections must list
 * exactly these IDs; `tests/i18n/engineText.test.ts` enforces the match, and this
 * script is the manual cross-check to run after engine dependency upgrades.
 */
import { creatures, knowledgeCards } from '@mythicalb/wisdom-duel-engine/catalog';

for (const card of [...creatures, ...knowledgeCards]) {
  console.log(card.id);
}
