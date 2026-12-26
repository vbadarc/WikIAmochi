/**
 * textNormalizer.js - Normalización ortográfica infantil, fonética española y análisis de intención.
 * Módulo puro ES reutilizable en navegador, WebView Android y Node.
 */

export const TITLE_ACCENT_MAP = {
    'pinguino': 'Pingüino',
    'camaleon': 'Camaleón',
    'leon': 'Panthera leo',
    'tiburon': 'Tiburón',
    'delfin': 'Delfín',
    'aguila': 'Águila',
    'pajaro': 'Ave',
    'murcielago': 'Murciélago',
    'hipopotamo': 'Hipopótamo',
    'colibri': 'Colibrí',
    'volcan': 'Volcán',
    'avion': 'Avión',
    'corazon': 'Corazón',
    'pulmon': 'Pulmón',
    'oceano': 'Océano',
    'arcoiris': 'Arcoíris',
    'america': 'América',
    'africa': 'África',
    'espana': 'España',
    'mexico': 'México',
    'peru': 'Perú',
    'japon': 'Japón',
    'arbol': 'Árbol',
    'pluton': 'Plutón',
    'jupiter': 'Júpiter',
    'fotosintesis': 'Fotosíntesis',
    'atomo': 'Átomo',
    'celula': 'Célula',
    'energia': 'Energía',
    'musica': 'Música',
    'rapido': 'Rápido',
    'jirafa': 'Jirafa',
    'ballena': 'Ballena',
    'hormiga': 'Hormiga',
    'dinosaurio': 'Dinosaurio',
    'vaca': 'Vaca',
    'caballo': 'Caballo',
    'cebra': 'Cebra',
    'koala': 'Koala',
    'pulpo': 'Octopoda',
    'tortuga': 'Testudines',
    'perro': 'Canis familiaris',
    'gato': 'Felis catus',
    'flamenco': 'Phoenicopterus',
    'panda': 'Ailuropoda melanoleuca',
    'oso panda': 'Ailuropoda melanoleuca',
    'canguro': 'Macropodidae',
    'arana': 'Araña',
    'cocodrilo': 'Crocodylidae',
    'rinoceronte': 'Rhinocerotidae',
    'bombilla': 'Lámpara incandescente',
    'elefante': 'Elephantidae',
    'tigre': 'Panthera tigris',
    'lobo': 'Canis lupus',
    'zorro': 'Zorro',
    'oso': 'Ursidae',
    'oso polar': 'Ursus maritimus',
    'caballito de mar': 'Hippocampus',
    'estrella de mar': 'Asteroidea',
    'orca': 'Orcinus orca',
    'foca': 'Phocidae',
    'morsa': 'Odobenus rosmarus',
    'abeja': 'Anthophila',
    'mariposa': 'Lepidoptera',
    'serpiente': 'Serpentes',
    'rana': 'Anura',
    'buhos': 'Strigiformes',
    'buho': 'Strigiformes',
    'pato': 'Pato',
    'aguila real': 'Aquila chrysaetos'
};

// Vocabulario escolar inequívoco (evita homófonos ambiguos como ola/hola, casa/caza, ves/vez, tubo/tuvo, echo/hecho)
const CHILD_VOCAB = [
    // Animales
    'animal', 'animales', 'perro', 'perros', 'gato', 'gatos', 'leon', 'leones',
    'tigre', 'tigres', 'elefante', 'elefantes', 'jirafa', 'jirafas', 'ballena', 'ballenas',
    'delfin', 'delfines', 'tiburon', 'tiburones', 'pulpo', 'pulpos', 'tortuga', 'tortugas',
    'pinguino', 'pinguinos', 'camaleon', 'camaleones', 'flamenco', 'flamencos',
    'dinosaurio', 'dinosaurios', 'triceratops', 'tiranosaurio', 'hormiga', 'hormigas',
    'abeja', 'abejas', 'mariposa', 'mariposas', 'arana', 'aranas', 'serpiente', 'serpientes',
    'cocodrilo', 'cocodrilos', 'hipopotamo', 'hipopotamos', 'rinoceronte', 'rinocerontes',
    'cebra', 'cebras', 'caballo', 'caballos', 'vaca', 'vacas', 'oveja', 'ovejas',
    'cerdo', 'cerdos', 'gallina', 'gallinas', 'gallo', 'pollito', 'conejo', 'conejos',
    'raton', 'ratones', 'ardilla', 'ardillas', 'koala', 'koalas', 'canguro', 'canguros',
    'panda', 'pandas', 'oso', 'osos', 'lobo', 'lobos', 'zorro', 'zorros', 'mono', 'monos',
    'gorila', 'murcielago', 'murcielagos', 'aguila', 'halcon', 'buho', 'pajaro', 'pajaros',
    'ave', 'aves', 'colibri', 'loro', 'pato', 'patos', 'cisne', 'avestruz', 'foca', 'focas',
    'medusa', 'medusas', 'estrella', 'estrellas', 'cangrejo', 'langosta', 'pez', 'peces',
    'rana', 'ranas', 'sapo', 'caracol', 'lombriz', 'guepardo', 'leopardo', 'pantera',
    'cabra', 'burro', 'camello', 'llama', 'castor', 'nutria', 'erizo', 'topo', 'ciervo',
    'alce', 'orca', 'morsa', 'buitre', 'tucan', 'pelicano', 'avispas', 'escarabajo',
    'libelula', 'grillo', 'saltamontes', 'mosquito', 'mosca', 'pulpito', 'calamar',
    // Naturaleza y clima
    'cielo', 'sol', 'luna', 'tierra', 'planeta', 'planetas', 'estrella', 'galaxia',
    'universo', 'espacio', 'agujero', 'negro', 'cometa', 'asteroide', 'meteorito',
    'nube', 'nubes', 'lluvia', 'nieve', 'granizo', 'trueno', 'relampago', 'rayo',
    'arcoiris', 'viento', 'huracan', 'tornado', 'tormenta', 'volcan', 'volcanes',
    'lava', 'terremoto', 'montana', 'montanas', 'oceano', 'oceanos', 'mar', 'mares',
    'rio', 'rios', 'lago', 'lagos', 'isla', 'islas', 'desierto', 'selva', 'bosque',
    'arbol', 'arboles', 'planta', 'plantas', 'flor', 'flores', 'hoja', 'hojas',
    'semilla', 'raiz', 'fruto', 'fruta', 'hierba', 'fotosintesis', 'agua', 'hielo',
    'fuego', 'aire', 'oxigeno', 'salado', 'salada', 'dulce', 'arena', 'piedra',
    'fosiles', 'fosil', 'petroleo', 'miel', 'nectar', 'colmena', 'coral', 'polo',
    // Planetas y geografía
    'mercurio', 'venus', 'marte', 'jupiter', 'saturno', 'urano', 'neptuno', 'pluton',
    'america', 'europa', 'africa', 'asia', 'oceania', 'antartida', 'espana', 'mexico',
    'argentina', 'colombia', 'chile', 'peru', 'brasil', 'francia', 'italia', 'alemania',
    'portugal', 'islandia', 'japon', 'china', 'egipto', 'madrid', 'paris', 'roma', 'tokio',
    'bandera', 'banderas', 'capital', 'capitales', 'habitante', 'habitantes', 'poblacion',
    'demografia', 'moneda', 'idioma', 'idiomas', 'pais', 'paises', 'mundo',
    // Cuerpo humano y biología
    'cuerpo', 'humano', 'hueso', 'huesos', 'corazon', 'corazones', 'cerebro', 'pulmon',
    'pulmones', 'estomago', 'sangre', 'piel', 'pelo', 'pelaje', 'pluma', 'plumas',
    'ojo', 'ojos', 'oreja', 'orejas', 'nariz', 'boca', 'diente', 'dientes', 'lengua',
    'mano', 'manos', 'dedo', 'dedos', 'brazo', 'pierna', 'pata', 'patas', 'ala', 'alas',
    'cola', 'pico', 'garra', 'garras', 'branquia', 'branquias', 'celula', 'atomo',
    'hipo', 'bostezo', 'estornudo', 'tos', 'fiebre', 'sueno', 'lagrima', 'lagrimas',
    // Ciencia, inventos y objetos
    'avion', 'aviones', 'barco', 'barcos', 'coche', 'coches', 'tren', 'trenes',
    'bicicleta', 'cohete', 'cohetes', 'bombilla', 'telefono', 'television', 'radio',
    'rueda', 'imanes', 'iman', 'gravedad', 'electricidad', 'energia', 'luz', 'sonido',
    'velocidad', 'sonoro', 'robot', 'computadora', 'ordenador', 'internet', 'invento',
    'reloj', 'brujula', 'telescopio', 'microscopio', 'papel', 'vidrio', 'plastico',
    // Colores y adjetivos
    'azul', 'azules', 'verde', 'verdes', 'rojo', 'rojos', 'rosa', 'rosas', 'rosado',
    'amarillo', 'amarilla', 'blanco', 'blanca', 'negro', 'negra', 'gris', 'grises',
    'naranja', 'morado', 'violeta', 'marron', 'grande', 'pequeno', 'rapido', 'lento',
    'alto', 'bajo', 'largo', 'corto', 'viejo', 'nuevo', 'caliente', 'frio', 'salado',
    // Verbos y palabras de consulta frecuentes
    'viven', 'vive', 'vivir', 'vuelan', 'vuela', 'volar', 'comen', 'come', 'comer',
    'duermen', 'duerme', 'dormir', 'respiran', 'respira', 'respirar', 'flotan', 'flota',
    'flotar', 'brillan', 'brilla', 'brillar', 'llueve', 'llover', 'huele', 'huelen',
    'hace', 'hacen', 'hacer', 'tiene', 'tienen', 'bosteza', 'bostezamos', 'ronronean',
    'ronronea', 'ronronear', 'cambian', 'cambia', 'cambiar', 'extinguieron', 'murieron',
    'invento', 'descubrio', 'creo', 'forma', 'forman', 'nace', 'nacen', 'crece', 'crecen',
    'sirve', 'funciona', 'porque', 'como', 'donde', 'cuando', 'cuanto', 'cuantos',
    'cuanta', 'cuantas', 'quien', 'cual', 'hola', 'buenos', 'buenas', 'gracias', 'adios',
    'anos', 'edad', 'color', 'colores', 'tamano', 'peso', 'altura', 'dieta', 'comida',
    'alimentacion', 'habitat', 'longevidad', 'velocidad', 'invierno', 'verano', 'otono',
    'primavera', 'dia', 'noche', 'tiempo', 'horas', 'meses', 'semanas'
];

const VOCAB_SET = new Set(CHILD_VOCAB);
const VOCAB_BY_PHONETIC = new Map();
for (const w of CHILD_VOCAB) {
    const ph = spanishPhonetic(w);
    if (!ph) continue;
    if (!VOCAB_BY_PHONETIC.has(ph)) {
        VOCAB_BY_PHONETIC.set(ph, []);
    }
    VOCAB_BY_PHONETIC.get(ph).push(w);
}

const STOP_WORDS = new Set([
    'el', 'la', 'los', 'las', 'lo', 'un', 'una', 'unos', 'unas', 'al', 'del', 'de', 'en',
    'por', 'para', 'con', 'sin', 'sobre', 'entre', 'hacia', 'hasta', 'desde', 'contra',
    'se', 'su', 'sus', 'mi', 'mis', 'tu', 'tus', 'nos', 'me', 'te', 'le', 'les', 'y', 'o', 'u', 'a',
    'que', 'como', 'cual', 'cuales', 'quien', 'quienes', 'donde', 'cuando', 'cuanto',
    'cuantos', 'cuanta', 'cuantas', 'porque', 'es', 'era', 'son', 'eran', 'fue', 'fueron',
    'ser', 'estar', 'esta', 'estan', 'este', 'estos', 'estas', 'ese', 'esa', 'eso', 'esos',
    'no', 'si', 'muy', 'mas', 'menos', 'pero', 'algo', 'nada', 'todo', 'todos', 'todas',
    'hay', 'habia', 'existe', 'existen', 'puede', 'pueden', 'puedo', 'poder',
    'gloop', 'hola', 'oye', 'dime', 'sabes', 'cuentame', 'explicame', 'hablame', 'acerca',
    'significa', 'quiero', 'saber', 'ver', 'mostrar', 'muestra', 'muestrame', 'ensenar',
    'ensena', 'ensename', 'favor', 'puedes', 'podrias', 'gustaria', 'conocer', 'aprender',
    'escuchar', 'buscar', 'mundo', 'fuera', 'dentro', 'cosa', 'cosas', 'tipo', 'tipos',
    'nombre', 'llama', 'llaman', 'dice', 'dicen', 'unos', 'unas', 'mucho', 'mucha',
    'muchos', 'muchas', 'poco', 'poca', 'tan', 'tanto', 'tanta', 'vez', 'veces', 'asi'
]);

const QUESTION_VERBS = new Set([
    'invento', 'inventaron', 'inventar', 'creo', 'crearon', 'crear', 'descubrio',
    'descubrieron', 'descubrir', 'construyo', 'construyeron', 'construir', 'fundo',
    'escribio', 'pinto', 'tenemos', 'tienen', 'tiene', 'tener', 'tengo', 'tienes',
    'cambian', 'cambia', 'cambiar', 'forma', 'forman', 'formar', 'salen', 'sale', 'salir',
    'nacen', 'nace', 'nacer', 'crecen', 'crece', 'crecer', 'mueren', 'muere', 'morir',
    'extinguieron', 'extinguio', 'extinguirse', 'comen', 'come', 'comer', 'comia', 'comian',
    'beben', 'bebe', 'beber', 'alimenta', 'alimentan', 'alimentarse', 'viven', 'vive', 'vivir',
    'habitan', 'habita', 'habitar', 'duermen', 'duerme', 'dormir', 'vuelan', 'vuela', 'volar',
    'nadan', 'nada', 'nadar', 'saltan', 'salta', 'saltar', 'corren', 'corre', 'correr',
    'cazan', 'caza', 'cazar', 'respiran', 'respira', 'respirar', 'flotan', 'flota', 'flotar',
    'brillan', 'brilla', 'brillar', 'lloran', 'llora', 'llorar', 'lloramos', 'bostezamos',
    'bostezan', 'bosteza', 'bostezar', 'cantan', 'canta', 'ladran', 'ladra', 'maullan',
    'maulla', 'ronronean', 'ronronea', 'ronronear', 'pican', 'pica', 'muerden', 'muerde',
    'sirve', 'sirven', 'funciona', 'funcionan', 'hacen', 'hace', 'hacer', 'hacemos',
    'ponen', 'pone', 'poner', 'llueve', 'llover', 'huele', 'huelen', 'oler', 'sabe', 'saben',
    'pesa', 'pesan', 'mide', 'miden', 'dura', 'duran', 'pasa', 'pasan', 'paso',
    'ocurre', 'ocurren', 'sucede', 'suceden', 'produce', 'producen', 'provoca', 'provocan',
    'lleva', 'llevan', 'usa', 'usan', 'utiliza', 'utilizan', 'viene', 'vienen', 'esta', 'estan'
]);

const MODIFIER_WORDS = new Set([
    'color', 'colores', 'grande', 'grandes', 'mayor', 'pequeno', 'pequena', 'pequenos',
    'alto', 'alta', 'altos', 'largo', 'larga', 'largos', 'rapido', 'rapida', 'veloz',
    'lento', 'lenta', 'fuerte', 'debil', 'edad', 'anos', 'ano', 'tiempo', 'tamano', 'peso',
    'altura', 'velocidad', 'dieta', 'comida', 'alimentacion', 'habitat', 'longevidad',
    'salado', 'salada', 'dulce', 'amargo', 'acido', 'caliente', 'frio', 'fria', 'helado',
    'rosa', 'rosas', 'rosado', 'rosada', 'azul', 'azules', 'verde', 'verdes', 'rojo', 'roja',
    'rojos', 'amarillo', 'amarilla', 'blanco', 'blanca', 'negro', 'negra', 'gris', 'grises',
    'naranja', 'morado', 'morada', 'violeta', 'marron', 'oscuro', 'claro', 'brillante',
    'vivo', 'viva', 'muerto', 'muerta', 'inventor', 'descubridor', 'creador',
    'habitante', 'habitantes', 'poblacion', 'demografia', 'capital', 'capitales',
    'moneda', 'idioma', 'idiomas', 'personas', 'gente', 'bandera', 'banderas'
]);

const COLOR_WORDS = new Set([
    'rosa', 'rosas', 'rosado', 'rosada', 'azul', 'azules', 'verde', 'verdes',
    'rojo', 'roja', 'rojos', 'amarillo', 'amarilla', 'blanco', 'blanca',
    'negro', 'negra', 'gris', 'grises', 'naranja', 'morado', 'morada', 'violeta', 'marron'
]);

// Palabras de una sola sílaba/cortas donde no debemos forzar autocorrección
const SKIP_CORRECTION = new Set([
    'de', 'del', 'la', 'el', 'los', 'las', 'un', 'una', 'en', 'es', 'son', 'fue', 'al',
    'por', 'con', 'sin', 'que', 'mas', 'muy', 'hay', 'ser', 'ver', 'tan', 'nos', 'les',
    'sus', 'mis', 'tus', 'uno', 'dos', 'tres', 'seis', 'diez', 'mil', 'luz', 'sol', 'mar',
    'rio', 'oso', 'pez', 'oro', 'sal', 'ojo', 'ala', 'pie', 'dia', 'mes', 'ano', 'vez',
    'ola', 'hola', 'casa', 'caza', 'ves', 'tubo', 'tuvo', 'echo', 'hecho', 'esta', 'esto',
    'ese', 'esa', 'eso', 'como', 'donde', 'quien', 'cual', 'cuyo', 'pero', 'para', 'todo'
]);

export function normalizeBase(str) {
    if (!str) return '';
    return String(str)
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[\u200b-\u200f\u202a-\u202e\ufeff\u00a0]/g, ' ')
        .replace(/[^a-z0-9\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

export function spanishPhonetic(word) {
    if (!word) return '';
    let w = String(word)
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]/g, '');
    if (!w) return '';
    // Preservar "ch" antes de eliminar la "h" muda
    w = w.replace(/ch/g, '\u0001');
    w = w.replace(/ll/g, 'i');
    w = w.replace(/qu/g, 'k');
    w = w.replace(/gu([ei])/g, 'g$1');
    w = w.replace(/h/g, '');
    w = w.replace(/c([ei])/g, 's$1');
    w = w.replace(/c/g, 'k');
    w = w.replace(/z/g, 's');
    w = w.replace(/v/g, 'b');
    w = w.replace(/g([ei])/g, 'j$1');
    w = w.replace(/y/g, 'i');
    w = w.replace(/w/g, 'u');
    // Colapsar letras repetidas (perrro -> pero, holaaaa -> ola)
    w = w.replace(/([a-z])\1+/g, '$1');
    w = w.replace(/\u0001/g, 'ch');
    return w;
}

export function levenshtein(a, b, maxDist = 2) {
    if (a === b) return 0;
    const al = a.length;
    const bl = b.length;
    if (Math.abs(al - bl) > maxDist) return maxDist + 1;
    if (al === 0) return bl;
    if (bl === 0) return al;

    let prev = new Array(bl + 1);
    let curr = new Array(bl + 1);
    for (let j = 0; j <= bl; j++) prev[j] = j;

    for (let i = 1; i <= al; i++) {
        curr[0] = i;
        let rowMin = curr[0];
        const ca = a.charCodeAt(i - 1);
        for (let j = 1; j <= bl; j++) {
            const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
            const val = Math.min(
                prev[j] + 1,
                curr[j - 1] + 1,
                prev[j - 1] + cost
            );
            curr[j] = val;
            if (val < rowMin) rowMin = val;
        }
        if (rowMin > maxDist) return maxDist + 1;
        const tmp = prev;
        prev = curr;
        curr = tmp;
    }
    return prev[bl];
}

export function stemSpanish(word) {
    const w = normalizeBase(word).replace(/\s+/g, '');
    if (!w) return '';
    if (w.endsWith('ces') && w.length > 4) return w.slice(0, -3) + 'z';
    if (/[nrldjy]es$/.test(w) && w.length > 4) return w.slice(0, -2);
    if (w.endsWith('s') && w.length > 3) return w.slice(0, -1);
    return w;
}

export function fuzzyWordMatch(a, b) {
    const na = normalizeBase(a).replace(/\s+/g, '');
    const nb = normalizeBase(b).replace(/\s+/g, '');
    if (!na || !nb) return false;
    if (na === nb) return true;

    const sa = stemSpanish(na);
    const sb = stemSpanish(nb);
    if (sa && sb && sa === sb) return true;

    const pa = spanishPhonetic(sa || na);
    const pb = spanishPhonetic(sb || nb);
    if (pa.length >= 3 && pa === pb) return true;

    const minLen = Math.min(sa.length, sb.length);
    if (minLen >= 5 && pa[0] && pa[0] === pb[0]) {
        const d = levenshtein(sa, sb, 2);
        if (minLen >= 8 ? d <= 2 : d <= 1) return true;
        const dp = levenshtein(pa, pb, 2);
        if (minLen >= 8 ? dp <= 2 : dp <= 1) return true;
    }
    return false;
}

function correctSingleToken(tok) {
    if (!tok || tok.length <= 2 || /^\d+$/.test(tok)) return tok;
    if (VOCAB_SET.has(tok) || SKIP_CORRECTION.has(tok)) return tok;

    // 1. Coincidencia fonética exacta (con preferencia por igualar singular/plural)
    const ph = spanishPhonetic(tok);
    const phMatches = VOCAB_BY_PHONETIC.get(ph);
    if (phMatches && phMatches.length > 0) {
        if (phMatches.length === 1) return phMatches[0];
        const wantsPlural = tok.endsWith('s');
        const filtered = phMatches.filter(w => w.endsWith('s') === wantsPlural);
        if (filtered.length === 1) return filtered[0];
        return phMatches[0];
    }

    // 2. Probar también con la raíz singular y restaurar plural si procede
    const tokStem = stemSpanish(tok);
    if (tokStem !== tok && tokStem.length >= 3) {
        if (VOCAB_SET.has(tokStem)) return tok;
        const phStem = spanishPhonetic(tokStem);
        const phStemMatches = VOCAB_BY_PHONETIC.get(phStem);
        if (phStemMatches && phStemMatches.length > 0) {
            const base = phStemMatches[0];
            if (tok.endsWith('s') && !base.endsWith('s')) {
                if (base.endsWith('z')) return base.slice(0, -1) + 'ces';
                if (/[nrldjy]$/.test(base)) return base + 'es';
                return base + 's';
            }
            return base;
        }
    }

    // 3. Distancia Levenshtein = 1 única (solo para palabras >= 6 letras para evitar colisiones)
    if (tok.length >= 6) {
        const firstPh = ph[0];
        let bestWord = null;
        let tie = false;
        for (const cand of CHILD_VOCAB) {
            if (cand.length < 5 || Math.abs(cand.length - tok.length) > 1) continue;
            if (spanishPhonetic(cand)[0] !== firstPh) continue;
            const d = levenshtein(tok, cand, 1);
            if (d === 1) {
                if (bestWord && bestWord !== cand) {
                    tie = true;
                    break;
                }
                bestWord = cand;
            }
        }
        if (bestWord && !tie) return bestWord;
    }

    return tok;
}

export function normalizeChildQuery(rawQuery) {
    if (!rawQuery) return '';
    let text = normalizeBase(rawQuery);
    if (!text) return '';

    // Reducir letras estiradas por énfasis infantil (holaaaa -> hola, perrro -> perro)
    text = text.replace(/([a-z])\1{2,}/g, '$1');

    // Expandir abreviaturas típicas de mensajería/niños
    text = text
        .replace(/\b(?:xq|pq|porq|porqe|pork|pk)\b/g, 'por que')
        .replace(/\bx\s+q(?:ue)?\b/g, 'por que')
        .replace(/\b(?:ke|qe|q|k)\b/g, 'que')
        .replace(/\b(?:komo|cmo)\b/g, 'como')
        .replace(/\bkuantos\b/g, 'cuantos')
        .replace(/\bkuantas\b/g, 'cuantas')
        .replace(/\bkuanto\b/g, 'cuanto')
        .replace(/\bkuanta\b/g, 'cuanta')
        .replace(/\bkuales\b/g, 'cuales')
        .replace(/\bkual\b/g, 'cual')
        .replace(/\bkienes\b/g, 'quienes')
        .replace(/\bkien\b/g, 'quien')
        .replace(/\bd\b/g, 'de')
        .replace(/\bx\b(?=\s+que\b)/g, 'por')
        .replace(/^porque\b/g, 'por que')
        .replace(/\s+/g, ' ')
        .trim();

    const tokens = text.split(' ').map(correctSingleToken);
    return tokens.join(' ').replace(/\s+/g, ' ').trim();
}

export function analyzeQuestion(rawQuery) {
    const correctedQuery = normalizeChildQuery(rawQuery);
    const words = correctedQuery ? correctedQuery.split(' ').filter(Boolean) : [];

    // 1. Clasificación de intención priorizada y sin colisiones
    let intent = 'definition';
    if (
        /\bcuantos?\s+(?:anos|tiempo)\s+(?:vive|viven|dura|duran|tiene|tienen)\b/.test(correctedQuery) ||
        /\bcuanto\s+(?:vive|viven|dura|duran)\b/.test(correctedQuery) ||
        /\b(?:esperanza de vida|longevidad|edad de|anos tiene|anos viven?)\b/.test(correctedQuery)
    ) {
        intent = 'lifespan';
    } else if (
        /\bque\s+(?:come|comen|comia|comian|bebe|beben)\b/.test(correctedQuery) ||
        /\bde que se alimenta/.test(correctedQuery) ||
        /\b(?:alimentacion|dieta|comida)\b/.test(correctedQuery)
    ) {
        intent = 'diet';
    } else if (
        /\bdonde\s+(?:vive|viven|habita|habitan|esta|estan|hay|crece|crecen)\b/.test(correctedQuery) ||
        /\bde donde\s+(?:es|son|viene|vienen)\b/.test(correctedQuery) ||
        /\bhabitat\b/.test(correctedQuery)
    ) {
        intent = 'habitat';
    } else if (
        /\bquien\s+(?:invento|inventaron|creo|crearon|descubrio|descubrieron|construyo|fundo|escribio|pinto)\b/.test(correctedQuery) ||
        /\b(?:inventor|descubridor|creador)\b/.test(correctedQuery)
    ) {
        intent = 'inventor';
    } else if (
        /\bcuanto\s+(?:mide|miden|pesa|pesan|corre|corren|vuela|vuelan)\b/.test(correctedQuery) ||
        /\bmas\s+(?:grande|alto|alta|largo|larga|rapido|rapida|veloz|pequeno|pequena|pesado|pesada)\b/.test(correctedQuery) ||
        /\b(?:velocidad|tamano|altura|peso)\b/.test(correctedQuery)
    ) {
        intent = 'size_speed';
    } else if (/\b(?:habitantes?|poblacion|cuanta gente vive|cuantas personas viven)\b/.test(correctedQuery)) {
        intent = 'population';
    } else if (/\bcapital(?:es)?\b/.test(correctedQuery)) {
        intent = 'capital';
    } else if (/\bcuant[oa]s?\b/.test(correctedQuery)) {
        intent = 'quantity';
    } else if (
        /\bde que color\b/.test(correctedQuery) ||
        /\bcambia[n]? de color\b/.test(correctedQuery) ||
        (/\bpor que\b/.test(correctedQuery) && words.some(w => COLOR_WORDS.has(w)))
    ) {
        intent = 'color';
    } else if (/\bpor que\b/.test(correctedQuery)) {
        intent = 'cause_why';
    } else if (
        /\bcomo\b/.test(correctedQuery) ||
        /\b(?:respira|respiran|respirar|duerme|duermen|dormir|flota|flotan|flotar|vuela|vuelan|volar|ronronea|ronronean|funciona|se forma|nace|nacen)\b/.test(correctedQuery)
    ) {
        intent = 'process_how';
    }

    // 2. Reglas gramaticales para extraer sujeto dueño + focusTerms
    const keywords = words.filter(w => !STOP_WORDS.has(w) && w.length > 1);
    let subjects = [];
    let focusTerms = [];

    // Regla A: "cuantos/as [ATRIBUTO] tiene(n)/hay en [SUJETO]"
    const qtyOwnerMatch = correctedQuery.match(
        /\bcuant[oa]s?\s+([a-z0-9\s]+?)\s+(?:tiene|tienen|hay\s+en|existen\s+en|lleva|llevan)\s+(?:el|la|los|las|un|una|unos|unas)?\s*([a-z0-9\s]+)$/
    );
    if (qtyOwnerMatch) {
        const attrWords = qtyOwnerMatch[1].split(' ').filter(w => !STOP_WORDS.has(w) && w.length > 1);
        const ownerWords = qtyOwnerMatch[2].split(' ').filter(w => !STOP_WORDS.has(w) && !QUESTION_VERBS.has(w) && w.length > 1);
        if (ownerWords.length > 0 && attrWords.length > 0) {
            subjects = ownerWords;
            focusTerms = attrWords;
        }
    }

    // Regla A2: "habitantes/poblacion/capital/bandera de [SUJETO]"
    if (subjects.length === 0) {
        const attrOfMatch = correctedQuery.match(
            /\b(habitantes?|poblacion|capital(?:es)?|banderas?|moneda|idiomas?)\s+(?:de|del|en)\s+(?:el|la|los|las|un|una)?\s*([a-z0-9\s]+)$/
        );
        if (attrOfMatch) {
            const targetWords = attrOfMatch[2].split(' ').filter(w => !STOP_WORDS.has(w) && !QUESTION_VERBS.has(w) && w.length > 1);
            if (targetWords.length > 0) {
                subjects = targetWords;
                focusTerms = [attrOfMatch[1]];
            }
        }
    }

    // Regla B: "quien invento/descubrio [SUJETO]"
    if (subjects.length === 0 && intent === 'inventor') {
        const invMatch = correctedQuery.match(
            /\b(invento|inventaron|creo|crearon|descubrio|descubrieron|construyo|fundo|escribio|pinto)\s+(?:el|la|los|las|un|una|unos|unas)?\s*([a-z0-9\s]+)$/
        );
        if (invMatch) {
            const targetWords = invMatch[2].split(' ').filter(w => !STOP_WORDS.has(w) && !QUESTION_VERBS.has(w) && w.length > 1);
            if (targetWords.length > 0) {
                subjects = targetWords;
                focusTerms = [invMatch[1]];
            }
        }
    }

    // Regla C: "por que [SUJETO] es/son [ATRIBUTO]"
    if (subjects.length === 0 && (intent === 'cause_why' || intent === 'color')) {
        const whyAttrMatch = correctedQuery.match(
            /\bpor que\s+(?:el|la|los|las|un|una|unos|unas)?\s*([a-z0-9\s]+?)\s+(?:es|son|esta|estan|se\s+ve|se\s+ven|cambia|cambian)\s+(?:de\s+)?([a-z0-9\s]+)$/
        );
        if (whyAttrMatch) {
            const sWords = whyAttrMatch[1].split(' ').filter(w => !STOP_WORDS.has(w) && !QUESTION_VERBS.has(w) && w.length > 1);
            const fWords = whyAttrMatch[2].split(' ').filter(w => !STOP_WORDS.has(w) && w.length > 1);
            if (sWords.length > 0) {
                subjects = sWords;
                focusTerms = fWords;
            }
        }
    }

    // Regla general: filtrar STOP_WORDS, QUESTION_VERBS y MODIFIER_WORDS para aislar sujeto
    if (subjects.length === 0) {
        const filtered = keywords.filter(w => !QUESTION_VERBS.has(w) && !MODIFIER_WORDS.has(w));
        subjects = filtered.length > 0 ? filtered : keywords.filter(w => !QUESTION_VERBS.has(w));
        if (subjects.length === 0) subjects = keywords;
    }

    if (focusTerms.length === 0) {
        const subjectSet = new Set(subjects);
        focusTerms = keywords.filter(w => !subjectSet.has(w));
    }

    const subjectQuery = subjects.join(' ').trim() || correctedQuery;
    const searchQuery = [...subjects, ...focusTerms.filter(f => !subjects.includes(f))].join(' ').trim() || subjectQuery;

    return {
        rawQuery,
        correctedQuery,
        intent,
        keywords,
        subjects,
        focusTerms,
        subjectQuery,
        searchQuery
    };
}

const RELATIONAL_ATTRS = new Set([
    'habitante', 'habitantes', 'poblacion', 'demografia', 'capital', 'capitales',
    'bandera', 'banderas', 'moneda', 'idioma', 'idiomas', 'tamano', 'peso', 'altura',
    'edad', 'velocidad', 'color', 'colores', 'dieta', 'comida', 'alimentacion',
    'habitat', 'longevidad', 'personas', 'gente'
]);

const CLARIFICATION_MSG = '¡Gloop! ¿De qué país, animal o tema quieres saber eso? Dime el nombre (por ejemplo: «cuántos habitantes tiene España» o «qué comen los perros»).';

export function resolveFollowUpQuery(rawQuery, lastContext = null) {
    if (!rawQuery || !rawQuery.trim()) {
        return { effectiveQuery: rawQuery, isFollowUp: false, needsClarification: false };
    }
    const corrected = normalizeChildQuery(rawQuery);
    const startsWithY = /^y\s+/.test(corrected);
    const stripped = startsWithY ? corrected.replace(/^y\s+/, '').trim() : corrected;
    const strippedWords = stripped.split(/\s+/).filter(Boolean);

    // Extraer posibles sujetos reales que NO sean stop words, verbos, posesivos ni atributos relacionales
    const realSubjectWords = strippedWords.filter(w =>
        w.length > 1 &&
        !STOP_WORDS.has(w) &&
        !QUESTION_VERBS.has(w) &&
        !MODIFIER_WORDS.has(w) &&
        !RELATIONAL_ATTRS.has(w)
    );

    const hasRelationalOrAction = strippedWords.some(w =>
        RELATIONAL_ATTRS.has(w) ||
        QUESTION_VERBS.has(w) ||
        w === 'color' || w === 'edad' || w === 'anos' || w === 'mide' || w === 'pesa'
    );

    // Evitar confundir saludos o frases generales con preguntas de seguimiento
    const isGreeting = /^(?:hola|buenos dias|buenas tardes|buenas noches|adios|gracias|hasta luego|como estas|quien eres|que tal)\b/.test(stripped);

    const isIncomplete = !isGreeting && hasRelationalOrAction && realSubjectWords.length === 0;
    const isExplicitFollowUp = startsWithY && !isGreeting && realSubjectWords.length === 0;

    if (!isIncomplete && !isExplicitFollowUp) {
        return { effectiveQuery: rawQuery, isFollowUp: false, needsClarification: false };
    }

    const subj = (lastContext && lastContext.subject) ? String(lastContext.subject).trim() : '';
    if (!subj) {
        return {
            effectiveQuery: rawQuery,
            isFollowUp: false,
            needsClarification: true,
            clarificationText: CLARIFICATION_MSG
        };
    }

    const cleanRem = stripped.replace(/\b(?:su|sus)\b/g, ' ').replace(/\s+/g, ' ').trim();
    let combined;
    if (/\b(?:habitantes?|poblacion|demografia)\b/.test(cleanRem)) {
        combined = `cuantos habitantes tiene ${subj}`;
    } else if (/\bcapital(?:es)?\b/.test(cleanRem)) {
        combined = `cual es la capital de ${subj}`;
    } else if (/\bbanderas?\b/.test(cleanRem)) {
        combined = `bandera de ${subj}`;
    } else if (/\bcolor(?:es)?\b/.test(cleanRem)) {
        combined = `de que color es ${subj}`;
    } else if (/\b(?:come|comen|dieta|comida|alimenta|alimentan)\b/.test(cleanRem)) {
        combined = `que comen ${subj}`;
    } else if (/\b(?:donde.*viv|habitat)\b/.test(cleanRem)) {
        combined = `donde viven ${subj}`;
    } else if (/\b(?:cuanto.*viv|edad|anos|longevidad)\b/.test(cleanRem)) {
        combined = `cuanto vive ${subj}`;
    } else if (/\b(?:mide|miden|altura|tamano)\b/.test(cleanRem)) {
        combined = `cuanto mide ${subj}`;
    } else if (/\b(?:pesa|pesan|peso)\b/.test(cleanRem)) {
        combined = `cuanto pesa ${subj}`;
    } else {
        combined = `${cleanRem} ${subj}`.trim();
    }

    return {
        effectiveQuery: combined,
        isFollowUp: true,
        needsClarification: false,
        inheritedSubject: subj
    };
}
