import React, { useMemo, useState } from 'react';
import { BookOpen, Download, GraduationCap, Play, RotateCw, Search, ScrollText, Sparkles, Swords } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Card from '../components/Card.js';
import { Creature, Knowledge } from '../game/types.js';
import { creatures as creatureData, knowledgeCards as knowledgeData } from '@mythicalb/wisdom-duel-engine/catalog';
import { ArenaLink, Input, PageShell, Panel, StatusBadge } from '../components/ui/index.js';
import { localizeCardText } from '../i18n/engineText.js';

const ALL_CREATURES: Creature[] = creatureData as Creature[];
const ALL_KNOWLEDGES: Knowledge[] = knowledgeData as Knowledge[];
const UNIQUE_KNOWLEDGES = ALL_KNOWLEDGES.filter(
  (knowledge, index, cards) => cards.findIndex((candidate) => candidate.id === knowledge.id) === index,
);

type CardTypeFilter = 'all' | 'creature' | 'knowledge' | 'ally' | 'spell';
type ElementFilter = 'all' | 'earth' | 'water' | 'air' | 'fire';

const matchesCardFilters = (
  cardElement: string,
  searchableText: string,
  selectedElement: ElementFilter,
  normalizedQuery: string,
) => (
  (selectedElement === 'all' || cardElement === selectedElement)
  && (!normalizedQuery || searchableText.toLocaleLowerCase().includes(normalizedQuery))
);

const HowToPlay: React.FC = () => {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const [cardType, setCardType] = useState<CardTypeFilter>('all');
  const [element, setElement] = useState<ElementFilter>('all');

  const normalizedQuery = searchQuery.trim().toLocaleLowerCase();

  const filteredCreatures = useMemo(
    () => cardType !== 'all' && cardType !== 'creature'
      ? []
      : ALL_CREATURES.filter((creature) => matchesCardFilters(
        creature.element,
        `${creature.name} ${creature.element} ${creature.passiveAbility}`,
        element,
        normalizedQuery,
      )),
    [cardType, element, normalizedQuery],
  );

  const filteredKnowledge = useMemo(
    () => cardType === 'creature'
      ? []
      : UNIQUE_KNOWLEDGES.filter((knowledge) => (cardType === 'all' || cardType === 'knowledge' || cardType === knowledge.type) && matchesCardFilters(
        knowledge.element,
        `${knowledge.name} ${knowledge.element} ${knowledge.type} Knowledge card ${knowledge.effect}`,
        element,
        normalizedQuery,
      )),
    [cardType, element, normalizedQuery],
  );

  const resultCount = filteredCreatures.length + filteredKnowledge.length;

  return (
    <PageShell contentClassName="grid gap-6 pb-24 lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="hidden lg:block">
        <Panel className="sticky top-[calc(var(--navbar-height)+24px)] p-4">
          <p className="mb-4 text-xs font-bold uppercase tracking-normal text-slate-500">{t('howToPlay.compendium')}</p>
          <nav className="space-y-2 text-sm">
            <a href="#overview" className="flex items-center gap-2 rounded-lg bg-violet-500/15 px-3 py-2 text-violet-100"><BookOpen className="h-4 w-4" aria-hidden /> {t('howToPlay.overview')}</a>
            <a href="#quick-start" className="flex items-center gap-2 rounded-lg px-3 py-2 text-slate-300 hover:bg-white/[0.05]"><GraduationCap className="h-4 w-4" aria-hidden /> {t('howToPlay.quickStart')}</a>
            <a href="#card-finder" className="flex items-center gap-2 rounded-lg px-3 py-2 text-slate-300 hover:bg-white/[0.05]"><Search className="h-4 w-4" aria-hidden /> {t('howToPlay.cardFinder')}</a>
            <a href="#rulebook" className="flex items-center gap-2 rounded-lg px-3 py-2 text-slate-300 hover:bg-white/[0.05]"><ScrollText className="h-4 w-4" aria-hidden /> {t('howToPlay.rulebook')}</a>
            <a href="#creatures" className="flex items-center gap-2 rounded-lg px-3 py-2 text-slate-300 hover:bg-white/[0.05]"><Sparkles className="h-4 w-4" aria-hidden /> {t('howToPlay.creatures')}</a>
            <a href="#knowledge" className="flex items-center gap-2 rounded-lg px-3 py-2 text-slate-300 hover:bg-white/[0.05]"><Sparkles className="h-4 w-4" aria-hidden /> {t('howToPlay.knowledge')}</a>
          </nav>
        </Panel>
      </aside>

      <div className="space-y-6">
        <Panel id="overview" className="arena-banner p-6 sm:p-8" glow>
          <StatusBadge tone="violet" className="mb-4">{t('howToPlay.playerReference')}</StatusBadge>
          <h1 className="font-display text-4xl font-black text-slate-50 sm:text-5xl">{t('howToPlay.title')}</h1>
          <p className="mt-3 max-w-3xl text-slate-300">{t('howToPlay.lead')}</p>
        </Panel>

        <Panel id="quick-start" className="p-5 sm:p-6" glow>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
            <div>
              <StatusBadge tone="blue"><GraduationCap className="h-3.5 w-3.5" aria-hidden /> {t('howToPlay.trainingBadge')}</StatusBadge>
              <h2 className="mt-3 font-display text-3xl font-bold text-slate-50">{t('howToPlay.learnTurnTitle')}</h2>
              <p className="mt-2 max-w-3xl text-slate-300">{t('howToPlay.learnTurnLead')}</p>
            </div>
            <ArenaLink href="/bot-selection" icon={<Play className="h-4 w-4" aria-hidden />}>
              {t('howToPlay.startGuided')}
            </ArenaLink>
          </div>

          <ol className="mt-6 grid list-none gap-3 sm:grid-cols-2 xl:grid-cols-5" aria-label={t('howToPlay.stepsAria')}>
            {([
              ['1', t('howToPlay.step1Title'), t('howToPlay.step1Desc')],
              ['2', t('howToPlay.step2Title'), t('howToPlay.step2Desc')],
              ['3', t('howToPlay.step3Title'), t('howToPlay.step3Desc')],
              ['4', t('howToPlay.step4Title'), t('howToPlay.step4Desc')],
              ['5', t('howToPlay.step5Title'), t('howToPlay.step5Desc')],
            ] as const).map(([number, title, description]) => (
              <li key={number} className="rounded-xl border border-white/10 bg-black/20 p-4">
                <span className="grid h-8 w-8 place-items-center rounded-full border border-cyan-300/35 bg-cyan-500/10 text-sm font-black text-cyan-100" aria-hidden>{number}</span>
                <h3 className="mt-3 font-bold text-slate-100">{title}</h3>
                <p className="mt-1 text-sm leading-5 text-slate-400">{description}</p>
              </li>
            ))}
          </ol>

          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-400">
            <span className="inline-flex items-center gap-2"><Swords className="h-4 w-4 text-amber-300" aria-hidden /> {t('howToPlay.twoActions')}</span>
            <span className="inline-flex items-center gap-2"><RotateCw className="h-4 w-4 text-cyan-300" aria-hidden /> {t('howToPlay.rotationNote')}</span>
          </div>
        </Panel>

        <Panel id="card-finder" className="p-5">
          <div className="grid gap-4 lg:grid-cols-[minmax(240px,1fr)_auto_auto] lg:items-end">
            <label className="block">
              <span className="mb-2 block text-sm font-bold text-slate-200">{t('howToPlay.searchLabel')}</span>
              <span className="relative block">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden />
                <Input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder={t('howToPlay.searchPlaceholder')}
                  className="pl-10"
                />
              </span>
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-bold text-slate-200">{t('howToPlay.cardType')}</span>
              <select
                value={cardType}
                onChange={(event) => setCardType(event.target.value as CardTypeFilter)}
                className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-3 text-sm text-slate-100 focus:border-cyan-300/60 focus:outline-none focus:ring-2 focus:ring-cyan-400/15"
              >
                <option value="all">{t('howToPlay.allCardTypes')}</option>
                <option value="creature">{t('howToPlay.creatures')}</option>
                <option value="knowledge">{t('howToPlay.knowledgeCards')}</option>
                <option value="ally">{t('howToPlay.allies')}</option>
                <option value="spell">{t('howToPlay.spells')}</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-bold text-slate-200">{t('howToPlay.element')}</span>
              <select
                value={element}
                onChange={(event) => setElement(event.target.value as ElementFilter)}
                className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-3 text-sm text-slate-100 focus:border-cyan-300/60 focus:outline-none focus:ring-2 focus:ring-cyan-400/15"
              >
                <option value="all">{t('howToPlay.allElements')}</option>
                <option value="earth">{t('cards.element.earth')}</option>
                <option value="water">{t('cards.element.water')}</option>
                <option value="air">{t('cards.element.air')}</option>
                <option value="fire">{t('cards.element.fire')}</option>
              </select>
            </label>
          </div>
          <p className="mt-3 text-sm text-slate-400" role="status" aria-live="polite">
            {t('howToPlay.resultCount', { count: resultCount })}
          </p>
        </Panel>

        <Panel id="rulebook" className="grid gap-5 p-5 md:grid-cols-[180px_1fr_auto] md:items-center">
          <div className="mx-auto h-40 w-32 overflow-hidden rounded-xl border border-amber-300/25 shadow-[0_16px_34px_rgba(0,0,0,0.34)] md:mx-0">
            <div className="card-back-face h-full w-full" aria-hidden>
              <img src="/logos/logo-header-dark.webp" alt="" width="520" height="388" className="card-back-crest" />
            </div>
          </div>
          <div>
            <h2 className="font-display text-3xl font-bold text-slate-50">{t('howToPlay.rulebookTitle')}</h2>
            <p className="mt-2 text-slate-300">{t('howToPlay.rulebookLead')}</p>
          </div>
          <ArenaLink href="/RULEBOOK.pdf" target="_blank" rel="noopener noreferrer" icon={<Download className="h-4 w-4" aria-hidden />}>
            {t('howToPlay.downloadRulebook')}
          </ArenaLink>
        </Panel>

        <Panel id="creatures" className="p-5">
          <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <StatusBadge tone="amber">{t('howToPlay.creatures')}</StatusBadge>
              <h2 className="mt-3 font-display text-3xl font-bold text-slate-50">{t('howToPlay.creatureCards')}</h2>
              <p className="mt-1 text-sm text-slate-400">{t('howToPlay.creatureLead')}</p>
            </div>
            <span className="text-sm text-slate-500">{t('howToPlay.creaturesShown', { shown: filteredCreatures.length, total: ALL_CREATURES.length })}</span>
          </div>
          {filteredCreatures.length > 0 ? (
            <div className="grid grid-cols-2 justify-items-center gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
            {filteredCreatures.map((creature) => (
              <div key={creature.id} className="flex flex-col items-center text-center">
                <div className="mb-3 h-[210px] w-[150px]">
                  <Card card={creature} isDisabled={true} imageLoading="lazy" />
                </div>
                <p className="max-w-[170px] text-xs leading-5 text-slate-400">{localizeCardText(t, creature.id, creature.passiveAbility)}</p>
              </div>
            ))}
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-white/15 bg-black/20 p-5 text-sm text-slate-400">{t('howToPlay.noCreatures')}</p>
          )}
        </Panel>

        <Panel id="knowledge" className="p-5">
          <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <StatusBadge tone="blue">{t('howToPlay.knowledge')}</StatusBadge>
              <h2 className="mt-3 font-display text-3xl font-bold text-slate-50">{t('howToPlay.knowledgeCardsTitle')}</h2>
              <p className="mt-1 text-sm text-slate-400">{t('howToPlay.knowledgeLead')}</p>
            </div>
            <span className="text-sm text-slate-500">{t('howToPlay.cardsShown', { shown: filteredKnowledge.length, total: UNIQUE_KNOWLEDGES.length })}</span>
          </div>
          {filteredKnowledge.length > 0 ? (
            <div className="grid grid-cols-2 justify-items-center gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
            {filteredKnowledge.map((knowledge) => (
              <div key={knowledge.id} className="flex flex-col items-center text-center">
                <div className="mb-3 h-[210px] w-[150px]">
                  <Card card={knowledge} isDisabled={true} imageLoading="lazy" />
                </div>
                <p className="max-w-[170px] text-xs leading-5 text-slate-400">
                  {knowledge.effect}
                </p>
              </div>
            ))}
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-white/15 bg-black/20 p-5 text-sm text-slate-400">{t('howToPlay.noKnowledge')}</p>
          )}
        </Panel>
      </div>
    </PageShell>
  );
};

export default HowToPlay;
