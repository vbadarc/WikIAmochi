/**
 * aiPersonality.js - Motor de síntesis pedagógica por secciones y personalidad de "Gloop"
 * Adapta el conocimiento enciclopédico al vocabulario y calidez de un amigo para niños,
 * evitando falsos positivos por prefijos cortos, caracteres invisibles o secciones irrelevantes.
 */

import { findCuratedAnswer } from './kidKnowledgeBase.js';
import { normalizeBase, analyzeQuestion, stemSpanish, fuzzyWordMatch } from './textNormalizer.js';

const SKIP_SECTION_RE = /^(?:referencias|bibliografia|enlaces externos|vease tambien|galeria|notas|fuentes|literatura|otros sitios|anexos|creditos|imagenes|en la cultura popular|cine|musica|videojuegos|dibujos animados|television|prejuicios|en la historia y la mitologia|mitologia|problemas de salud causados al ser humano|organizaciones y clubes internacionales)/;

const CONTINUATION_START_RE = /^(?:asimismo|ademas|tambien|por otro lado|sin embargo|no obstante|igualmente|por su parte|en cambio|finalmente|a su vez|de igual modo)\b/;

const NUMBER_OR_QTY_RE = /\b(?:\d+|un[oa]?|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|trece|catorce|quince|veinte|treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa|cien|cientos|doscientos|trescientos|mil|miles|millon|millones|varios|multiples)\b/i;

const SIZE_UNIT_RE = /\b(?:\d+|metro|metros|cm|centimetro|centimetros|kilometro|kilometros|km|kg|kilogramo|kilogramos|kilo|kilos|gramo|gramos|tonelada|toneladas|hora|horas|km\/h|m\/s)\b/i;

const EXPLAIN_CONNECTOR_RE = /\b(?:porque|debido a|se debe|gracias a|permite|permiten|sirve para|mediante|cuando|consiste en|produce|producen|provoca|provocan|refracc|reflex|cromatofor|dispers|absorbe|refleja|emite|genera|funciona|transforma)\b/;

const SAFE_PREFIXES_BY_INTENT = {
    diet: ['aliment', 'nutric', 'carnivor', 'herbivor', 'omnivor', 'insectivor', 'piscivor', 'crustace', 'molusco', 'roedor', 'mamifer', 'semilla', 'verdura', 'cereal', 'planct', 'bambu'],
    lifespan: ['longevid', 'esperanza', 'sobreviv', 'promedio', 'alcanz'],
    habitat: ['distribuc', 'habitat', 'habitant', 'continent', 'antartid', 'hemisfer', 'tropica', 'polar'],
    quantity: ['circulat', 'esquelet', 'corazon', 'ventricul', 'auricul', 'camara', 'branquia', 'vertebra'],
    inventor: ['invent', 'descubr', 'patent', 'construy', 'desarroll', 'pioner', 'experimento'],
    color: ['pigment', 'caroten', 'caroteno', 'cromatofor', 'camuflaj', 'plumaj', 'pelaj', 'colorac'],
    size_speed: ['kilomet', 'centimet', 'tonelad', 'velocid', 'estatur', 'longit', 'altura', 'envergad'],
    cause_why: ['refracc', 'reflex', 'dispers', 'condens', 'evapor', 'precipit', 'salinid', 'cromatofor', 'graved', 'fenomen', 'atmosfer', 'oxigen', 'branquia', 'arquimed'],
    process_how: ['mecanism', 'funcionam', 'respir', 'branquia', 'pulmon', 'hemisfer', 'unihemisfer', 'condens', 'refracc', 'reflex', 'dispers', 'sustentac', 'empuje', 'vibrac', 'laring', 'arquimed', 'cromatofor', 'fotosint'],
    population: ['habitant', 'poblac', 'demograf', 'millon', 'censad'],
    capital: ['capital', 'metropol']
};

const EXACT_WORDS_BY_INTENT = {
    diet: ['come', 'comen', 'comer', 'comia', 'comian', 'bebe', 'beben', 'dieta', 'carne', 'comida', 'pienso', 'presa', 'presas', 'caza', 'cazan', 'cazar', 'pez', 'peces', 'hoja', 'hojas', 'fruta', 'frutas', 'planta', 'plantas', 'hierba', 'rama', 'ramas', 'brote', 'brotes', 'tallo', 'tallos', 'bambu', 'krill', 'ave', 'aves', 'insecto', 'insectos', 'nectar', 'polen', 'miel', 'sobras', 'grano', 'granos', 'alga', 'algas', 'raiz', 'raices', 'carroña', 'carrona', 'hueso', 'huesos', 'pescado'],
    lifespan: ['vida', 'edad', 'ano', 'anos', 'mes', 'meses', 'siglo', 'siglos', 'dura', 'duran', 'longevo', 'longeva', 'longevos', 'media', 'esperanza'],
    habitat: ['vive', 'viven', 'habita', 'habitan', 'clima', 'frio', 'calor', 'polo', 'mar', 'mares', 'oceano', 'oceanos', 'selva', 'bosque', 'desierto', 'montana', 'rio', 'rios', 'costa', 'costas', 'isla', 'islas', 'agua', 'hielo', 'tierra', 'africa', 'asia', 'europa', 'america', 'china', 'australia', 'antartida', 'hemisferio', 'sur', 'norte'],
    quantity: ['tiene', 'tienen', 'posee', 'poseen', 'consta', 'compuesto', 'compuesta', 'formado', 'total', 'tres', 'dos', 'cuatro', 'cinco', 'ocho', 'cien', 'doscientos'],
    inventor: ['creo', 'creado', 'creada', 'primero', 'primera', 'patent', 'obra', 'edison', 'tesla', 'colon', 'erik', 'vikingo', 'autor', 'invento', 'inventado', 'inventada', 'descubrio', 'descubierto'],
    color: ['color', 'colores', 'piel', 'pelo', 'pluma', 'plumas', 'rosa', 'rosado', 'rosada', 'rojizo', 'rojo', 'roja', 'azul', 'verde', 'amarillo', 'amarilla', 'blanco', 'blanca', 'negro', 'negra', 'gris', 'marron', 'claro', 'oscuro', 'alga', 'algas', 'krill', 'cambia', 'cambian'],
    size_speed: ['mide', 'miden', 'pesa', 'pesan', 'corre', 'corren', 'vuela', 'vuelan', 'grande', 'mayor', 'alto', 'alta', 'largo', 'larga', 'rapido', 'rapida', 'veloz', 'metro', 'metros', 'peso', 'masa', 'altura', 'km', 'kg'],
    cause_why: ['luz', 'sol', 'aire', 'agua', 'sal', 'nube', 'nubes', 'gota', 'gotas', 'vapor', 'onda', 'ondas', 'color', 'colores', 'piel', 'ojo', 'ojos', 'calor', 'frio', 'hielo'],
    process_how: ['luz', 'sol', 'aire', 'agua', 'gota', 'gotas', 'vapor', 'nube', 'nubes', 'ala', 'alas', 'pluma', 'plumas', 'cola', 'duerme', 'duermen', 'sueno', 'descansa', 'descansan', 'ojo', 'ojos', 'pez', 'peces', 'flota', 'flotan', 'peso', 'casco', 'arcoiris', 'prisma', 'refraccion', 'reflexion', 'garganta'],
    population: ['habitantes', 'habitante', 'poblacion', 'millones', 'mil', 'personas', 'ciudadanos', 'censo', 'aproximadamente', 'alrededor', 'supera', 'cuenta'],
    capital: ['capital', 'ciudad', 'sede', 'gobierno']
};

const ANATOMY_SECTION_SYNONYMS = {
    corazon: ['circulat', 'cardiac', 'corazon', 'anatom'],
    corazones: ['circulat', 'cardiac', 'corazon', 'anatom'],
    hueso: ['esquelet', 'oseo', 'hueso', 'anatom'],
    huesos: ['esquelet', 'oseo', 'hueso', 'anatom'],
    pulmon: ['respir', 'pulmon', 'anatom'],
    pulmones: ['respir', 'pulmon', 'anatom'],
    ojo: ['vision', 'vista', 'sentid', 'ojo', 'anatom'],
    ojos: ['vision', 'vista', 'sentid', 'ojo', 'anatom'],
    pata: ['locomoc', 'pata', 'extremid', 'anatom'],
    patas: ['locomoc', 'pata', 'extremid', 'anatom'],
    diente: ['dent', 'boca', 'mandib', 'anatom'],
    dientes: ['dent', 'boca', 'mandib', 'anatom'],
    cerebro: ['nervios', 'cerebr', 'intelig', 'anatom']
};

const SECTION_RULES = {
    diet: {
        good: /(?:aliment|dieta|nutric|caza|comida|depred)/,
        bad: /(?:poblacion|historia|cultura|cine|musica|videojuego|politica|enfermedad|maltrato|esteriliz|castrac|razas|etimolog|taxonom|clasificac|cola|caudectom|salud|intoxicac|interaccion|usos|utilidad|domesticac|prejuic)/
    },
    lifespan: {
        good: /(?:longevid|esperanza de vida|ciclo vital|vida media|reproducc|caracteristicas)/,
        bad: /(?:habitat|distribuc|cultura|etimolog|enfermedad|peligro|historia|razas|aliment)/
    },
    habitat: {
        good: /(?:habitat|distribuc|ecolog|geograf|ubicac|caracteristicas)/,
        bad: /(?:cultura|enfermedad|etimolog|peligro de extincion|mitolog|cine|historia|razas)/
    },
    inventor: {
        good: /(?:historia|origen|invenc|descubrim|etimolog|desarrollo|introduccion|explorac)/,
        bad: /(?:cultura|cine|videojuego|musica|econom|politica|enfermedad|seguridad)/
    },
    color: {
        good: /(?:color|camuflaj|plumaj|pelaj|piel|caracteristicas|introduccion|aliment)/,
        bad: /(?:cultura|cine|videojuego|musica|enfermedad|razas|etimolog|historia|poblacion)/
    },
    size_speed: {
        good: /(?:tamano|peso|velocidad|locomoc|morfolog|caracteristicas|introduccion|anatom)/,
        bad: /(?:cultura|cine|musica|enfermedad|etimolog|historia|razas|poblacion)/
    },
    cause_why: {
        good: /(?:formac|origen|mecanis|causa|explicac|composic|fisica|optic|cambio de color|camuflaj|funcionam|respir|sueno|introduccion)/,
        bad: /(?:cultura|cine|musica|videojuego|mitolog|historia|enfermedad)/
    },
    process_how: {
        good: /(?:formac|origen|mecanis|funcionam|respir|vuelo|sueno|cambio de color|camuflaj|comportam|ciclo|fisica|optic|introduccion)/,
        bad: /(?:cultura|cine|musica|videojuego|mitolog|enfermedad|razas)/
    },
    population: {
        good: /(?:demograf|poblac|introduccion|geograf)/,
        bad: /(?:historia|cultura|deporte|gastronom|cine|musica|flora|fauna|mitolog|etimolog)/
    },
    capital: {
        good: /(?:introduccion|geograf|gobierno|organizacion|politica)/,
        bad: /(?:deporte|gastronom|cine|musica|flora|fauna|etimolog)/
    }
};

export class GloopPersonality {
    constructor() {
        this.name = "Gloop";
        this.blockedTopics = [
            'violencia', 'armas', 'pistola', 'rifle', 'bomba', 'asesino', 'asesinato',
            'drogas', 'cocaina', 'heroina', 'marihuana', 'muerte violenta', 'terrorismo',
            'contenido adulto', 'sexo', 'sexual', 'pornografia', 'erotico', 'desnudo',
            'apuestas', 'casino', 'odio', 'matar', 'suicidio', 'sangriento', 'sangrienta', 'bano de sangre', 'derramamiento de sangre',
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
        return stemSpanish(word);
    }

    _sanitizeChunk(rawText) {
        if (!rawText) return '';
        return String(rawText)
            .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
            .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
            .replace(/<[^>]+>/g, '')
            // Caracteres invisibles de Wikipedia que rompen el divisor de oraciones
            .replace(/[\u200b-\u200f\u202a-\u202e\ufeff\u00a0]/g, ' ')
            .replace(/&nbsp;/gi, ' ')
            .replace(/&[a-z0-9#]+;/gi, ' ')
            .replace(/\[\d+\]/g, '')
            .replace(/\(\d{1,3}(?:\.\d{3})*\s*km\/s\)/gi, '')
            // Reparar cierres de oración pegados a mayúscula (ej. "canes.España" -> "canes. España")
            .replace(/([a-záéíóúñ0-9][.?!])([A-ZÁÉÍÓÚÑ][a-záéíóúñ])/g, '$1 $2')
            .replace(/[ \t]+/g, ' ')
            .replace(/\.\s*\./g, '.')
            .trim();
    }

    cleanText(rawText) {
        if (!rawText) return '';
        return this._sanitizeChunk(rawText)
            .replace(/={2,4}\s*[^=\n]+\s*={2,4}/g, '. ')
            .replace(/Referencias\.?\s*[\s\S]*/i, '')
            .replace(/Enlaces externos\.?\s*[\s\S]*/i, '')
            .replace(/V[eé]ase tambi[eé]n\.?\s*[\s\S]*/i, '')
            .replace(/Bibliograf[ií]a\.?\s*[\s\S]*/i, '')
            .replace(/\s+/g, ' ')
            .replace(/\.\s*\./g, '.')
            .trim();
    }

    parseSections(rawText) {
        if (!rawText) return [];
        const normalizedRaw = String(rawText)
            .replace(/\r\n/g, '\n')
            .replace(/[\u200b-\u200f\u202a-\u202e\ufeff\u00a0]/g, ' ');

        const headingRe = /(?:^|\n)\s*={2,4}\s*([^=\n]+?)\s*={2,4}\s*(?:\n|$)/g;
        const sections = [];
        let lastIndex = 0;
        let currentHeading = 'Introducción';
        let match;

        while ((match = headingRe.exec(normalizedRaw)) !== null) {
            const body = this._sanitizeChunk(normalizedRaw.slice(lastIndex, match.index).replace(/\n+/g, ' '));
            const hNorm = normalizeBase(currentHeading);
            if (body && !SKIP_SECTION_RE.test(hNorm)) {
                sections.push({ heading: currentHeading.trim(), headingNorm: hNorm, text: body });
            }
            currentHeading = match[1].trim();
            lastIndex = headingRe.lastIndex;
        }

        const tail = this._sanitizeChunk(normalizedRaw.slice(lastIndex).replace(/\n+/g, ' '));
        const tailNorm = normalizeBase(currentHeading);
        if (tail && !SKIP_SECTION_RE.test(tailNorm)) {
            sections.push({ heading: currentHeading.trim(), headingNorm: tailNorm, text: tail });
        }

        return sections;
    }

    compactSectionsForCache(rawText, query, opts = {}, maxChars = 10000) {
        if (!rawText || rawText.length <= maxChars) return rawText || '';
        const sections = this.parseSections(rawText);
        if (sections.length === 0) return rawText.slice(0, maxChars);

        const info = this._extractQueryInfo(query, opts);
        const intro = sections[0];
        const scoredSections = sections.slice(1).map((sec, i) => {
            const secBonus = this._scoreSectionHeading(sec.headingNorm, info);
            return { sec, i, score: secBonus };
        }).sort((a, b) => b.score - a.score || a.i - b.i);

        const picked = [intro];
        let total = intro.text.length + 30;
        for (const item of scoredSections) {
            if (picked.length >= 4) break;
            if (item.score < 0 && picked.length >= 2) break;
            const entryLen = item.sec.heading.length + item.sec.text.length + 12;
            if (total + entryLen > maxChars && picked.length >= 2) continue;
            picked.push(item.sec);
            total += entryLen;
        }

        return picked
            .map(s => s.heading === 'Introducción' ? s.text : `== ${s.heading} ==\n${s.text}`)
            .join('\n\n')
            .slice(0, maxChars);
    }

    _extractQueryInfo(query, opts = {}) {
        const analysis = (!opts.intent || !opts.subjects || opts.subjects.length === 0)
            ? analyzeQuestion(query)
            : null;
        const intent = opts.intent || analysis?.intent || 'definition';
        const subjects = (opts.subjects && opts.subjects.length > 0)
            ? opts.subjects.map(w => normalizeBase(w)).filter(w => w.length > 1)
            : (analysis?.subjects || []);
        const keywords = (opts.keywords && opts.keywords.length > 0)
            ? opts.keywords.map(w => normalizeBase(w)).filter(w => w.length > 1)
            : (analysis?.keywords || subjects);
        const focusTerms = (opts.focusTerms && opts.focusTerms.length > 0)
            ? opts.focusTerms.map(w => normalizeBase(w)).filter(w => w.length > 1)
            : (analysis?.focusTerms || keywords.filter(k => !subjects.includes(k)));
        const correctedQuery = opts.correctedQuery || analysis?.correctedQuery || normalizeBase(query);
        return { intent, subjects, keywords, focusTerms, correctedQuery };
    }

    _matchesExactWord(normText, word) {
        if (!normText || !word) return false;
        const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`).test(normText);
    }

    _matchesSafePrefix(normText, prefix) {
        if (!normText || !prefix || prefix.length < 6) return false;
        const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`(?:^|[^a-z0-9])${escaped}`).test(normText);
    }

    _matchesTokenSafely(normText, token) {
        if (!normText || !token) return false;
        const st = stemSpanish(token);
        if (this._matchesExactWord(normText, token)) return true;
        if (st && st !== token && this._matchesExactWord(normText, st)) return true;
        // Solo usar prefijo abierto si la raíz tiene >= 6 letras (evita "comen" en "comenzando")
        if (st.length >= 6 && this._matchesSafePrefix(normText, st)) return true;
        return false;
    }

    _containsWordFuzzy(normText, target) {
        if (!normText || !target) return false;
        if (this._matchesTokenSafely(normText, target)) return true;
        const st = stemSpanish(target);
        if (st.length < 4) return false;
        const words = normText.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
        for (const w of words) {
            if (w.length < 4) continue;
            if (fuzzyWordMatch(w, target)) return true;
        }
        return false;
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

    _splitSafeSentences(cleaned) {
        if (!cleaned) return [];
        const fixed = String(cleaned)
            .replace(/[\u200b-\u200f\u202a-\u202e\ufeff\u00a0]/g, ' ')
            .replace(/([a-záéíóúñ0-9][.?!])([A-ZÁÉÍÓÚÑ][a-záéíóúñ])/g, '$1 $2')
            .replace(/\s+/g, ' ');
        return fixed
            .split(/(?<=[.?!])\s+/)
            .map(s => s.trim())
            .filter(s => s.length > 24 && !s.toLowerCase().includes('licencia creative commons') && this.isSnippetSafe(s));
    }

    _scoreSectionHeading(headingNorm, info) {
        if (!headingNorm || headingNorm === 'introduccion') return 0;
        let bonus = 0;

        if (info.intent === 'quantity') {
            for (const ft of info.focusTerms) {
                if (this._matchesTokenSafely(headingNorm, ft)) {
                    bonus += 6;
                    break;
                }
                const syns = ANATOMY_SECTION_SYNONYMS[ft] || ANATOMY_SECTION_SYNONYMS[stemSpanish(ft)] || [];
                if (syns.some(sy => headingNorm.includes(sy))) {
                    bonus += 6;
                    break;
                }
            }
            if (/(?:cultura|cine|musica|videojuego|etimolog|enfermedad|historia)/.test(headingNorm)) {
                bonus -= 4;
            }
            return bonus;
        }

        const rules = SECTION_RULES[info.intent];
        if (!rules) return 0;
        if (rules.good && rules.good.test(headingNorm)) bonus += 6;
        if (rules.bad && rules.bad.test(headingNorm)) bonus -= 6;
        return bonus;
    }

    _scoreSentenceInSection(sentence, headingNorm, info) {
        const sNorm = this._normalize(sentence);
        let score = 0;
        let intentHits = 0;

        // 1. Puntuación de la sección
        const secScore = this._scoreSectionHeading(headingNorm, info);
        score += secScore;
        if (secScore > 0) intentHits++;

        // 2. Coincidencia con focusTerms (términos clave de la acción/atributo)
        let focusHits = 0;
        for (const ft of info.focusTerms) {
            if (ft.length < 3) continue;
            if (this._matchesTokenSafely(sNorm, ft)) {
                score += 4;
                intentHits++;
                focusHits++;
            } else {
                const syns = ANATOMY_SECTION_SYNONYMS[ft] || ANATOMY_SECTION_SYNONYMS[stemSpanish(ft)] || [];
                if (syns.some(sy => this._matchesSafePrefix(sNorm, sy) || this._matchesExactWord(sNorm, sy))) {
                    score += 3;
                    intentHits++;
                    focusHits++;
                }
            }
        }

        // 3. Coincidencia de palabras exactas y prefijos seguros por intención
        const exactList = EXACT_WORDS_BY_INTENT[info.intent] || [];
        let exactCount = 0;
        for (const w of exactList) {
            if (this._matchesExactWord(sNorm, w)) {
                score += 2;
                exactCount++;
                intentHits++;
                if (exactCount >= 3) break;
            }
        }

        const prefixList = SAFE_PREFIXES_BY_INTENT[info.intent] || [];
        let prefixCount = 0;
        for (const pref of prefixList) {
            if (this._matchesSafePrefix(sNorm, pref)) {
                score += 3;
                prefixCount++;
                intentHits++;
                if (prefixCount >= 2) break;
            }
        }

        // 4. Reglas específicas por intención
        if (info.intent === 'quantity') {
            if (info.focusTerms.length > 0 && focusHits === 0) {
                score -= 8;
            }
            if (NUMBER_OR_QTY_RE.test(sNorm)) {
                score += 4;
                intentHits++;
            } else {
                score -= 6;
            }
        } else if (info.intent === 'size_speed') {
            if (SIZE_UNIT_RE.test(sNorm)) {
                score += 4;
                intentHits++;
            } else {
                score -= 4;
            }
        } else if (info.intent === 'lifespan') {
            const hasTimeUnit = /\b(?:ano|anos|mes|meses|siglo|siglos|semana|semanas|esperanza de vida|longev)/.test(sNorm);
            if (!hasTimeUnit) {
                score -= 6;
            } else {
                if (NUMBER_OR_QTY_RE.test(sNorm)) {
                    score += 5;
                    intentHits++;
                }
                if (/(?:esperanza de vida|longevidad|promedio de vida|vida media|viven? (?:entre|unos|aproximadamente|alrededor|hasta|comunmente))/.test(sNorm)) {
                    score += 5;
                    intentHits++;
                }
                if (/\b(?:adolescencia|gestacion|embarazo|celo|lactancia)\b/.test(sNorm)) {
                    score -= 4;
                }
            }
        } else if (info.intent === 'inventor') {
            if (/\b(?:invent|descubr|creo|patent|construy|primero en|primera en)\b/.test(sNorm)) {
                score += 4;
                intentHits++;
            }
            if (/\b[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+\b/.test(sentence)) {
                score += 2;
            }
        } else if (info.intent === 'cause_why' || info.intent === 'process_how') {
            if (EXPLAIN_CONNECTOR_RE.test(sNorm)) {
                score += 3;
                intentHits++;
            }
        } else if (info.intent === 'diet') {
            if (sNorm.includes('orden de los carnivoros') || sNorm.includes('especie de mamifero del orden') || sNorm.includes('perteneciente al orden')) {
                score -= 5;
            }
            if (/(?:se alimenta|se alimentan|su dieta|principal alimento|es carnivoro|es herbivoro|es omnivoro|son carnivoros|son herbivoros|son omnivoros|caza principalmente|comen principalmente|come principalmente)/.test(sNorm)) {
                score += 5;
                intentHits++;
            }
        } else if (info.intent === 'population') {
            const hasPopWord = /\b(?:habitant|poblacion|personas|millon|censad)/.test(sNorm);
            if (!NUMBER_OR_QTY_RE.test(sNorm) || !hasPopWord) {
                score -= 6;
            } else {
                score += 5;
                intentHits++;
                if (/(?:habitantes?\b|poblacion (?:de|total|estimada)|cuenta con.{0,30}habitantes|millones de habitantes)/.test(sNorm)) {
                    score += 6;
                }
                if (/(?:areas urbanas|densidad|inmigracion|emigracion|extranjer)/.test(sNorm)) {
                    score -= 4;
                }
            }
        } else if (info.intent === 'capital') {
            if (!/\bcapital\b/.test(sNorm)) {
                score -= 4;
            } else if (/(?:su capital es|capital es|capital:|cuya capital es|es la capital)/.test(sNorm)) {
                score += 6;
                intentHits++;
            }
        } else if (info.intent === 'habitat') {
            if (/(?:habita en|habitan en|vive en|viven en|se encuentra en|se encuentran en|distribucion|nativo de|nativa de|endemico|endemica|propio de|propia de)/.test(sNorm)) {
                score += 4;
                intentHits++;
            }
        }

        // 5. Coincidencia del sujeto
        let subjectHits = 0;
        for (const sub of info.subjects) {
            if (sub.length < 3) continue;
            if (this._containsWordFuzzy(sNorm, sub)) {
                score += 1;
                subjectHits++;
            }
        }
        if (subjectHits > 0 && intentHits > 0) {
            score += 2;
        }

        // 6. Penalizaciones universales de calidad
        if (CONTINUATION_START_RE.test(sNorm)) score -= 3;
        if (sentence.length < 35 || sentence.length > 420) score -= 2;
        if (/^(?:en |vease |isbn|issn|http|www\.|coordenadas)/i.test(sentence)) score -= 5;
        if (sNorm.includes('wikipedia') || sNorm.includes('articulo principal')) score -= 4;

        return { score, intentHits };
    }

    _collectSectionSentences(rawSnippet) {
        const sections = this.parseSections(rawSnippet);
        const list = [];
        for (const sec of sections) {
            const sents = this._splitSafeSentences(sec.text);
            for (let i = 0; i < sents.length; i++) {
                list.push({
                    heading: sec.heading,
                    headingNorm: sec.headingNorm,
                    text: sents[i],
                    secIdx: i,
                    secSents: sents
                });
            }
        }
        return list;
    }

    scoreBestSentence(query, rawSnippet, opts = {}) {
        if (!rawSnippet || rawSnippet.length < 25) return 0;
        const info = this._extractQueryInfo(query, opts);
        const items = this._collectSectionSentences(rawSnippet);
        if (items.length === 0) return 0;

        if (info.intent === 'definition') {
            return items.length > 0 ? 6 : 0;
        }

        let best = 0;
        for (const it of items) {
            const { score, intentHits } = this._scoreSentenceInSection(it.text, it.headingNorm, info);
            if (intentHits > 0 && score > best) best = score;
        }
        return best;
    }

    _topicMatchesSubject(topic, subjects, rawSnippet = '', opts = {}) {
        if (!topic) return false;
        if (!subjects || subjects.length === 0) return true;
        const tNorm = this._normalize(topic);
        const introLen = (opts.intent === 'definition') ? 180 : 600;
        const introNorm = this._normalize(this._sanitizeChunk((rawSnippet || '').slice(0, introLen)));

        for (const sub of subjects) {
            if (sub.length < 3) continue;
            if (this._containsWordFuzzy(tNorm, sub)) return true;
            if (this._containsWordFuzzy(introNorm, sub)) return true;
        }

        // Permitir artículos temáticos (ej. "El sueño en los animales" para "cómo duermen los delfines")
        const primary = subjects[0];
        if (primary && primary.length >= 3 && rawSnippet) {
            const info = this._extractQueryInfo(opts.fullQuery || '', { ...opts, subjects });
            const items = this._collectSectionSentences(rawSnippet);
            for (const it of items) {
                const sNorm = this._normalize(it.text);
                if (!this._containsWordFuzzy(sNorm, primary)) continue;
                const { intentHits } = this._scoreSentenceInSection(it.text, it.headingNorm, info);
                if (intentHits > 0) return true;
            }
        }
        return false;
    }

    scoreRelevance(query, topic, rawSnippet, opts = {}) {
        if (!rawSnippet || rawSnippet.length < 25) return 0;
        const info = this._extractQueryInfo(query, opts);
        const topicMatch = this._topicMatchesSubject(topic, info.subjects, rawSnippet, info);
        let score = topicMatch ? 4 : 0;

        const tNorm = this._normalize(topic);
        if (info.subjects.length > 0 && this._containsWordFuzzy(tNorm, info.subjects[0])) {
            score += 4;
        }

        // Penalizar títulos tipo lista o recopilación
        if (/^(?:animales en |lista de |anexo:|categoria:|tipos de )/i.test(tNorm)) {
            score -= 6;
        }

        const bestSentScore = this.scoreBestSentence(query, rawSnippet, info);
        return score + bestSentScore * 2;
    }

    craftResponse(query, topic, rawSnippet, imageUrl = null, opts = {}) {
        // 1. Verificar si hay una respuesta curada (tolerando faltas de ortografía y abreviaturas)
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

        if (!rawSnippet || rawSnippet.trim().length < 20) {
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
        const topicMatches = this._topicMatchesSubject(topic, info.subjects, rawSnippet, { ...info, fullQuery: query });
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

        const sections = this.parseSections(rawSnippet);
        const allItems = this._collectSectionSentences(rawSnippet);
        if (allItems.length === 0) {
            return {
                topic: query,
                mood: 'thinking',
                speechText: `¡Gloop! Ese tema tiene datos un poco complicados para nosotros. ¿Quieres que exploremos algo asombroso como los animales o los planetas?`,
                imageUrl: null,
                expression: 'curious',
                source: 'fallback'
            };
        }

        let coreThought = '';
        let usedSpecificAnswer = false;

        if (info.intent === 'definition') {
            const introSents = sections.length > 0 ? this._splitSafeSentences(sections[0].text) : [];
            const baseList = introSents.length > 0 ? introSents : allItems.map(x => x.text);
            coreThought = baseList[0] || '';
            if (coreThought.length < 180 && baseList[1] && (coreThought.length + baseList[1].length + 1) <= 360) {
                coreThought = `${coreThought} ${baseList[1]}`;
            }
            usedSpecificAnswer = true;
        } else {
            const primary = info.subjects[0] || '';
            const titleOrIntroHasPrimary = !primary
                || this._containsWordFuzzy(this._normalize(topic), primary)
                || this._containsWordFuzzy(this._normalize((sections[0]?.text || '').slice(0, 500)), primary);

            let candidateItems = allItems;
            if (!titleOrIntroHasPrimary && primary) {
                const filtered = allItems.filter(it => this._containsWordFuzzy(this._normalize(it.text), primary));
                if (filtered.length > 0) candidateItems = filtered;
            }

            const scored = candidateItems.map((it, globalIdx) => {
                const { score, intentHits } = this._scoreSentenceInSection(it.text, it.headingNorm, info);
                return { ...it, score, intentHits, globalIdx };
            });

            const valid = scored.filter(x => x.intentHits > 0 && x.score >= 5);
            const best = valid.sort((a, b) => b.score - a.score || a.globalIdx - b.globalIdx)[0];

            if (best) {
                usedSpecificAnswer = true;
                // Empezar SIEMPRE por la mejor oración para evitar truncar la respuesta real
                coreThought = best.text;
                const nextSent = best.secSents[best.secIdx + 1];
                if (coreThought.length < 180 && nextSent && (coreThought.length + nextSent.length + 1) <= 360) {
                    coreThought = `${coreThought} ${nextSent}`;
                }
            } else {
                const introSents = sections.length > 0 ? this._splitSafeSentences(sections[0].text) : [];
                const fallbackList = introSents.length > 0 ? introSents : candidateItems.map(x => x.text);
                coreThought = fallbackList[0] || '';
                if (coreThought.length < 180 && fallbackList[1] && (coreThought.length + fallbackList[1].length + 1) <= 360) {
                    coreThought = `${coreThought} ${fallbackList[1]}`;
                }
            }
        }

        if (coreThought.length > 360) {
            coreThought = coreThought.slice(0, 355).replace(/\s+\S*$/, '') + '.';
        }

        const isSpecific = info.intent !== 'definition';
        let warmup;
        if (isSpecific && !usedSpecificAnswer && topic) {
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
            speechText: isSpecific && !usedSpecificAnswer && topic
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
