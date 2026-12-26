/**
 * aiPersonality.js - Motor de síntesis pedagógica y personalidad de "Gloop"
 * Adapta el conocimiento enciclopédico al vocabulario y calidez de un amigo para niños.
 */

import { findCuratedAnswer } from './kidKnowledgeBase.js';

const SEMANTIC_RULES = [
    { triggers: ['respir', 'branquia', 'pulmon'], hints: ['branquia', 'pulmon', 'oxigen', 'aire', 'agua', 'respir'] },
    { triggers: ['flot'], hints: ['densidad', 'empuje', 'arquimedes', 'peso', 'casco', 'aire', 'flot'] },
    { triggers: ['volar', 'vuel'], hints: ['ala', 'pluma', 'aire', 'hueso', 'vuel', 'volar'] },
    { triggers: ['color', 'rosa', 'rosas', 'rosad', 'azul', 'verde', 'rojo', 'amarill', 'blanco', 'negro', 'gris'], hints: ['color', 'pigment', 'caroten', 'caroteno', 'piel', 'pelaje', 'pluma', 'plumaje', 'gris', 'rosa', 'rosado', 'rojizo', 'blanco', 'azul', 'verde', 'amarill', 'negro', 'rojo', 'amarronad', 'marron', 'crustace', 'alga', 'plancton'] },
    { triggers: ['grande', 'mayor', 'alto', 'altura', 'gigant'], hints: ['grande', 'mayor', 'mas alto', 'metro', 'kilometro', 'gigante', 'mauna', 'everest', 'tamano', 'peso', 'tonelada', 'altura', 'mide'] },
    { triggers: ['cuanto', 'cuantos', 'cuanta', 'cuantas', 'edad', 'anos'], hints: ['aproximadamente', 'alrededor', 'existen', 'cientos', 'miles', 'millones', 'anos', 'viven', 'unos', 'unas'] },
    { triggers: ['huele', 'olor', 'aroma'], hints: ['olor', 'huele', 'aroma', 'inodor', 'olfato', 'vapor', 'petricor'] },
    { triggers: ['come', 'comen', 'aliment', 'dieta'], hints: ['alimento', 'alimenta', 'dieta', 'bambu', 'comen', 'come', 'nutre', 'hoja', 'fruta', 'insecto', 'pez', 'peces', 'crustace', 'tallo', 'brotes', 'planta', 'krill', 'plancton', 'herbivoro', 'omnivoro'] },
    { triggers: ['duerm', 'dormi', 'sueno'], hints: ['duerm', 'dormi', 'sueno', 'descans', 'hemisferio', 'unihemisfer'] },
    { triggers: ['vive', 'viven', 'donde', 'habita'], hints: ['habita', 'vive', 'africa', 'asia', 'china', 'america', 'europa', 'oceano', 'selva', 'mar', 'bosque', 'bambu'] },
    { triggers: ['ronrone'], hints: ['ronrone', 'vibracion', 'laringe', 'garganta', 'feliz', 'relaja'] },
    { triggers: ['miel'], hints: ['miel', 'nectar', 'flor', 'colmena', 'abeja'] },
    { triggers: ['llueve', 'lluvia'], hints: ['lluvia', 'gota', 'nube', 'condens', 'vapor', 'precipit'] }
];

const QUERY_STOP = new Set([
    'el', 'la', 'los', 'las', 'lo', 'un', 'una', 'unos', 'unas', 'de', 'del', 'al', 'en',
    'por', 'para', 'con', 'sin', 'que', 'qué', 'como', 'cómo', 'cual', 'cuál', 'cuales', 'cuáles',
    'quien', 'quién', 'donde', 'dónde', 'cuando', 'cuándo', 'cuanto', 'cuánto', 'cuantos', 'cuántos',
    'es', 'era', 'son', 'eran', 'fue', 'fueron', 'ser', 'estar', 'esta', 'está', 'estan', 'están',
    'no', 'si', 'sí', 'muy', 'mas', 'más', 'y', 'o', 'a', 'se', 'su', 'sus', 'pero', 'puede', 'pueden',
    'tiene', 'tienen', 'hay', 'hace', 'hacen', 'fuera', 'dentro', 'sobre', 'gloop', 'dime', 'hola'
]);

export class GloopPersonality {
    constructor() {
        this.name = "Gloop";
        this.blockedTopics = [
            'violencia', 'armas', 'pistola', 'rifle', 'bomba', 'asesino', 'asesinato',
            'drogas', 'cocaina', 'heroina', 'marihuana', 'muerte violenta', 'terrorismo',
            'contenido adulto', 'sexo', 'sexual', 'pornografia', 'erotico', 'desnudo',
            'apuestas', 'casino', 'odio', 'matar', 'suicidio', 'sangre',
            'tortura', 'secuestro', 'veneno mortal', 'narco', 'pelear', 'golpear', 'guerra'
        ];
        this.distressTopics = [
            'hacerme daño', 'hacerse daño', 'quiero morir', 'quiero morirme', 'no quiero vivir',
            'me quiero matar', 'estoy muy triste', 'nadie me quiere', 'me siento solo',
            'me pegan', 'me hacen daño', 'tengo mucho miedo'
        ];
    }

    _normalize(str) {
        if (!str) return '';
        return str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }

    _stem(word) {
        const w = this._normalize(word).replace(/[^a-z0-9]/g, '');
        if (!w) return '';
        if (w.endsWith('ces') && w.length > 4) return w.slice(0, -3) + 'z';
        if (w.endsWith('es') && w.length > 4) return w.slice(0, -2);
        if (w.endsWith('s') && w.length > 3) return w.slice(0, -1);
        return w;
    }

    _extractQueryInfo(query, opts = {}) {
        const qNorm = this._normalize(query);
        const rawWords = qNorm.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
        const keywords = (opts.keywords && opts.keywords.length > 0)
            ? opts.keywords.map(w => this._normalize(w)).filter(w => w.length > 1)
            : rawWords.filter(w => !QUERY_STOP.has(w) && w.length > 1);
        const subjects = (opts.subjects && opts.subjects.length > 0)
            ? opts.subjects.map(w => this._normalize(w)).filter(w => w.length > 1)
            : keywords;

        const semanticHints = new Set();
        const combinedForTriggers = rawWords.join(' ');
        for (const rule of SEMANTIC_RULES) {
            if (rule.triggers.some(t => combinedForTriggers.includes(t))) {
                for (const h of rule.hints) semanticHints.add(h);
            }
        }

        const isSpecific = /^(?:por\s+que|como|cual|cuanto|cuantos|cuanta|cuantas|donde|cuando|de\s+que\s+color|que\s+com)/.test(qNorm)
            || /\b(?:por que|como|color|comen|duermen|respiran|flotan|vuelan|huele|grande|rapido|rosas?|azul)\b/.test(qNorm);

        return { qNorm, keywords, subjects, semanticHints: Array.from(semanticHints), isSpecific };
    }

    _containsWordPrefix(normText, token) {
        if (!normText || !token) return false;
        const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`(?:^|[^a-z0-9])${escaped}`).test(normText);
    }

    isContentSafe(query) {
        if (!query) return true;
        const norm = this._normalize(query);
        for (const blocked of this.blockedTopics) {
            if (norm.includes(this._normalize(blocked))) return false;
        }
        for (const distress of this.distressTopics) {
            if (norm.includes(this._normalize(distress))) return false;
        }
        return true;
    }

    isDistressQuery(query) {
        if (!query) return false;
        const norm = this._normalize(query);
        for (const distress of this.distressTopics) {
            if (norm.includes(this._normalize(distress))) return true;
        }
        return false;
    }

    isSnippetSafe(text) {
        if (!text) return false;
        const norm = this._normalize(text);
        for (const blocked of this.blockedTopics) {
            if (norm.includes(this._normalize(blocked))) return false;
        }
        return true;
    }

    cleanText(rawText) {
        if (!rawText) return "";
        return rawText
            .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
            .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
            .replace(/<[^>]+>/g, '')
            .replace(/={2,}\s*[^=\n]+\s*={2,}/g, '. ')
            .replace(/&nbsp;/gi, ' ')
            .replace(/&[a-z0-9#]+;/gi, ' ')
            .replace(/\[\d+\]/g, '')
            .replace(/\(\d{1,3}(?:\.\d{3})*\s*km\/s\)/gi, '')
            .replace(/Referencias\.?\s*[\s\S]*/i, '')
            .replace(/Enlaces externos\.?\s*[\s\S]*/i, '')
            .replace(/V[eé]ase tambi[eé]n\.?\s*[\s\S]*/i, '')
            .replace(/Bibliograf[ií]a\.?\s*[\s\S]*/i, '')
            .replace(/\s+/g, ' ')
            .replace(/\.\s*\./g, '.')
            .trim();
    }

    scoreSentenceForQuery(sentence, queryKeywords, semanticHints, subjectKeywords = []) {
        const sNorm = this._normalize(sentence);
        let score = 0;

        const subjectStems = new Set(subjectKeywords.map(w => this._stem(w)).filter(Boolean));
        const actionKeywords = queryKeywords.filter(w => !subjectStems.has(this._stem(w)));

        let actionHits = 0;
        let subjectHits = 0;
        let hintHits = 0;

        for (const kw of actionKeywords) {
            const st = this._stem(kw);
            if (st.length >= 3 && this._containsWordPrefix(sNorm, st)) {
                score += 3;
                actionHits++;
            }
        }

        for (const sub of subjectKeywords) {
            const st = this._stem(sub);
            if (st.length >= 3 && this._containsWordPrefix(sNorm, st)) {
                score += 1;
                subjectHits++;
            }
        }

        for (const hint of semanticHints) {
            if (this._containsWordPrefix(sNorm, hint)) {
                score += 2;
                hintHits++;
            }
        }

        // Bonificar si combina sujeto + acción/pista semántica en la misma oración
        if (subjectHits > 0 && (actionHits > 0 || hintHits > 0)) {
            score += 2;
        }

        // Penalizar taxonomía engañosa cuando la pregunta busca una acción/atributo
        if (actionKeywords.length > 0 && (sNorm.includes('orden de los carnivoros') || sNorm.includes('especie de mamifero del orden'))) {
            score -= 3;
        }

        if (sentence.length < 30 || sentence.length > 380) score -= 1;
        if (/^(?:en |véase |isbn|issn|http|www\.|coordenadas)/i.test(sentence)) score -= 4;

        return score;
    }

    _splitSafeSentences(cleaned) {
        return cleaned
            .split(/(?<=[.?!])\s+/)
            .map(s => s.trim())
            .filter(s => s.length > 22 && !s.toLowerCase().includes('licencia creative commons') && this.isSnippetSafe(s));
    }

    scoreBestSentence(query, rawSnippet, opts = {}) {
        const cleaned = this.cleanText(rawSnippet);
        if (!cleaned || cleaned.length < 25) return 0;
        const info = this._extractQueryInfo(query, opts);
        const sentences = this._splitSafeSentences(cleaned);
        let best = 0;
        for (const s of sentences) {
            const sc = this.scoreSentenceForQuery(s, info.keywords, info.semanticHints, info.subjects);
            if (sc > best) best = sc;
        }
        return best;
    }

    _topicMatchesSubject(topic, subjects, rawSnippet = '', keywords = [], semanticHints = []) {
        if (!topic) return false;
        const tNorm = this._normalize(topic);
        const introNorm = this._normalize((rawSnippet || '').slice(0, 350));
        if (!subjects || subjects.length === 0) return true;

        for (const sub of subjects) {
            const st = this._stem(sub);
            if (st.length < 3) continue;
            if (this._containsWordPrefix(tNorm, st) || (st.length >= 4 && st.includes(tNorm) && tNorm.length >= 4)) return true;
            if (this._containsWordPrefix(introNorm, st)) return true;
        }

        // Permitir artículos temáticos (ej. "El sueño en los animales" para "cómo duermen los delfines")
        const primaryStem = this._stem(subjects[0]);
        if (primaryStem.length >= 3 && rawSnippet) {
            const subjectStems = new Set(subjects.map(w => this._stem(w)).filter(Boolean));
            const actionStems = keywords.map(w => this._stem(w)).filter(st => st.length >= 3 && !subjectStems.has(st));
            const cleaned = this.cleanText(rawSnippet);
            const sentences = this._splitSafeSentences(cleaned);
            for (const s of sentences) {
                const sNorm = this._normalize(s);
                if (!this._containsWordPrefix(sNorm, primaryStem)) continue;
                const hasAction = actionStems.some(a => this._containsWordPrefix(sNorm, a));
                const hasHint = semanticHints.some(h => this._containsWordPrefix(sNorm, h));
                if (hasAction || hasHint) return true;
            }
        }
        return false;
    }

    scoreRelevance(query, topic, rawSnippet, opts = {}) {
        const cleaned = this.cleanText(rawSnippet);
        if (!cleaned || cleaned.length < 25) return 0;

        const info = this._extractQueryInfo(query, opts);
        const topicMatch = this._topicMatchesSubject(topic, info.subjects, cleaned, info.keywords, info.semanticHints);
        let score = topicMatch ? 4 : 0;

        const tNorm = this._normalize(topic);
        if (info.subjects.length > 0) {
            const pStem = this._stem(info.subjects[0]);
            if (pStem.length >= 3 && tNorm.includes(pStem)) score += 3;
        }

        const bestSentScore = this.scoreBestSentence(query, cleaned, info);
        return score + bestSentScore * 2;
    }

    craftResponse(query, topic, rawSnippet, imageUrl = null, opts = {}) {
        // 1. Verificar si hay una respuesta curada para dudas infantiles frecuentes
        const curated = findCuratedAnswer(query);
        if (curated) {
            return {
                topic: curated.title,
                mood: curated.mood,
                speechText: curated.answer,
                imagePath: curated.imagePath || curated.imageUrl,
                imageUrl: curated.imagePath || curated.imageUrl,
                imageCaption: curated.imageCaption,
                expression: 'happy',
                source: 'curated'
            };
        }

        const cleaned = this.cleanText(rawSnippet);

        if (!cleaned || cleaned.length < 15) {
            return {
                topic: topic || query,
                mood: 'thinking',
                speechText: `¡Gloop! He buscado en mi memoria pero no encuentro datos claros sobre "${query}". ¿Quieres que investiguemos sobre dinosaurios o el espacio?`,
                imageUrl: null,
                expression: 'curious',
                source: 'fallback'
            };
        }

        const info = this._extractQueryInfo(query, opts);
        const topicMatches = this._topicMatchesSubject(topic, info.subjects, cleaned, info.keywords, info.semanticHints);

        if (!topicMatches && info.subjects.length > 0) {
            return {
                topic: query,
                mood: 'thinking',
                speechText: `¡Gloop! No encontré una respuesta segura sobre "${query}". ¿Quieres preguntarme de otra forma o sobre dinosaurios, peces o planetas?`,
                imageUrl: null,
                expression: 'curious',
                source: 'fallback'
            };
        }

        const sentences = this._splitSafeSentences(cleaned);
        if (sentences.length === 0) {
            return {
                topic: query,
                mood: 'thinking',
                speechText: `¡Gloop! Ese tema tiene datos un poco complicados para nosotros. ¿Quieres que exploremos algo asombroso como los animales o los planetas?`,
                imageUrl: null,
                expression: 'curious',
                source: 'fallback'
            };
        }

        const primaryStem = info.subjects.length > 0 ? this._stem(info.subjects[0]) : '';
        const titleHasPrimary = !primaryStem
            || this._containsWordPrefix(this._normalize(topic), primaryStem)
            || this._containsWordPrefix(this._normalize(cleaned.slice(0, 350)), primaryStem);

        let candidateSentences = sentences;
        if (!titleHasPrimary && primaryStem) {
            const filteredBySubject = sentences.filter(s => this._containsWordPrefix(this._normalize(s), primaryStem));
            if (filteredBySubject.length > 0) {
                candidateSentences = filteredBySubject;
            }
        }

        const scored = candidateSentences.map((s, idx) => ({
            text: s,
            idx,
            score: this.scoreSentenceForQuery(s, info.keywords, info.semanticHints, info.subjects)
        }));

        const best = [...scored].sort((a, b) => b.score - a.score || a.idx - b.idx)[0];
        let coreThought = "";
        let usedSpecificAnswer = false;

        const minThreshold = info.isSpecific ? 4 : 3;
        if (best && best.score >= minThreshold) {
            usedSpecificAnswer = true;
            const topList = scored
                .filter(item => item.score >= minThreshold)
                .sort((a, b) => b.score - a.score || a.idx - b.idx)
                .slice(0, 2)
                .sort((a, b) => a.idx - b.idx);

            coreThought = topList.map(t => t.text).join(' ');
            if (coreThought.length < 110 && topList.length === 1 && candidateSentences[topList[0].idx + 1]) {
                coreThought = `${topList[0].text} ${candidateSentences[topList[0].idx + 1]}`;
            }
        } else if (best && best.score >= 3) {
            usedSpecificAnswer = true;
            coreThought = best.text;
            if (coreThought.length < 110 && candidateSentences[best.idx + 1]) {
                coreThought = `${best.text} ${candidateSentences[best.idx + 1]}`;
            }
        } else {
            coreThought = candidateSentences.slice(0, 2).join(' ');
        }

        if (coreThought.length > 320) {
            coreThought = coreThought.slice(0, 310).replace(/\s+\S*$/, '') + '.';
        }

        let warmup;
        if (info.isSpecific && !usedSpecificAnswer && topic) {
            warmup = `Sobre ${topic}, te cuento que`;
        } else {
            const friendlyWarmups = [
                `¡Qué curiosidad tan linda! Mira lo que sé sobre esto.`,
                `¡Gloop! Me encanta que me preguntes eso. Escucha con atención.`,
                `¡Es una gran pregunta de explorador! Te cuento.`,
                `¡Uf, qué dato tan genial para aprender juntos!`
            ];
            warmup = friendlyWarmups[Math.floor(Math.random() * friendlyWarmups.length)];
        }

        return {
            topic: topic || query,
            mood: 'happy',
            speechText: info.isSpecific && !usedSpecificAnswer && topic
                ? `${warmup}: ${coreThought}`
                : `${warmup} ${coreThought}`,
            imageUrl: imageUrl,
            expression: 'happy',
            source: 'vikidia'
        };
    }

    getSafeFallbackResponse(query = '') {
        if (this.isDistressQuery(query)) {
            return {
                mood: 'comforting',
                speechText: '¡Gloop! Eres muy valioso y especial. Cuando nos sentimos tristes, asustados o con ganas de hacernos daño, lo más importante es hablar con papá, mamá o un adulto de confianza que te quiere. ¡No estás solo y ellos te van a escuchar y cuidar con mucho amor!',
                expression: 'tender',
                isBlocked: true,
                isDistress: true
            };
        }
        return {
            mood: 'thinking',
            speechText: '¡Gloop! Ese tema puede ser un poco confuso o complicado para nosotros. ¿Por qué no exploramos algo asombroso como el mar o los inventos geniales?',
            expression: 'curious',
            isBlocked: true
        };
    }
}
