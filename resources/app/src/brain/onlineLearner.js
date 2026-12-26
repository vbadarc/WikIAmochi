/**
 * onlineLearner.js - Módulo de aprendizaje por internet seguro para niños
 * Consulta fuentes verificadas (API infantil y respaldo escolar de Wikipedia),
 * usa autocorrección ortográfica (srinfo=suggestion + fonética española),
 * evalúa artículos completos por secciones y guarda caché compactada v5.
 */

import {
    analyzeQuestion,
    normalizeBase,
    stemSpanish,
    fuzzyWordMatch,
    spanishPhonetic,
    TITLE_ACCENT_MAP
} from './textNormalizer.js';

const CACHE_STORAGE_KEY = 'gloop_learned_knowledge_v6';
const MAX_EVAL_CHARS = 120000;
const MAX_CACHE_CHARS = 10000;
const DISAMBIGUATION_RE = /(?:puede referirse a|hace referencia a varios art[ií]culos|designa a:|t[eé]rmino puede hacer referencia)/i;
const ANIMAL_ATTR_RE = /\b(?:rosa|rosas|rosado|color|comen|come|duermen|duerme|viven|vive|pluma|plumas|alas|patas|pico|cola|pelaje|piel|corazones|corazon|camuflaje)\b/i;
const LIST_TITLE_RE = /^(?:animales en |lista de |anexo:|categoria:|tipos de |clasificacion de )/i;
const NON_BIO_TITLE_RE = /revoluci[oó]n|protesta|elecciones|pel[ií]cula|canci[oó]n|[aá]lbum|discograf[ií]a/i;
const NON_ENCYCLOPEDIC_INTRO_RE = /\b(?:historieta|c[oó]mic|novela|pel[ií]cula|canci[oó]n|[aá]lbum musical|sencillo de|serie de televisi[oó]n|videojuego|episodio de|obra de teatro|manga|anime|mortadelo|filem[oó]n)\b/i;
const BIO_RE = /\b(?:animal|ave|p[aá]jaro|mam[ií]fero|especie|taxonom[ií]a|pez|peces|reptil|insecto|cet[aá]ceo|crust[aá]ceo|anfibio|vertebrado|invertebrado|cefal[oó]podo|molusco|plumaje|depredador|c[aá]nido|felino|quelonio|saurio)\b/i;

const INTENT_REFINEMENT_TERMS = {
    diet: 'alimentacion dieta',
    lifespan: 'esperanza de vida longevidad anos',
    habitat: 'habitat distribucion',
    inventor: 'inventor historia',
    color: 'cambio de color camuflaje pigmento',
    size_speed: 'tamano peso velocidad',
    quantity: 'anatomia numero',
    cause_why: 'formacion origen causa',
    process_how: 'como funciona mecanismo',
    population: 'poblacion habitantes demografia',
    capital: 'capital'
};

export class OnlineLearner {
    constructor(personalityInstance = null) {
        this.cache = new Map();
        this.personality = personalityInstance;
        this.vikidiaApiUrl = 'https://es.vikidia.org/w/api.php';
        this.wikipediaSearchApiUrl = 'https://es.wikipedia.org/w/api.php';
        this.initLocalMemory();
    }

    setPersonality(personality) {
        this.personality = personality;
    }

    _norm(str) {
        return normalizeBase(str);
    }

    _stem(word) {
        return stemSpanish(word);
    }

    async initLocalMemory() {
        try {
            if (typeof window !== 'undefined' && window.gloopAPI && window.gloopAPI.getLearnedMemory) {
                const stored = await window.gloopAPI.getLearnedMemory();
                if (stored && typeof stored === 'object') {
                    for (const [k, v] of Object.entries(stored)) {
                        if (v && v.v === 6) {
                            this.cache.set(k.toLowerCase(), v);
                        }
                    }
                }
            }
            if (typeof localStorage !== 'undefined') {
                const raw = localStorage.getItem(CACHE_STORAGE_KEY);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    for (const [k, v] of Object.entries(parsed)) {
                        if (v && v.v === 6) {
                            this.cache.set(k.toLowerCase(), v);
                        }
                    }
                }
            }
        } catch (e) {
            console.warn('Aviso al sincronizar memoria local previa:', e);
        }
    }

    getCached(query) {
        if (!query) return null;
        const key = this._norm(query);
        return this.cache.get(key) || null;
    }

    _titleMatchesFuzzy(normTitle, targetWord) {
        if (!normTitle || !targetWord) return false;
        const targetStem = this._stem(targetWord);
        const targetPh = spanishPhonetic(targetStem || targetWord);
        if (targetPh.length >= 3 && spanishPhonetic(normTitle).includes(targetPh)) return true;
        const titleTokens = normTitle.split(/[\s_()\-–,]+/).filter(Boolean);
        return titleTokens.some(t => fuzzyWordMatch(t, targetWord));
    }

    _pickBestCandidates(candidates, subjects, focusTerms, limit = 2, isRefined = false) {
        if (!Array.isArray(candidates) || candidates.length === 0) return [];
        const cleanSubjects = subjects.map(w => this._norm(w)).filter(w => w.length >= 2);
        const primary = cleanSubjects[0] || '';
        const cleanFocus = focusTerms.map(w => this._norm(w)).filter(w => w.length >= 3 && !cleanSubjects.includes(w));

        const scored = [];

        for (const item of candidates) {
            if (!item || !item.title) continue;
            const normTitle = this._norm(item.title);
            if (normTitle.includes('desambiguacion') || normTitle.startsWith('anexo:') || normTitle.startsWith('categoria:')) continue;

            const normSnippet = this._norm((item.snippet || '').replace(/<[^>]+>/g, ' '));
            const titleTokens = normTitle.split(/[\s_()\-–,]+/).filter(Boolean);
            let score = 0;

            if (LIST_TITLE_RE.test(normTitle)) score -= 40;

            const primaryInTitle = primary && this._titleMatchesFuzzy(normTitle, primary);
            const primaryInSnippet = primary && (
                normSnippet.includes(this._stem(primary)) ||
                (spanishPhonetic(this._stem(primary)).length >= 4 && spanishPhonetic(normSnippet).includes(spanishPhonetic(this._stem(primary))))
            );

            const focusInTitle = cleanFocus.some(a => this._titleMatchesFuzzy(normTitle, a) || ((a.startsWith('duerm') || a.startsWith('dorm')) && normTitle.includes('sueno')));
            const focusInSnippet = cleanFocus.some(a => normSnippet.includes(this._stem(a)));

            if (primary && !primaryInTitle && !primaryInSnippet) continue;

            if (primaryInTitle) score += 50;
            else if (primaryInSnippet && focusInTitle) score += 35;
            else if (primaryInSnippet) score += 15;

            for (const sub of cleanSubjects.slice(1)) {
                if (this._titleMatchesFuzzy(normTitle, sub)) score += 30;
                else if (normSnippet.includes(this._stem(sub))) score += 10;
            }

            if (primary && titleTokens.length === 1 && fuzzyWordMatch(titleTokens[0], primary)) {
                score += 40;
            }

            const fullSub = cleanSubjects.map(s => this._stem(s)).join(' ');
            if (fullSub && normTitle === fullSub) score += 50;

            if (focusInTitle) score += 20;
            if (focusInSnippet) score += 12;

            const threshold = isRefined ? 20 : 35;
            if (score >= threshold) {
                scored.push({ item, score });
            }
        }

        return scored
            .sort((a, b) => b.score - a.score)
            .slice(0, limit)
            .map(x => x.item);
    }

    async _fetchExtractByTitle(apiUrl, titleCandidate, signal) {
        const clean = (titleCandidate || '').trim();
        if (!clean) return null;
        const capTitle = clean.charAt(0).toUpperCase() + clean.slice(1);
        const encoded = encodeURIComponent(capTitle);
        // Sin exchars para evitar el truncado silencioso a ~1200 chars de MediaWiki
        const url = `${apiUrl}?action=query&format=json&prop=extracts|pageimages&explaintext=1&redirects=1&pithumbsize=500&titles=${encoded}&origin=*`;
        const response = await fetch(url, { signal });
        if (!response.ok) return null;
        const data = await response.json();
        const pages = data.query?.pages;
        const firstKey = pages ? Object.keys(pages)[0] : null;
        const page = (pages && firstKey && firstKey !== '-1') ? pages[firstKey] : null;
        if (!page || !page.extract || page.extract.trim().length < 25) return null;

        if (DISAMBIGUATION_RE.test(page.extract.slice(0, 350))) return null;

        return {
            title: page.title,
            extract: page.extract.slice(0, MAX_EVAL_CHARS),
            thumbnail: page.thumbnail || null
        };
    }

    async _searchAndCollect(apiUrl, searchTerm, subjects, focusTerms, signal, candidateMap, isRefined = false, allowSuggestion = true) {
        const encoded = encodeURIComponent(searchTerm);
        const searchUrl = `${apiUrl}?action=query&list=search&srsearch=${encoded}&srinfo=suggestion&format=json&origin=*&srlimit=6`;
        const searchRes = await fetch(searchUrl, { signal });
        if (!searchRes.ok) return;
        const searchData = await searchRes.json();
        const picked = this._pickBestCandidates(searchData.query?.search || [], subjects, focusTerms, 1, isRefined);

        for (const item of picked) {
            if (!item || !item.title) continue;
            const tKey = this._norm(item.title);
            if (candidateMap.has(tKey)) continue;
            const page = await this._fetchExtractByTitle(apiUrl, item.title, signal);
            if (page) {
                candidateMap.set(this._norm(page.title), page);
            }
        }

        // Aprovechar el corrector ortográfico nativo de Wikipedia ("Quizás quisiste decir...")
        const suggestion = searchData.query?.searchinfo?.suggestion;
        if (allowSuggestion && suggestion && this._norm(suggestion) !== this._norm(searchTerm) && picked.length === 0) {
            await this._searchAndCollect(apiUrl, suggestion, subjects, focusTerms, signal, candidateMap, true, false);
        }
    }

    async _fetchTopByGeneratorSearch(apiUrl, searchTerm, signal, candidateMap) {
        const encoded = encodeURIComponent(searchTerm);
        const url = `${apiUrl}?action=query&format=json&generator=search&gsrsearch=${encoded}&gsrlimit=2&prop=extracts|pageimages&explaintext=1&exlimit=2&redirects=1&pithumbsize=500&origin=*`;
        const res = await fetch(url, { signal });
        if (!res.ok) return;
        const data = await res.json();
        const pages = Object.values(data.query?.pages || {});
        for (const page of pages) {
            if (!page || !page.extract || page.extract.trim().length < 25) continue;
            if (DISAMBIGUATION_RE.test(page.extract.slice(0, 350))) continue;
            const tKey = this._norm(page.title);
            if (!candidateMap.has(tKey)) {
                candidateMap.set(tKey, {
                    title: page.title,
                    extract: page.extract.slice(0, MAX_EVAL_CHARS),
                    thumbnail: page.thumbnail || null
                });
            }
        }
    }

    _buildTitleCandidates(subjects) {
        const candidates = [];
        const add = (t) => {
            if (t && !candidates.includes(t)) candidates.push(t);
        };

        if (subjects.length >= 2) {
            const pairNorm = `${this._stem(subjects[0])} ${this._stem(subjects[1])}`;
            if (TITLE_ACCENT_MAP[pairNorm]) add(TITLE_ACCENT_MAP[pairNorm]);
            add(`${this._stem(subjects[0])} ${this._stem(subjects[1])}`);
            add(`${subjects[0]} ${subjects[1]}`);
        }

        if (subjects.length >= 1) {
            const s0 = this._norm(subjects[0]);
            const stem0 = this._stem(s0);
            if (TITLE_ACCENT_MAP[s0]) add(TITLE_ACCENT_MAP[s0]);
            if (TITLE_ACCENT_MAP[stem0]) add(TITLE_ACCENT_MAP[stem0]);
            add(stem0);
            if (stem0 !== s0) add(s0);
        }

        return candidates;
    }

    async _querySource(apiUrl, sourceName, opts) {
        const { subjects, keywords, focusTerms, intent, searchPhrase, fullQuery } = opts;
        if (!subjects || subjects.length === 0) return null;
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 7500);
        const queryOpts = { fullQuery, subjects, keywords, focusTerms, intent };

        try {
            const candidateMap = new Map();
            const titleCandidates = this._buildTitleCandidates(subjects);

            const tried = new Set();
            let directPage = null;
            for (const cand of titleCandidates) {
                const key = this._norm(cand);
                if (!key || tried.has(key)) continue;
                tried.add(key);
                const page = await this._fetchExtractByTitle(apiUrl, cand, controller.signal);
                if (page) {
                    candidateMap.set(this._norm(page.title), page);
                    directPage = page;
                    break;
                }
            }

            const isAnimalAttr = ANIMAL_ATTR_RE.test(opts.correctedQuery || fullQuery) || intent === 'diet' || intent === 'lifespan';
            const directIsNonBio = directPage && isAnimalAttr && !BIO_RE.test(directPage.extract.slice(0, 600));
            const directBestSent = (directPage && this.personality?.scoreBestSentence)
                ? this.personality.scoreBestSentence(fullQuery, directPage.extract, queryOpts)
                : 0;

            const needsSearch = !directPage || directIsNonBio || (intent !== 'definition' && directBestSent < 5);

            if (needsSearch) {
                // Priorizar búsqueda por sujeto limpio cuando no hubo artículo directo
                if (!directPage && subjects.length > 0) {
                    await this._searchAndCollect(apiUrl, subjects.join(' '), subjects, focusTerms, controller.signal, candidateMap);
                }

                // Evaluar si ya apareció un buen candidato biológico
                let bestSoFar = directIsNonBio ? 0 : directBestSent;
                for (const p of candidateMap.values()) {
                    if (isAnimalAttr && !BIO_RE.test(p.extract.slice(0, 600))) continue;
                    const bs = this.personality?.scoreBestSentence?.(fullQuery, p.extract, queryOpts) || 0;
                    if (bs > bestSoFar) bestSoFar = bs;
                }

                if ((bestSoFar < 5 || directIsNonBio) && searchPhrase && this._norm(searchPhrase) !== this._norm(subjects.join(' '))) {
                    await this._searchAndCollect(apiUrl, searchPhrase, subjects, focusTerms, controller.signal, candidateMap);
                }

                bestSoFar = 0;
                for (const p of candidateMap.values()) {
                    if (isAnimalAttr && !BIO_RE.test(p.extract.slice(0, 600))) continue;
                    const bs = this.personality?.scoreBestSentence?.(fullQuery, p.extract, queryOpts) || 0;
                    if (bs > bestSoFar) bestSoFar = bs;
                }

                // Refinamiento final en 1 sola petición generator=search con término de intención
                if ((directIsNonBio || bestSoFar < 5) && subjects.length >= 1) {
                    const stem0 = this._stem(subjects[0]);
                    const extra = INTENT_REFINEMENT_TERMS[intent] || focusTerms.join(' ');
                    const hintTerm = (isAnimalAttr && /rosa|pluma|ala|pico|vuel/.test(this._norm(fullQuery)))
                        ? 'ave'
                        : (isAnimalAttr ? 'animal' : '');
                    const refined = `${stem0} ${hintTerm} ${extra}`.replace(/\s+/g, ' ').trim();
                    await this._fetchTopByGeneratorSearch(apiUrl, refined, controller.signal, candidateMap);
                }
            }

            clearTimeout(timeoutId);
            if (candidateMap.size === 0) return null;

            let chosen = null;
            let bestScore = -999;
            const hasAnyBio = isAnimalAttr && Array.from(candidateMap.values()).some(p =>
                BIO_RE.test(p.extract.slice(0, 600)) && !NON_BIO_TITLE_RE.test(p.title || '') && !LIST_TITLE_RE.test(this._norm(p.title || ''))
            );

            for (const page of candidateMap.values()) {
                if (this.personality && !this.personality.isContentSafe(page.title)) continue;
                if (isAnimalAttr && NON_BIO_TITLE_RE.test(page.title || '')) continue;
                if (hasAnyBio && !BIO_RE.test(page.extract.slice(0, 600))) continue;
                const topicOk = !this.personality?._topicMatchesSubject
                    || this.personality._topicMatchesSubject(page.title, subjects, page.extract, queryOpts);
                const isFiction = NON_ENCYCLOPEDIC_INTRO_RE.test(page.extract.slice(0, 350));
                let sc = this.personality?.scoreRelevance
                    ? this.personality.scoreRelevance(fullQuery, page.title, page.extract, queryOpts)
                    : 1;
                if (!topicOk) sc -= 30;
                if (isFiction && !/\b(?:pelicula|libro|serie|comic|videojuego|cancion|anime|manga)\b/.test(opts.correctedQuery || fullQuery)) {
                    sc -= 25;
                }
                if (sc > bestScore) {
                    bestScore = sc;
                    chosen = page;
                }
            }

            if (!chosen) return null;
            if (this.personality?._topicMatchesSubject && !this.personality._topicMatchesSubject(chosen.title, subjects, chosen.extract, queryOpts)) {
                return null;
            }

            return {
                title: chosen.title,
                snippet: chosen.extract,
                imageUrl: chosen.thumbnail?.source || null,
                source: sourceName,
                learnedAt: new Date().toISOString()
            };
        } catch (e) {
            clearTimeout(timeoutId);
            return null;
        }
    }

    _prepareOpts(cleanQuery, opts = {}) {
        const fullQuery = opts.fullQuery || cleanQuery;
        const analysis = (!opts.intent || !opts.subjects || opts.subjects.length === 0)
            ? analyzeQuestion(fullQuery)
            : null;
        const subjects = (opts.subjects && opts.subjects.length > 0) ? opts.subjects : (analysis?.subjects || cleanQuery.split(/\s+/).filter(Boolean));
        const keywords = (opts.keywords && opts.keywords.length > 0) ? opts.keywords : (analysis?.keywords || subjects);
        const focusTerms = (opts.focusTerms && opts.focusTerms.length > 0) ? opts.focusTerms : (analysis?.focusTerms || []);
        const intent = opts.intent || analysis?.intent || 'definition';
        const correctedQuery = opts.correctedQuery || analysis?.correctedQuery || this._norm(fullQuery);
        return { fullQuery, correctedQuery, subjects, keywords, focusTerms, intent, searchPhrase: cleanQuery };
    }

    async fetchFromVikidia(cleanQuery, opts = {}) {
        return this._querySource(this.vikidiaApiUrl, 'vikidia_online', this._prepareOpts(cleanQuery, opts));
    }

    async fetchFromWikipedia(cleanQuery, opts = {}) {
        return this._querySource(this.wikipediaSearchApiUrl, 'wikipedia_online', this._prepareOpts(cleanQuery, opts));
    }

    async learnConcept(query, opts = {}) {
        if (!query || !query.trim()) return null;
        const cleanQuery = query.trim();
        const prep = this._prepareOpts(cleanQuery, opts);
        const key = this._norm(prep.correctedQuery || cleanQuery);

        if (this.cache.has(key)) {
            return this.cache.get(key);
        }

        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            return null;
        }

        const queryOpts = {
            fullQuery: prep.fullQuery,
            correctedQuery: prep.correctedQuery,
            subjects: prep.subjects,
            keywords: prep.keywords,
            focusTerms: prep.focusTerms,
            intent: prep.intent
        };

        try {
            const [vikidiaRes, wikiRes] = await Promise.all([
                this.fetchFromVikidia(cleanQuery, queryOpts),
                this.fetchFromWikipedia(cleanQuery, queryOpts)
            ]);

            const vSafe = vikidiaRes && vikidiaRes.snippet && (!this.personality || this.personality.isContentSafe(vikidiaRes.title));
            const wSafe = wikiRes && wikiRes.snippet && (!this.personality || this.personality.isContentSafe(wikiRes.title));

            if (!vSafe && !wSafe) return null;

            let chosen = vSafe ? vikidiaRes : wikiRes;
            if (vSafe && wSafe && this.personality) {
                const vBest = this.personality.scoreBestSentence(prep.fullQuery, vikidiaRes.snippet, queryOpts);
                const wBest = this.personality.scoreBestSentence(prep.fullQuery, wikiRes.snippet, queryOpts);
                const vScore = this.personality.scoreRelevance(prep.fullQuery, vikidiaRes.title, vikidiaRes.snippet, queryOpts);
                const wScore = this.personality.scoreRelevance(prep.fullQuery, wikiRes.title, wikiRes.snippet, queryOpts);
                const vFiction = NON_ENCYCLOPEDIC_INTRO_RE.test(vikidiaRes.snippet.slice(0, 350));
                const wFiction = NON_ENCYCLOPEDIC_INTRO_RE.test(wikiRes.snippet.slice(0, 350));

                if (vFiction && !wFiction) {
                    chosen = wikiRes;
                } else if (wFiction && !vFiction) {
                    chosen = vikidiaRes;
                } else if (wBest >= 6 && vBest < 5) {
                    chosen = wikiRes;
                } else if (vBest >= 6 && wBest < 5) {
                    chosen = vikidiaRes;
                } else if (wBest >= vBest + 3) {
                    chosen = wikiRes;
                } else if (vScore >= wScore - 1 && vScore >= 8) {
                    chosen = vikidiaRes;
                } else if (wScore > vScore) {
                    chosen = wikiRes;
                }
            }

            if (!chosen.imageUrl) {
                const other = chosen === vikidiaRes ? wikiRes : vikidiaRes;
                if (other && other.imageUrl) {
                    chosen.imageUrl = other.imageUrl;
                }
            }

            const compactSnippet = (this.personality && typeof this.personality.compactSectionsForCache === 'function')
                ? this.personality.compactSectionsForCache(chosen.snippet, prep.fullQuery, queryOpts, MAX_CACHE_CHARS)
                : chosen.snippet.slice(0, MAX_CACHE_CHARS);

            const memoryItem = {
                v: 6,
                key: key,
                title: chosen.title,
                snippet: chosen.snippet,
                imageUrl: chosen.imageUrl || null,
                source: chosen.source,
                learnedAt: new Date().toISOString()
            };

            const persistedItem = {
                ...memoryItem,
                snippet: compactSnippet
            };

            this.cache.set(key, memoryItem);

            if (typeof window !== 'undefined' && window.gloopAPI && window.gloopAPI.saveLearnedConcept) {
                window.gloopAPI.saveLearnedConcept(persistedItem);
            }

            if (typeof localStorage !== 'undefined') {
                try {
                    const raw = localStorage.getItem(CACHE_STORAGE_KEY) || '{}';
                    const data = JSON.parse(raw);
                    data[key] = persistedItem;
                    localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(data));
                } catch (e) { }
            }

            return memoryItem;
        } catch (error) {
            return null;
        }
    }
}
