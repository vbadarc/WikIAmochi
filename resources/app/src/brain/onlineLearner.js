/**
 * onlineLearner.js - Módulo de aprendizaje por internet seguro para niños
 * Consulta fuentes verificadas (API infantil de Vikidia y respaldo escolar de Wikipedia),
 * valida relevancia de título, pasa el contenido por el cortafuegos infantil y lo memoriza localmente.
 */

const CACHE_STORAGE_KEY = 'gloop_learned_knowledge_v3';

export class OnlineLearner {
    constructor(personalityInstance = null) {
        this.cache = new Map();
        this.personality = personalityInstance;
        this.vikidiaApiUrl = 'https://es.vikidia.org/w/api.php';
        this.wikipediaApiUrl = 'https://es.wikipedia.org/api/rest_v1/page/summary/';
        this.initLocalMemory();
    }

    setPersonality(personality) {
        this.personality = personality;
    }

    _norm(str) {
        if (!str) return '';
        return str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
    }

    /**
     * Carga la memoria persistente guardada en sesiones previas
     */
    async initLocalMemory() {
        try {
            if (typeof window !== 'undefined' && window.gloopAPI && window.gloopAPI.getLearnedMemory) {
                const stored = await window.gloopAPI.getLearnedMemory();
                if (stored && typeof stored === 'object') {
                    for (const [k, v] of Object.entries(stored)) {
                        if (v && v.v === 3) {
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
                        this.cache.set(k.toLowerCase(), v);
                    }
                }
            }
        } catch (e) {
            console.warn('Aviso al sincronizar memoria local previa:', e);
        }
    }

    /**
     * Revisa si el concepto ya fue memorizado previamente en el disco local
     */
    getCached(query) {
        if (!query) return null;
        const key = this._norm(query);
        return this.cache.get(key) || null;
    }

    /**
     * Evalúa si el título de un resultado de búsqueda es realmente relevante para los términos buscados
     */
    _pickBestCandidate(candidates, queryWords) {
        if (!Array.isArray(candidates) || candidates.length === 0) return null;
        const cleanWords = queryWords.map(w => this._norm(w)).filter(w => w.length >= 3);
        const fullNorm = cleanWords.join(' ');

        let best = null;
        let bestScore = 0;

        for (const item of candidates) {
            if (!item || !item.title) continue;
            const normTitle = this._norm(item.title);
            if (normTitle.includes('desambiguacion') || normTitle.startsWith('anexo:')) continue;

            const titleTokens = normTitle.split(/[\s_()\-–,]+/).filter(Boolean);
            let score = 0;

            if (normTitle === fullNorm) {
                score += 100;
            }
            for (const w of cleanWords) {
                if (titleTokens.includes(w)) {
                    score += 40;
                } else if (titleTokens.some(t => t.startsWith(w) || w.startsWith(t) || (w.length >= 4 && t.includes(w)))) {
                    score += 20;
                }
            }

            if (score > bestScore) {
                bestScore = score;
                best = item;
            }
        }

        // Exigir que al menos alguna palabra clave aparezca realmente en el título (score >= 20)
        return bestScore >= 20 ? best : null;
    }

    /**
     * Busca y aprende un nuevo concepto en internet aplicando relevancia estricta y cortafuegos infantil
     */
    async learnConcept(query) {
        if (!query || !query.trim()) return null;
        const cleanQuery = query.trim();
        const key = this._norm(cleanQuery);

        if (this.cache.has(key)) {
            return this.cache.get(key);
        }

        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            return null;
        }

        try {
            let result = await this.fetchFromVikidia(cleanQuery);

            // Si Vikidia no encontró artículo con título relevante, consultar Wikipedia escolar filtrada
            if (!result || !result.snippet) {
                result = await this.fetchFromWikipedia(cleanQuery);
            } else if (!result.imageUrl) {
                // Enriquecer con imagen de Wikipedia si el artículo de Vikidia no traía foto
                try {
                    const wikiExtra = await this.fetchFromWikipedia(result.title || cleanQuery);
                    if (wikiExtra && wikiExtra.imageUrl) {
                        result.imageUrl = wikiExtra.imageUrl;
                    }
                } catch (e) {}
            }

            if (!result || !result.snippet) return null;

            // Cortafuegos infantil estricto: comprobar título y contenido
            if (this.personality && (!this.personality.isContentSafe(result.title) || !this.personality.isSnippetSafe(result.snippet))) {
                console.warn('Contenido descartado por el cortafuegos infantil:', result.title);
                return null;
            }

            const memoryItem = {
                v: 3,
                key: key,
                title: result.title,
                snippet: result.snippet,
                imageUrl: result.imageUrl || null,
                source: result.source,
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

    /**
     * Consulta a la API infantil oficial de Vikidia en español
     */
    async fetchFromVikidia(cleanQuery) {
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 5000);
            const words = cleanQuery.split(/\s+/).filter(Boolean);

            const fetchPageByTitle = async (titleCandidate) => {
                const capTitle = titleCandidate.charAt(0).toUpperCase() + titleCandidate.slice(1);
                const encoded = encodeURIComponent(capTitle);
                const url = `${this.vikidiaApiUrl}?action=query&format=json&prop=extracts|pageimages&exchars=1600&explaintext=1&redirects=1&pithumbsize=500&titles=${encoded}&origin=*`;
                const response = await fetch(url, { signal: controller.signal });
                if (!response.ok) return null;
                const data = await response.json();
                const pages = data.query?.pages;
                const firstKey = pages ? Object.keys(pages)[0] : null;
                const page = (pages && firstKey && firstKey !== '-1') ? pages[firstKey] : null;
                if (page && page.extract && page.extract.trim().length >= 25) {
                    return page;
                }
                return null;
            };

            // 1. Intentar título directo exacto
            let page = await fetchPageByTitle(cleanQuery);

            // 2. Si hay varias palabras, probar con el sustantivo individual si el título completo no existe
            if (!page && words.length > 1) {
                for (let i = words.length - 1; i >= 0; i--) {
                    if (words[i].length >= 3) {
                        page = await fetchPageByTitle(words[i]);
                        if (page) break;
                    }
                }
            }

            // 3. Búsqueda por texto filtrando estrictamente que el título coincida con las palabras clave
            if (!page) {
                const encoded = encodeURIComponent(cleanQuery);
                const searchUrl = `${this.vikidiaApiUrl}?action=query&list=search&srsearch=${encoded}&format=json&origin=*&srlimit=8`;
                const searchRes = await fetch(searchUrl, { signal: controller.signal });
                if (searchRes.ok) {
                    const searchData = await searchRes.json();
                    const best = this._pickBestCandidate(searchData.query?.search || [], words);
                    if (best && best.title) {
                        page = await fetchPageByTitle(best.title);
                    }
                }
            }

            clearTimeout(timeoutId);
            if (!page) return null;

            return {
                title: page.title,
                snippet: page.extract,
                imageUrl: page.thumbnail?.source || null,
                source: 'vikidia_online',
                learnedAt: new Date().toISOString()
            };
        } catch (e) {
            return null;
        }
    }

    /**
     * Consulta segura de respaldo a los resúmenes escolares de Wikipedia en español
     */
    async fetchFromWikipedia(cleanQuery) {
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 5000);
            const words = cleanQuery.split(/\s+/).filter(Boolean);

            const fetchSummary = async (titleCandidate) => {
                const capTitle = titleCandidate.charAt(0).toUpperCase() + titleCandidate.slice(1);
                const encoded = encodeURIComponent(capTitle);
                const url = `${this.wikipediaApiUrl}${encoded}?redirect=true`;
                const response = await fetch(url, {
                    signal: controller.signal,
                    headers: { 'Accept': 'application/json' }
                });
                if (!response.ok) return null;
                const data = await response.json();
                if (!data.extract || data.extract.length < 25 || data.type === 'disambiguation') return null;
                return data;
            };

            let data = await fetchSummary(cleanQuery);

            if (!data && words.length > 1) {
                for (let i = words.length - 1; i >= 0; i--) {
                    if (words[i].length >= 3) {
                        data = await fetchSummary(words[i]);
                        if (data) break;
                    }
                }
            }

            if (!data) {
                const encoded = encodeURIComponent(cleanQuery);
                const searchUrl = `https://es.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encoded}&format=json&origin=*&srlimit=8`;
                const searchRes = await fetch(searchUrl, { signal: controller.signal });
                if (searchRes.ok) {
                    const searchData = await searchRes.json();
                    const best = this._pickBestCandidate(searchData.query?.search || [], words);
                    if (best && best.title) {
                        data = await fetchSummary(best.title);
                    }
                }
            }

            clearTimeout(timeoutId);
            if (!data) return null;

            return {
                title: data.title,
                snippet: data.extract,
                imageUrl: data.thumbnail?.source || null,
                source: 'wikipedia_online',
                learnedAt: new Date().toISOString()
            };
        } catch (e) {
            return null;
        }
    }
}
