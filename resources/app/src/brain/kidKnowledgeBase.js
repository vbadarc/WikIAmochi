/**
 * kidKnowledgeBase.js - Base de conocimiento pedagógica curada con imágenes locales ligeras (.webp)
 */

import { normalizeChildQuery } from './textNormalizer.js';

export const KID_CURATED_ANSWERS = [
    {
        patterns: [
            /^(?:¡?hola!?|hola\s+gloop|buenos\s+d[ií]as|buenas\s+tardes|buenas\s+noches|qu[eé]\s+tal|hey|saludos)(?:\s+gloop|\s+amigo|\s+amiguito)?$/i,
            /^hola$/i,
            /^hola\s+/i
        ],
        title: "¡Hola, amigo!",
        answer: "¡Hola! ¡Qué alegría verte por aquí! Soy Gloop, tu amigo de gelatina saltarina. ¿Qué curiosidad o misterio del mundo quieres que descubramos juntos hoy? ¡Pregúntame sobre el espacio, los dinosaurios, animales o lo que tú quieras!",
        imagePath: null,
        imageCaption: null,
        mood: "happy"
    },
    {
        patterns: [
            /^(?:qui[eé]n\s+eres|c[oó]mo\s+te\s+llamas|qu[eé]\s+eres|cu[aá]l\s+es\s+tu\s+nombre)(?:\s+gloop)?$/i,
            /qui[eé]n\s+es\s+gloop/i
        ],
        title: "Soy Gloop",
        answer: "¡Soy Gloop! Una criatura mágica de gelatina inteligente. Me encanta rebotar por la pantalla, investigar en la gran enciclopedia infantil y ayudarte a descubrir cosas asombrosas del universo. ¡Tócame, hazme cosquillas o pregúntame lo que quieras!",
        imagePath: null,
        imageCaption: null,
        mood: "happy"
    },
    {
        patterns: [
            /^(?:c[oó]mo\s+est[aá]s|qu[eé]\s+tal\s+est[aá]s|est[aá]s\s+bien)(?:\s+gloop)?$/i,
            /c[oó]mo\s+te\s+sientes/i
        ],
        title: "¿Cómo estás?",
        answer: "¡Estoy súper contento y lleno de energía! Mis burbujas de gelatina no paran de saltar de la emoción. ¿Y tú, qué gran aventura quieres explorar conmigo hoy?",
        imagePath: null,
        imageCaption: null,
        mood: "happy"
    },
    {
        patterns: [
            /^(?:muchas\s+)?gracias(?:\s+gloop)?$/i,
            /^(?:eres\s+genial|te\s+quiero|me\s+caes\s+bien|te\s+amo)(?:\s+gloop)?$/i
        ],
        title: "¡De nada, explorador!",
        answer: "¡De nada, amiguito! ¡Tú sí que eres genial y un gran explorador! Me encanta acompañarte y aprender contigo todos los días.",
        imagePath: null,
        imageCaption: null,
        mood: "happy"
    },
    {
        patterns: [
            /^(?:adi[oó]s|hasta\s+luego|chao|hasta\s+ma[nñ]ana|nos\s+vemos)(?:\s+gloop)?$/i
        ],
        title: "¡Hasta luego!",
        answer: "¡Hasta luego, amiguito! Me quedaré descansando y soñando con nuevas aventuras. ¡Vuelve pronto a jugar y aprender!",
        imagePath: null,
        imageCaption: null,
        mood: "sleepy"
    },
    {
        patterns: [
            /cu[aá]ntos a[nñ]os tiene la tierra/i,
            /edad de la tierra/i,
            /cu[aá]ndo naci[oó] la tierra/i,
            /qu[eé] edad tiene el planeta/i
        ],
        title: "La Edad del Planeta Tierra",
        answer: "¡La Tierra tiene aproximadamente cuatro mil quinientos millones de años! Es súper, súper viejita, ¡muchísimo más antigua que los dinosaurios! Pero gracias al agua, al aire y al calor del Sol, sigue llena de vida como un hermoso hogar para todos nosotros.",
        imagePath: "./src/assets/img/Earth_Western_Hemisphere.webp",
        imageCaption: "Nuestro hermoso planeta Tierra visto desde el espacio",
        mood: "amazed"
    },
    {
        patterns: [
            /por qu[eé] el cielo es azul/i,
            /color del cielo/i,
            /por qu[eé] vemos el cielo azul/i
        ],
        title: "¿Por qué el cielo es azul?",
        answer: "¡Es por la luz del Sol y el aire! La luz del Sol parece blanca, pero en realidad tiene todos los colores del arcoíris. Cuando esa luz choca con los gases de nuestra atmósfera, el color azul viaja en ondas pequeñitas y rebota en todas direcciones, ¡por eso vemos todo el cielo de un azul brillante!",
        imagePath: "./src/assets/img/Celestia_sun.webp",
        imageCaption: "La brillante luz del Sol ilumina el aire de la Tierra",
        mood: "happy"
    },
    {
        patterns: [
            /qu[eé] es plut[oó]n/i,
            /^plut[oó]n$/i,
            /planeta.*plut[oó]n/i,
            /plut[oó]n.*planeta/i
        ],
        title: "¿Qué es Plutón?",
        answer: "¡Plutón es un pequeño planeta enano helado que vive muy lejos del Sol, en el cinturón de Kuiper! Antes se consideraba el noveno planeta, pero como es más pequeño que nuestra Luna, los astrónomos lo clasificaron como planeta enano. ¡Incluso tiene una gran llanura de hielo con forma de corazón!",
        imagePath: "./src/assets/img/pluton.webp",
        imageCaption: "Plutón y sus lunas en el frío espacio exterior",
        mood: "amazed"
    },
    {
        patterns: [
            /peces?.*respir/i,
            /respir.*peces?/i,
            /branquias?/i,
            /peces?.*fuera del agua/i
        ],
        title: "¿Cómo respiran los peces?",
        answer: "¡Los peces no tienen pulmones como nosotros, sino branquias! Sus branquias son como unas láminas finitas muy especiales que filtran el oxígeno disuelto dentro del agua. Fuera del agua, esas láminas se pegan unas con otras y se secan, ¡por eso no pueden atrapar el oxígeno del aire!",
        imagePath: "./src/assets/img/pez.webp",
        imageCaption: "Los peces respiran bajo el agua usando sus branquias",
        mood: "curious"
    },
    {
        patterns: [
            /gatos?.*ronrone/i,
            /ronrone.*gatos?/i,
            /por qu[eé] ronrone/i
        ],
        title: "¿Por qué los gatos ronronean?",
        answer: "¡Los gatos ronronean haciendo vibrar suavemente los músculos de su garganta y laringe al respirar! Casi siempre lo hacen cuando están súper felices, tranquilos y recibiendo mimos, ¡pero también para calmarse si están nerviosos o para avisar que quieren cariño!",
        imagePath: "./src/assets/img/gato.webp",
        imageCaption: "El ronroneo de los gatos es un sonido suave y relajante",
        mood: "happy"
    },
    {
        patterns: [
            /barcos?.*flotan/i,
            /flotan.*barcos?/i,
            /por qu[eé] flota un barco/i
        ],
        title: "¿Por qué los barcos flotan?",
        answer: "¡Aunque sean gigantes y de metal, los barcos flotan porque su interior está lleno de aire y tienen forma de cuenco! Eso hace que pesen menos que toda el agua que empujan hacia los lados (el principio de Arquímedes). ¡Así el agua los sostiene hacia arriba como si fuera un flotador gigante!",
        imagePath: "./src/assets/img/barco.webp",
        imageCaption: "Los barcos flotan gracias al aire de su interior y a la fuerza del agua",
        mood: "amazed"
    },
    {
        patterns: [
            /abejas?.*miel/i,
            /miel.*abejas?/i,
            /c[oó]mo (?:se )?hace(?:n)? la miel/i
        ],
        title: "¿Cómo hacen la miel las abejas?",
        answer: "¡Las abejas visitan cientos de flores para beber su néctar dulce y lo guardan en un estómago especial! Al volver a la colmena, lo pasan a otras abejas obreras, lo guardan en las celdillas de cera y baten sus alitas muy rápido para secar el agua hasta convertirlo en deliciosa miel dorada.",
        imagePath: "./src/assets/img/abeja.webp",
        imageCaption: "Una abeja recolectando néctar y polen de una flor",
        mood: "happy"
    },
    {
        patterns: [
            /por qu[eé] llueve/i,
            /c[oó]mo se forma la lluvia/i
        ],
        title: "¿Por qué llueve?",
        answer: "¡El Sol calienta el agua de los mares, ríos y lagos y la convierte en vapor invisible que sube al cielo! Allí arriba hace frío y el vapor se junta en gotitas formando nubes. Cuando esas gotitas se vuelven muy grandes y pesadas, ¡la gravedad las hace caer como lluvia!",
        imagePath: "./src/assets/img/lluvia.webp",
        imageCaption: "Las gotas de lluvia caen cuando las nubes se llenan de agua",
        mood: "curious"
    },
    {
        patterns: [
            /por qu[eé] bosteza/i
        ],
        title: "¿Por qué bostezamos?",
        answer: "¡Bostezamos sobre todo cuando tenemos sueño, estamos aburridos o necesitamos espabilarnos! Al abrir grande la boca entra una bocanada profunda de aire fresco que ayuda a refrescar el cerebro y relajarnos. ¡Y además es súper contagioso: si ves a alguien bostezar, te dan ganas de hacerlo tú también!",
        imagePath: null,
        imageCaption: null,
        mood: "sleepy"
    },
    {
        patterns: [
            /volc[aá]n.*m[aá]s grande/i,
            /cu[aá]ntos volcanes/i
        ],
        title: "Los Volcanes de la Tierra",
        answer: "¡El volcán activo más grande de la Tierra es el Mauna Loa, en Hawái, aunque gran parte está escondida bajo el océano! Y bajo el agua existe otro coloso llamado Macizo Tamu. En todo nuestro planeta hay alrededor de 1.500 volcanes activos que pueden entrar en erupción.",
        imagePath: "./src/assets/img/volcan.webp",
        imageCaption: "Los volcanes expulsan lava, gases y ceniza desde el interior de la Tierra",
        mood: "amazed"
    },
    {
        patterns: [
            /por qu[eé] brilla la luna/i,
            /fases de la luna/i
        ],
        title: "La Luz y Fases de la Luna",
        answer: "¡La Luna no tiene luz propia como el Sol! Brilla de noche porque actúa como un enorme espejo que refleja la luz del Sol. Mientras da vueltas alrededor de la Tierra, vemos iluminadas distintas partes de su cara: ¡esas son sus fases, como luna llena, creciente, menguante y nueva!",
        imagePath: "./src/assets/img/luna.webp",
        imageCaption: "La Luna refleja la luz del Sol y cambia de fase cada mes",
        mood: "amazed"
    },
    {
        patterns: [
            /de qu[eé] est[aá]n hechas las nubes/i,
            /a qu[eé] huele una nube/i
        ],
        title: "¿De qué están hechas las nubes?",
        answer: "¡Las nubes no son de algodón, sino de millones de gotitas diminutas de agua y cristales de hielo flotando en el aire! Y en realidad las nubes no huelen a nada porque son agua pura; el olor rico a tierra mojada que notamos cuando llueve viene del suelo y se llama petricor.",
        imagePath: "./src/assets/img/nube.webp",
        imageCaption: "Las nubes están formadas por diminutas gotas de agua y cristales de hielo",
        mood: "happy"
    },
    {
        patterns: [
            /animal m[aá]s r[aá]pido/i
        ],
        title: "El Animal Más Rápido",
        answer: "¡En tierra firme, el campeón de la velocidad es el guepardo, que puede correr hasta unos 100 kilómetros por hora en carreras cortas! En el cielo, el halcón peregrino lo supera cayendo en picado a más de 300 kilómetros por hora, ¡más rápido que muchos coches de carreras!",
        imagePath: "./src/assets/img/guepardo.webp",
        imageCaption: "El guepardo es el animal terrestre más rápido del planeta",
        mood: "amazed"
    },
    {
        patterns: [
            /por qu[eé] se extinguieron los dinosaurios/i,
            /qu[eé] pas[oó] con los dinosaurios/i,
            /c[oó]mo murieron los dinosaurios/i,
            /dinosauria/i,
            /dinosaurio/i
        ],
        title: "La Gran Aventura de los Dinosaurios",
        answer: "Hace 66 millones de años, un asteroide gigantesco cayó en lo que hoy es México. Levantó tanto polvo que tapó la luz del Sol durante mucho tiempo, hizo mucho frío y las plantas no pudieron crecer. ¡Pero algunos pequeños dinosaurios con plumas sobrevivieron y evolucionaron hasta convertirse en las aves que hoy vemos volar!",
        imagePath: "./src/assets/img/Various_dinosaurs002.webp",
        imageCaption: "Diferentes tipos de dinosaurios que habitaron la Tierra",
        mood: "curious"
    },
    {
        patterns: [
            /triceratops/i
        ],
        title: "El Fabuloso Triceratops",
        answer: "¡El Triceratops tenía tres cuernos enormes y un escudo en su cabeza para protegerse del feroz Tiranosaurio Rex! Aunque parecía muy fiero con sus cuernos, ¡era un pacífico dinosaurio herbívoro que solo comía plantas y hojas!",
        imagePath: "./src/assets/img/Triceratops_BW.webp",
        imageCaption: "Ilustración de un Triceratops con sus tres cuernos",
        mood: "amazed"
    },
    {
        patterns: [
            /cu[aá]ntos planetas hay/i,
            /planetas del sistema solar/i,
            /cu[aá]les son los planetas/i,
            /sistema solar/i
        ],
        title: "El Sistema Solar",
        answer: "En nuestro Sistema Solar hay 8 planetas vecinos: Mercurio, Venus, nuestra amada Tierra, Marte el planeta rojo, Júpiter el gigante, Saturno con sus hermosos anillos, Urano y Neptuno. ¡Y también planetitas enanos muy tiernos como Plutón!",
        imagePath: "./src/assets/img/Earth_Western_Hemisphere.webp",
        imageCaption: "La Tierra y sus planetas vecinos en el Sistema Solar",
        mood: "amazed"
    },
    {
        patterns: [
            /octavo planeta/i,
            /cu[aá]l es el [uú]ltimo planeta/i,
            /planeta n[uú]mero 8/i
        ],
        title: "Neptuno, el Octavo Planeta",
        answer: "¡El octavo planeta de nuestro Sistema Solar es Neptuno! Es el planeta más lejano al Sol, un gigante de hielo de un hermoso color azul brillante con vientos súper veloces y temperaturas muy heladas.",
        imagePath: "./src/assets/img/Earth_Western_Hemisphere.webp",
        imageCaption: "Neptuno, el octavo planeta del Sistema Solar",
        mood: "amazed"
    },
    {
        patterns: [
            /bandera de jap[oó]n/i,
            /c[oó]mo es la bandera de jap[oó]n/i
        ],
        title: "La Bandera de Japón",
        answer: "¡La bandera de Japón se llama Hinomaru! Es muy bonita y elegante: tiene un fondo blanco con un gran círculo de color rojo brillante justo en el centro, el cual representa al Sol naciente.",
        imagePath: "./src/assets/img/Flag_of_Japan.webp",
        imageCaption: "Bandera oficial de Japón (Hinomaru, el Sol naciente)",
        mood: "happy"
    },
    {
        patterns: [
            /bandera de espa[nñ]a/i,
            /c[oó]mo es la bandera de espa[nñ]a/i
        ],
        title: "La Bandera de España",
        answer: "¡La bandera de España se conoce como la Rojigualda! Tiene tres franjas horizontales: dos rojas en los extremos y una amarilla en el centro que es el doble de ancha, decorada con el escudo oficial de España.",
        imagePath: "./src/assets/img/Flag_of_Spain.webp",
        imageCaption: "Bandera oficial de España",
        mood: "happy"
    },
    {
        patterns: [
            /bandera de m[eé]xico/i,
            /c[oó]mo es la bandera de m[eé]xico/i
        ],
        title: "La Bandera de México",
        answer: "¡La bandera de México tiene tres hermosos colores: verde de esperanza, blanco de unidad y rojo de alegría! En el centro lleva un águila real sobre un nopal devorando una serpiente, ¡un símbolo legendario fascinante!",
        imagePath: "./src/assets/img/Flag_of_Mexico.webp",
        imageCaption: "Bandera oficial de México con el águila real",
        mood: "amazed"
    },
    {
        patterns: [
            /bandera de argentina/i,
            /c[oó]mo es la bandera de argentina/i
        ],
        title: "La Bandera de Argentina",
        answer: "¡La bandera de Argentina tiene los hermosos colores del cielo y las nubes: celeste y blanco! Justo en el centro brilla el Sol de Mayo con una carita dorada y 32 rayos que representan la libertad.",
        imagePath: "./src/assets/img/Flag_of_Argentina.webp",
        imageCaption: "Bandera oficial de Argentina con el Sol de Mayo",
        mood: "happy"
    },
    {
        patterns: [
            /bandera de colombia/i,
            /c[oó]mo es la bandera de colombia/i
        ],
        title: "La Bandera de Colombia",
        answer: "¡La bandera de Colombia tiene tres alegres colores: amarillo que representa sus riquezas y el Sol, azul de sus dos océanos y cielo, y rojo por la fuerza y el amor de su gente!",
        imagePath: "./src/assets/img/Flag_of_Colombia.webp",
        imageCaption: "Bandera oficial de Colombia",
        mood: "happy"
    },
    {
        patterns: [
            /bandera de chile/i,
            /c[oó]mo es la bandera de chile/i
        ],
        title: "La Bandera de Chile",
        answer: "¡La bandera de Chile se llama la Estrella Solitaria! Tiene dos franjas, azul y blanca arriba con una estrella blanca de cinco puntas, y una franja roja brillante abajo que representa la fuerza y el valor.",
        imagePath: "./src/assets/img/Flag_of_Chile.webp",
        imageCaption: "Bandera oficial de Chile",
        mood: "happy"
    },
    {
        patterns: [
            /bandera de per[uú]/i,
            /c[oó]mo es la bandera de per[uú]/i
        ],
        title: "La Bandera del Perú",
        answer: "¡La bandera del Perú tiene tres franjas verticales: dos rojas en los laterales y una blanca en el centro! Representa la paz, la pureza y el corazón de su gran historia andina.",
        imagePath: "./src/assets/img/War_flag_of_Peru.webp",
        imageCaption: "Bandera oficial del Perú",
        mood: "happy"
    },
    {
        patterns: [
            /bandera de francia/i,
            /c[oó]mo es la bandera de francia/i
        ],
        title: "La Bandera de Francia",
        answer: "¡La bandera de Francia es la famosa Tricolor! Está formada por tres franjas verticales iguales de color azul, blanco y rojo, que representan la libertad, la igualdad y la fraternidad entre amigos.",
        imagePath: "./src/assets/img/Flag_of_France.webp",
        imageCaption: "Bandera oficial de Francia",
        mood: "happy"
    },
    {
        patterns: [
            /bandera de italia/i,
            /c[oó]mo es la bandera de italia/i
        ],
        title: "La Bandera de Italia",
        answer: "¡La bandera de Italia tiene tres franjas verticales: verde como sus hermosos campos, blanco como la nieve de los Alpes y rojo por el entusiasmo de su gente!",
        imagePath: "./src/assets/img/Flag_of_Italy.webp",
        imageCaption: "Bandera oficial de Italia",
        mood: "happy"
    },
    {
        patterns: [
            /bandera de brasil/i,
            /c[oó]mo es la bandera de brasil/i
        ],
        title: "La Bandera de Brasil",
        answer: "¡La bandera de Brasil es una de las más vistosas del mundo! Tiene fondo verde de la selva amazónica, un gran rombo amarillo de su alegría y un círculo azul con constelaciones de estrellas que representan sus estados.",
        imagePath: "./src/assets/img/Flag_of_Brazil.webp",
        imageCaption: "Bandera oficial de Brasil",
        mood: "amazed"
    },
    {
        patterns: [
            /bandera de estados unidos/i,
            /bandera de eeuu/i,
            /c[oó]mo es la bandera de estados unidos/i
        ],
        title: "La Bandera de Estados Unidos",
        answer: "¡La bandera de Estados Unidos tiene 50 estrellas blancas que representan sus 50 estados, y 13 franjas rojas y blancas por sus primeras colonias! Se la conoce con cariño como las Barras y Estrellas.",
        imagePath: "./src/assets/img/Flag_of_the_United_States.webp",
        imageCaption: "Bandera oficial de Estados Unidos",
        mood: "happy"
    },
    {
        patterns: [
            /todas las banderas/i,
            /banderas del mundo/i,
            /ver banderas/i
        ],
        title: "Las Banderas del Mundo",
        answer: "¡En nuestro planeta hay casi 200 países y cada uno tiene su propia bandera llena de color e historia! Pregúntame por la bandera de cualquier país (como Japón, España, México, Argentina, Francia, Colombia, Chile, Perú o Brasil) y te mostraré su bandera oficial.",
        imagePath: "./src/assets/img/Flag_of_Spain.webp",
        imageCaption: "Banderas que representan a los países del mundo",
        mood: "curious"
    },
    {
        patterns: [
            /por qu[eé] brillan las estrellas/i,
            /qu[eé] son las estrellas/i
        ],
        title: "El Brillo de las Estrellas",
        answer: "¡Las estrellas son como gigantescas fogatas en el espacio! Son enormes esferas de gas muy caliente que producen su propia luz y energía, igual que nuestro amigo el Sol. ¡Están tan lejos que de noche las vemos titilar como lucecitas mágicas!",
        imagePath: "./src/assets/img/Celestia_sun.webp",
        imageCaption: "El Sol es la estrella más cercana a nosotros",
        mood: "happy"
    },
    {
        patterns: [
            /por qu[eé] el mar es salado/i,
            /agua del mar salada/i,
            /mar.*salado/i,
            /sal.*mar/i
        ],
        title: "¿Por qué el mar es salado?",
        answer: "¡Porque los ríos llevan poquitas sales minerales desde las rocas y la tierra hasta el océano durante millones de años! Cuando el Sol evapora el agua del mar para formar nubes, la sal se queda abajo porque no se evapora. ¡Por eso los mares son salados!",
        imagePath: null,
        imageCaption: null,
        mood: "amazed"
    },
    {
        patterns: [
            /por qu[eé] tenemos hipo/i,
            /qu[eé] es el hipo/i,
            /por qu[eé] da hipo/i
        ],
        title: "¿Por qué tenemos hipo?",
        answer: "¡El hipo ocurre cuando el diafragma —un músculo que tenemos debajo de los pulmones para respirar— da un pequeño saltito de sorpresa! A veces pasa si comemos o bebemos muy rápido o si tragamos aire. Ese saltito hace que el aire entre de golpe y cierre las cuerdas vocales haciendo el divertido sonido «¡hip!».",
        imagePath: null,
        imageCaption: null,
        mood: "curious"
    },
    {
        patterns: [
            /c[oó]mo vuelan los aviones/i,
            /por qu[eé] vuelan los aviones/i,
            /c[oó]mo vuela un avi[oó]n/i
        ],
        title: "¿Cómo vuelan los aviones?",
        answer: "¡Gracias a la forma especial de sus alas y a la fuerza de sus motores! Los motores empujan al avión muy rápido hacia delante y el aire pasa por sus alas curvas generando una fuerza hacia arriba llamada sustentación. ¡Cuando esa fuerza es mayor que el peso del avión, despega y vuela por las nubes!",
        imagePath: null,
        imageCaption: null,
        mood: "amazed"
    },
    {
        patterns: [
            /cu[aá]ntos huesos tiene el cuerpo humano/i,
            /cu[aá]ntos huesos tenemos/i,
            /huesos.*cuerpo humano/i
        ],
        title: "¿Cuántos huesos tiene el cuerpo humano?",
        answer: "¡Una persona adulta tiene 206 huesos que forman su esqueleto! Lo más curioso es que cuando nacemos somos aún más «huesudos»: ¡los bebés tienen unos 300 huesos pequeñitos que, al crecer, se van uniendo poco a poco hasta quedarse en 206!",
        imagePath: null,
        imageCaption: null,
        mood: "amazed"
    }
];

export function findCuratedAnswer(query) {
    if (!query) return null;
    const raw = query.trim();
    const corrected = normalizeChildQuery(raw);
    for (const item of KID_CURATED_ANSWERS) {
        for (const pattern of item.patterns) {
            if (pattern.test(raw) || (corrected && pattern.test(corrected))) {
                return item;
            }
        }
    }
    return null;
}
