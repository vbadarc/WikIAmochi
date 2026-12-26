/**
 * onlineLearner.js - Módulo de aprendizaje por internet seguro para niños
 * Consulta fuentes verificadas (API infantil y respaldo escolar de Wikipedia),
 * prioriza el sujeto principal, evalúa relevancia real del texto y filtra por seguridad infantil.
 */

const CACHE_STORAGE_KEY = 'gloop_learned_knowledge_v4';
const MAX_EXTRACT_CHARS = 25000;
const DISAMBIGUATION_RE = /(?:puede referirse a|hace referencia a varios art[ií]culos|designa a:|t[eé]rmino puede hacer referencia)/i;
const ANIMAL_ATTR_RE = /\b(?:rosa|rosas|rosado|color|comen|come|duermen|duerme|viven|vive|pluma|plumas|alas|patas|pico|cola|pelaje|piel)\b/i;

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
        if (!str) return '';
        return str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
    }

    _stem(word) {
        const w = this._norm(word).replace(/[^a-z0-9]/g, '');
        if (!w) return '';
        if (w.endsWith('ces') && w.length > 4) return w.slice(0, -3) + 'z';
        if (w.endsWith('es') && w.length > 4) return w.slice(0, -2);
        if (w.endsWith('s') && w.length > 3) return w.slice(0, -1);
        return w;
    }

    async initLocalMemory() {
        try {
            if (typeof window !== 'undefined' && window.gloopAPI && window.gloopAPI.getLearnedMemory) {
                const stored = await window.gloopAPI.getLearnedMemory();
                if (stored && typeof stored === 'object') {
                    for (const [k, v] of Object.entries(stored)) {
                        if (v && v.v === 4) {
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
                        if (v && v.v === 4) {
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

    /**
     * Selecciona los mejores candidatos de búsqueda (sujeto en título o snippet + acción/semántica en título o snippet)
     */
    _pickBestCandidates(candidates, subjects, keywords, limit = 2, isRefined = false) {
        if (!Array.isArray(candidates) || candidates.length === 0) return [];
        const subjectStems = subjects.map(w => this._stem(w)).filter(w => w.length >= 3);
        const primaryStem = subjectStems[0] || '';
        const keywordStems = keywords.map(w => this._stem(w)).filter(w => w.length >= 3);
        const actionStems = keywordStems.filter(k => !subjectStems.includes(k));

        const scored = [];

        for (const item of candidates) {
            if (!item || !item.title) continue;
            const normTitle = this._norm(item.title);
            if (normTitle.includes('desambiguacion') || normTitle.startsWith('anexo:') || normTitle.startsWith('categoria:')) continue;

            const normSnippet = this._norm((item.snippet || '').replace(/<[^>]+>/g, ' '));
            const titleTokens = normTitle.split(/[\s_()\-–,]+/).filter(Boolean).map(t => this._stem(t));
            let score = 0;

            const primaryInTitle = primaryStem && (
                normTitle.includes(primaryStem) ||
                titleTokens.some(t => t === primaryStem || (primaryStem.length >= 4 && (t.startsWith(primaryStem) || primaryStem.startsWith(t))))
            );
            const primaryInSnippet = primaryStem && normSnippet.includes(primaryStem);

            const actionInTitle = actionStems.some(a => normTitle.includes(a) || ((a.startsWith('duerm') || a.startsWith('dorm')) && normTitle.includes('sueno')));
            const actionInSnippet = actionStems.some(a => normSnippet.includes(a));

            // Exigir que el sujeto principal aparezca en título o snippet
            if (primaryStem && !primaryInTitle && !primaryInSnippet) continue;

            if (primaryInTitle) score += 50;
            else if (primaryInSnippet && actionInTitle) score += 35;
            else if (primaryInSnippet) score += 15;

            for (const sub of subjectStems.slice(1)) {
                if (normTitle.includes(sub)) score += 30;
                else if (normSnippet.includes(sub)) score += 10;
            }

            const fullSub = subjectStems.join(' ');
            if (fullSub && this._norm(item.title) === fullSub) score += 60;

            if (actionInTitle) score += 25;
            if (actionInSnippet) score += 12;

            const threshold = isRefined ? 25 : 40;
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
        const clean = titleCandidate.trim();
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

        // Descartar páginas de desambiguación detectadas en texto
        if (DISAMBIGUATION_RE.test(page.extract.slice(0, 300))) return null;

        return {
            title: page.title,
            extract: page.extract.slice(0, MAX_EXTRACT_CHARS),
            thumbnail: page.thumbnail || null
        };
    }

    async _searchAndCollect(apiUrl, searchTerm, subjects, keywords, signal, candidateMap, isRefined = false) {
        const encoded = encodeURIComponent(searchTerm);
        const searchUrl = `${apiUrl}?action=query&list=search&srsearch=${encoded}&format=json&origin=*&srlimit=6`;
        const searchRes = await fetch(searchUrl, { signal });
        if (!searchRes.ok) return;
        const searchData = await searchRes.json();
        const picked = this._pickBestCandidates(searchData.query?.search || [], subjects, keywords, 1, isRefined);
        for (const item of picked) {
            if (!item || !item.title) continue;
            const tKey = this._norm(item.title);
            if (candidateMap.has(tKey)) continue;
            const page = await this._fetchExtractByTitle(apiUrl, item.title, signal);
            if (page) {
                candidateMap.set(this._norm(page.title), page);
            }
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
            if (DISAMBIGUATION_RE.test(page.extract.slice(0, 300))) continue;
            const tKey = this._norm(page.title);
            if (!candidateMap.has(tKey)) {
                candidateMap.set(tKey, {
                    title: page.title,
                    extract: page.extract.slice(0, MAX_EXTRACT_CHARS),
                    thumbnail: page.thumbnail || null
                });
            }
        }
    }

    async _querySource(apiUrl, sourceName, subjects, keywords, searchPhrase, fullQuery) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 6500);
        const queryOpts = { fullQuery, subjects, keywords };
        try {
            const candidateMap = new Map();
            const titleCandidates = [];

            // Priorizar singular (_stem) ANTES que plural para evitar colisiones como "Flamencos" (gentilicio)
            if (subjects.length >= 2) {
                titleCandidates.push(`${this._stem(subjects[0])} ${this._stem(subjects[1])}`);
                titleCandidates.push(`${subjects[0]} ${subjects[1]}`);
            }
            if (subjects.length >= 1) {
                const stem0 = this._stem(subjects[0]);
                titleCandidates.push(stem0);
                if (stem0 !== this._norm(subjects[0])) titleCandidates.push(subjects[0]);
            }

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

            // Determinar si la pregunta tiene modificadores/acción o si el artículo directo NO parece biológico ante una pregunta de animal
            const BIO_RE = /\b(?:animal|ave|p[aá]jaro|mam[ií]fero|especie|taxonom[ií]a|pez|peces|reptil|insecto|cet[aá]ceo|crust[aá]ceo|anfibio|vertebrado|plumaje|depredador)\b/i;
            const isAnimalAttr = ANIMAL_ATTR_RE.test(fullQuery);
            const directIsNonBio = directPage && isAnimalAttr && !BIO_RE.test(directPage.extract.slice(0, 400));

            const hasModifiers = keywords.length > subjects.length || subjects.some(s => this._norm(s) !== this._norm(directPage?.title || ''));
            const directBestSent = (directPage && this.personality && typeof this.personality.scoreBestSentence === 'function')
                ? this.personality.scoreBestSentence(fullQuery, directPage.extract, queryOpts)
                : 0;

            if (!directPage || directIsNonBio || (hasModifiers && directBestSent < 5)) {
                if (searchPhrase) {
                    await this._searchAndCollect(apiUrl, searchPhrase, subjects, keywords, controller.signal, candidateMap);
                }

                // Evaluar si ya hay algún candidato biológico con buena respuesta a la acción
                let bestSoFar = 0;
                for (const p of candidateMap.values()) {
                    if (isAnimalAttr && !BIO_RE.test(p.extract.slice(0, 400))) continue;
                    const bs = this.personality?.scoreBestSentence?.(fullQuery, p.extract, queryOpts) || 0;
                    if (bs > bestSoFar) bestSoFar = bs;
                }

                // Si sigue flojo o el directo no era biológico (ej. "Flamenco" musical), refinar con 1 sola petición generator=search
                if ((directIsNonBio || bestSoFar < 5) && subjects.length >= 1 && isAnimalAttr) {
                    const stem0 = this._stem(subjects[0]);
                    const actionWords = keywords
                        .filter(k => this._stem(k) !== stem0)
                        .map(k => this._stem(k))
                        .join(' ');
                    const hintTerm = /rosa|pluma|ala|pico|vuel/.test(this._norm(fullQuery)) ? 'ave' : 'animal';
                    const refined = `${stem0} ${hintTerm} ${actionWords}`.trim();
                    await this._fetchTopByGeneratorSearch(apiUrl, refined, controller.signal, candidateMap);
                }
            }

            clearTimeout(timeoutId);
            if (candidateMap.size === 0) return null;

            // Seleccionar el mejor candidato real usando scoreRelevance (y seguro por título)
            let chosen = null;
            let bestScore = -1;
            const NON_BIO_TITLE_RE = /revoluci[oó]n|protesta|elecciones|pel[ií]cula|canci[oó]n|[aá]lbum|discograf[ií]a/i;
            const hasAnyBio = isAnimalAttr && Array.from(candidateMap.values()).some(p =>
                BIO_RE.test(p.extract.slice(0, 400)) && !NON_BIO_TITLE_RE.test(p.title || '')
            );
            for (const page of candidateMap.values()) {
                if (this.personality && !this.personality.isContentSafe(page.title)) continue;
                if (isAnimalAttr && NON_BIO_TITLE_RE.test(page.title || '')) continue;
                // Si hay candidatos biológicos ante una pregunta de atributo animal, descartar los no biológicos (ej. "Flamenco" baile)
                if (hasAnyBio && !BIO_RE.test(page.extract.slice(0, 400))) continue;
                const sc = (this.personality && typeof this.personality.scoreRelevance === 'function')
                    ? this.personality.scoreRelevance(fullQuery, page.title, page.extract, queryOpts)
                    : 1;
                if (sc > bestScore) {
                    bestScore = sc;
                    chosen = page;
                }
            }

            if (!chosen) return null;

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

    async fetchFromVikidia(cleanQuery, opts = {}) {
        const subjects = (opts.subjects && opts.subjects.length > 0) ? opts.subjects : cleanQuery.split(/\s+/).filter(Boolean);
        const keywords = (opts.keywords && opts.keywords.length > 0) ? opts.keywords : cleanQuery.split(/\s+/).filter(Boolean);
        return this._querySource(this.vikidiaApiUrl, 'vikidia_online', subjects, keywords, cleanQuery, opts.fullQuery || cleanQuery);
    }

    async fetchFromWikipedia(cleanQuery, opts = {}) {
        const subjects = (opts.subjects && opts.subjects.length > 0) ? opts.subjects : cleanQuery.split(/\s+/).filter(Boolean);
        const keywords = (opts.keywords && opts.keywords.length > 0) ? opts.keywords : cleanQuery.split(/\s+/).filter(Boolean);
        return this._querySource(this.wikipediaSearchApiUrl, 'wikipedia_online', subjects, keywords, cleanQuery, opts.fullQuery || cleanQuery);
    }

    async learnConcept(query, opts = {}) {
        if (!query || !query.trim()) return null;
        const cleanQuery = query.trim();
        const key = this._norm(cleanQuery);

        if (this.cache.has(key)) {
            return this.cache.get(key);
        }

        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            return null;
        }

        const fullQuery = opts.fullQuery || cleanQuery;
        const subjects = (opts.subjects && opts.subjects.length > 0)
            ? opts.subjects
            : cleanQuery.split(/\s+/).filter(w => w.length > 1);
        const keywords = (opts.keywords && opts.keywords.length > 0)
            ? opts.keywords
            : cleanQuery.split(/\s+/).filter(w => w.length > 1);
        const queryOpts = { fullQuery, subjects, keywords };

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
                const vBest = this.personality.scoreBestSentence(fullQuery, vikidiaRes.snippet, queryOpts);
                const wBest = this.personality.scoreBestSentence(fullQuery, wikiRes.snippet, queryOpts);
                const vScore = this.personality.scoreRelevance(fullQuery, vikidiaRes.title, vikidiaRes.snippet, queryOpts);
                const wScore = this.personality.scoreRelevance(fullQuery, wikiRes.title, wikiRes.snippet, queryOpts);

                if (vBest < 5 && wBest >= 5) {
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

            const memoryItem = {
                v: 4,
                key: key,
                title: chosen.title,
                snippet: chosen.snippet,
                imageUrl: chosen.imageUrl || null,
                source: chosen.source,
                learnedAt: new Date().toISOString()
            };

            this.cache.set(key, memoryItem);

            if (typeof window !== 'undefined' && window.gloopAPI && window.gloopAPI.saveLearnedConcept) {
                window.gloopAPI.saveLearnedConcept(memoryItem);
            }

            if (typeof localStorage !== 'undefined') {
                try {
                    const raw = localStorage.getItem(CACHE_STORAGE_KEY) || '{}';
                    const data = JSON.parse(raw);
                    data[key] = memoryItem;
                    localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(data));
                } catch (e) {}
            }

            return memoryItem;
        } catch (error) {
            return null;
        }
    }
}
