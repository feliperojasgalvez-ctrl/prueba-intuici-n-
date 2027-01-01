// Los doce signos, desde Aries. Cada uno se une a un arcano mayor por la correspondencia tradicional.
// arcano: número · sol: lectura del signo · asc: lectura como ascendente.
const SIGNOS = [
  {
    nombre: 'Aries',
    arcano: 4,
    carta: 'El Emperador',
    fechas: '21 de marzo al 19 de abril',
    datos: 'Fuego · Cardinal · Regente: Marte',
    claves: 'Impulso · Valor · Iniciativa',
    union:
      'El trono de El Emperador lleva cabezas de carnero, el símbolo de Aries. La carta toma tu impulso y le da un territorio: la energía que empieza también puede construir.',
    sol: [
      'Te enciende comenzar. Actúas antes de que otras personas terminen de pensarlo, dices lo que sientes y te recuperas pronto de los golpes. Necesitas un reto para sentir que avanzas.',
      'Amas con franqueza y te aburre la indiferencia. Te hace bien alguien con carácter propio. Escuchar hasta el final antes de responder evita muchas discusiones.',
      'Brillas al abrir camino, competir y decidir bajo presión. Busca apoyo para lo que pide constancia, porque a veces la emoción se apaga antes de la meta.',
      'La prisa y el enojo rápido. No todo es una batalla, y ceder a tiempo no te quita fuerza.',
    ],
    asc: [
      'Entras en los lugares con energía y se nota. La gente te percibe como una persona directa, valiente y algo impaciente, incluso cuando por dentro dudas.',
      'Tu camino es aprender a empezar por ti, sin esperar permiso. Con el tiempo, esa fuerza gana dirección y se vuelve liderazgo.',
    ],
    consejo:
      'Antes de un sí o un no importante, da una vuelta a la manzana. Si al volver piensas lo mismo, adelante.',
    frase: 'Mi impulso construye cuando le doy dirección.',
  },
  {
    nombre: 'Tauro',
    arcano: 5,
    carta: 'El Sumo Sacerdote',
    fechas: '20 de abril al 20 de mayo',
    datos: 'Tierra · Fijo · Regente: Venus',
    claves: 'Calma · Constancia · Placer',
    union:
      'El Sumo Sacerdote conserva lo que vale la pena y lo transmite con paciencia. Tauro comparte esa lealtad a lo que ha demostrado ser firme.',
    sol: [
      'Construyes despacio y para que dure. Disfrutas de lo que se toca, se huele y se saborea, y das tranquilidad a quienes te rodean. Tu palabra pesa porque no la regalas.',
      'Quieres con presencia, comida, abrazos y hechos. Necesitas confianza antes de abrirte. Cuida que la seguridad no se convierta en posesión.',
      'Destacas en lo que pide paciencia, buen gusto y manejo de recursos. Avanzas mejor con un plan estable que con cambios de último minuto.',
      'La terquedad y la comodidad. A veces defiendes una costumbre que ya no te sirve solo porque la conoces.',
    ],
    asc: [
      'Transmites serenidad. La gente siente que puede apoyarse en ti y suele notar tu voz, tu estilo o tu manera pausada de moverte.',
      'Tu camino es confiar en tu propio valor y en tu ritmo. Aprendes a soltar lo que ya dio todo lo que podía dar.',
    ],
    consejo: 'Cambia una costumbre pequeña esta semana, como el camino a casa, y observa qué descubres.',
    frase: 'Avanzo a mi ritmo y construyo lo que perdura.',
  },
  {
    nombre: 'Géminis',
    arcano: 6,
    carta: 'Los Enamorados',
    fechas: '21 de mayo al 20 de junio',
    datos: 'Aire · Mutable · Regente: Mercurio',
    claves: 'Curiosidad · Palabra · Movimiento',
    union:
      'Los Enamorados muestran dos figuras y una elección. Géminis, el signo de los gemelos, vive ese diálogo entre dos voces que buscan entenderse.',
    sol: [
      'Tu mente salta de una idea a otra y encuentra conexiones inesperadas. Te gusta conversar, aprender y cambiar de ambiente. Puedes ver dos lados de casi todo.',
      'Te enamora la conversación. Necesitas humor, libertad y novedad. Decir también lo que te duele, y no solo lo ingenioso, acerca de verdad.',
      'Te va bien escribir, enseñar, vender, comunicar y mezclar tareas. Una lista corta de prioridades te ayudará a terminar más de lo que empiezas.',
      'La dispersión. Abrir diez puertas puede ser una forma elegante de no cruzar ninguna.',
    ],
    asc: [
      'Pareces una persona ágil, cercana y joven de espíritu, tengas la edad que tengas. Rompes el hielo con facilidad y haces preguntas que nadie más hace.',
      'Tu camino es usar la palabra para unir. Aprendes a escuchar tanto como hablas y a profundizar en lo que de verdad te interesa.',
    ],
    consejo: 'Elige un tema y quédate con él siete días. Solo uno.',
    frase: 'Mi curiosidad abre puertas y yo elijo cuál cruzar.',
  },
  {
    nombre: 'Cáncer',
    arcano: 7,
    carta: 'El Carro',
    fechas: '21 de junio al 22 de julio',
    datos: 'Agua · Cardinal · Regente: la Luna',
    claves: 'Cuidado · Memoria · Protección',
    union:
      'El guerrero de El Carro lleva una armadura, como el cangrejo su caparazón. Cáncer avanza así: con el corazón protegido y una meta clara.',
    sol: [
      'Sientes el ambiente antes de que alguien hable. Cuidas a tu gente con una fidelidad enorme y guardas recuerdos como tesoros. Detrás de tu reserva hay mucha fuerza.',
      'Buscas un hogar en la otra persona. Das muchísimo y esperas que se note. Pide lo que necesitas con palabras, porque no siempre saben adivinarlo.',
      'Destacas donde hay que cuidar, recordar detalles o crear confianza. Rindes más en un equipo que se siente como familia.',
      'Retirarte al caparazón y vivir de recuerdos. El pasado es un buen lugar para visitar, no para quedarse.',
    ],
    asc: [
      'Das una impresión amable y algo reservada. Muchas personas te cuentan sus cosas sin saber bien por qué. Tu ánimo se te nota en la cara.',
      'Tu camino es aprender a protegerte sin esconderte. Cuando te sientes a salvo, avanzas con una determinación que sorprende.',
    ],
    consejo: 'La próxima vez que algo te duela, dilo el mismo día con una sola frase sencilla.',
    frase: 'Protejo mi corazón y aun así avanzo.',
  },
  {
    nombre: 'Leo',
    arcano: 8,
    carta: 'La Fuerza',
    fechas: '23 de julio al 22 de agosto',
    datos: 'Fuego · Fijo · Regente: el Sol',
    claves: 'Brillo · Generosidad · Corazón',
    union:
      'En La Fuerza, una mujer acompaña a un león sin violencia. Esa es la grandeza de Leo: un corazón enorme que no necesita rugir para que lo sigan.',
    sol: [
      'Tienes calor, humor y presencia. Te gusta crear, celebrar y hacer sentir especial a tu gente. Cuando crees en algo, contagias entusiasmo.',
      'Amas a lo grande y con lealtad. Te hace bien que te admiren y te lo digan. Recuerda preguntar también cómo brilla la otra persona.',
      'Te favorece dirigir, actuar, enseñar y todo lo que lleve tu sello. Trabajas mejor cuando sientes orgullo por lo que haces.',
      'Medir tu valor por el aplauso. Tu luz sigue ahí aunque nadie esté mirando.',
    ],
    asc: [
      'Se nota cuando llegas. La gente ve confianza y calidez, y suele esperar que tomes la iniciativa, incluso en tus días de timidez.',
      'Tu camino es atreverte a ser visible siendo tú. Aprendes que la verdadera autoridad nace del corazón y no del aplauso.',
    ],
    consejo: 'Haz algo bueno esta semana y no se lo cuentes a nadie. Disfruta del secreto.',
    frase: 'Brillo con el corazón y hago sitio a otras luces.',
  },
  {
    nombre: 'Virgo',
    arcano: 9,
    carta: 'El Ermitaño',
    fechas: '23 de agosto al 22 de septiembre',
    datos: 'Tierra · Mutable · Regente: Mercurio',
    claves: 'Detalle · Servicio · Criterio',
    union:
      'El Ermitaño alumbra solo el siguiente paso, con cuidado y sin alardes. Virgo ilumina así: con atención, trabajo y una sabiduría que se pone al servicio.',
    sol: [
      'Ves lo que falta y sabes cómo mejorarlo. Eres de las personas que resuelven sin hacer ruido. Tu mente ordena, compara y busca que las cosas funcionen de verdad.',
      'Demuestras cariño ayudando: un trámite, una medicina, un recordatorio. Di también «te quiero», porque no todo el mundo entiende ese idioma.',
      'Destacas en análisis, salud, edición, oficios y todo lo que pida precisión. Aprende a entregar cuando está bien, sin esperar a que sea perfecto.',
      'La autocrítica. Le hablas a veces a tu propia persona como jamás le hablarías a alguien que quieres.',
    ],
    asc: [
      'Das una impresión discreta, observadora y cuidadosa. La gente confía en tu criterio y te pide consejo práctico.',
      'Tu camino es poner tu talento al servicio de algo que te importe, sin perderte en los detalles. Aprendes que lo humano nunca es perfecto.',
    ],
    consejo: 'Deja una cosa sin terminar de pulir, a propósito, y comprueba que no pasa nada.',
    frase: 'Hago lo mejor que puedo y eso ya es suficiente.',
  },
  {
    nombre: 'Libra',
    arcano: 11,
    carta: 'La Justicia',
    fechas: '23 de septiembre al 22 de octubre',
    datos: 'Aire · Cardinal · Regente: Venus',
    claves: 'Equilibrio · Belleza · Encuentro',
    union:
      'La balanza de La Justicia es también el símbolo de Libra. Ambas buscan la medida justa, y la espada recuerda que al final hay que decidir.',
    sol: [
      'Tienes sensibilidad para la armonía: en una casa, en una conversación, en un grupo. Sabes ponerte en el lugar de cada parte y suavizar lo que estaba tenso.',
      'La pareja y la amistad ocupan un sitio central. Te gusta compartirlo todo. Di lo que prefieres, aunque rompa la calma por un momento.',
      'Te favorecen el diseño, la mediación, las relaciones públicas y el trabajo en dupla. Un ambiente agradable multiplica tu rendimiento.',
      'La indecisión y complacer de más. Evitar todo conflicto también tiene un precio, y sueles pagarlo tú.',
    ],
    asc: [
      'Caes bien. La gente percibe amabilidad, buen gusto y disposición a escuchar. Sueles ser quien acerca a las personas.',
      'Tu camino es encontrarte a través de los vínculos sin diluirte en ellos. Aprendes a decir que no con elegancia.',
    ],
    consejo: 'Hoy, cuando te pregunten qué prefieres, responde en menos de cinco segundos.',
    frase: 'Busco el equilibrio y también me incluyo en la balanza.',
  },
  {
    nombre: 'Escorpio',
    arcano: 13,
    carta: 'La Muerte',
    fechas: '23 de octubre al 21 de noviembre',
    datos: 'Agua · Fijo · Regente: Plutón, y Marte en la tradición',
    claves: 'Intensidad · Verdad · Renacer',
    union:
      'La Muerte no anuncia una desgracia: habla de dejar atrás una piel para renacer. Escorpio conoce bien ese arte de transformarse.',
    sol: [
      'No te conformas con la superficie. Percibes lo que se calla, guardas secretos y te entregas por completo cuando algo te importa. Has vuelto a empezar más de una vez.',
      'Quieres con intensidad y lealtad. La confianza lo es todo para ti. Preguntar de frente te dará más paz que investigar en silencio.',
      'Destacas en investigación, crisis, psicología, estrategia y todo lo que exige profundidad. Tu concentración es difícil de igualar.',
      'El control y el rencor. Soltar no significa que no haya importado, sino que ya no quieres cargarlo.',
    ],
    asc: [
      'Tu mirada se recuerda. Transmites misterio y fuerza, y algunas personas tardan en atreverse a conocerte. Tú observas mucho antes de mostrar algo.',
      'Tu camino es transformarte sin miedo y confiar en alguien poco a poco. Aprendes que mostrar una herida no te debilita.',
    ],
    consejo: 'Cuéntale a alguien de confianza una cosa que normalmente te guardarías.',
    frase: 'Dejo ir lo que fui y confío en lo que nace.',
  },
  {
    nombre: 'Sagitario',
    arcano: 14,
    carta: 'La Templanza',
    fechas: '22 de noviembre al 21 de diciembre',
    datos: 'Fuego · Mutable · Regente: Júpiter',
    claves: 'Aventura · Sentido · Optimismo',
    union:
      'En La Templanza, un camino sube hacia la luz mientras el ángel mezcla con paciencia. Sagitario apunta lejos, y la carta le enseña a dosificar el fuego.',
    sol: [
      'Necesitas horizonte: viajes, estudios, ideas grandes. Tu optimismo levanta a cualquiera y dices la verdad con una franqueza que desarma.',
      'Te atrae quien también tiene mundo propio. Necesitas espacio y risas. Cumplir una promesa pequeña vale más que imaginar diez viajes.',
      'Te favorecen la enseñanza, los viajes, la comunicación y los proyectos con propósito. Apóyate en alguien que cuide los detalles.',
      'El exceso. Prometer demasiado, gastar demasiado o decir la verdad sin mirar cómo cae.',
    ],
    asc: [
      'Pareces una persona abierta, alegre y con ganas de moverse. La gente se anima a tu lado y te ve como alguien que siempre tiene un plan.',
      'Tu camino es buscar tu propio sentido y vivirlo. Aprendes que la meta importa menos que caminar con coherencia.',
    ],
    consejo: 'Elige una de tus grandes ideas y dale un paso que puedas terminar hoy.',
    frase: 'Apunto lejos y cuido cada paso.',
  },
  {
    nombre: 'Capricornio',
    arcano: 15,
    carta: 'El Diablo',
    fechas: '22 de diciembre al 19 de enero',
    datos: 'Tierra · Cardinal · Regente: Saturno',
    claves: 'Meta · Disciplina · Responsabilidad',
    union:
      'El Diablo tiene cuernos de cabra, como el símbolo de Capricornio. No te señala como alguien malo: habla de la ambición y de las cadenas que nos ponemos sin darnos cuenta.',
    sol: [
      'Piensas a largo plazo y llegas. Tienes un humor seco, mucha resistencia y un sentido del deber que apareció temprano. Con los años ganas ligereza.',
      'Te tomas en serio a quien quieres. Muestras amor resolviendo y estando. Deja que también te cuiden, aunque te cueste.',
      'Destacas en gestión, construcción, finanzas y cualquier carrera larga. Define cuánto es suficiente antes de subir otra montaña.',
      'Vivir para el logro. Las obligaciones que nadie te pidió también son cadenas, y puedes aflojarlas.',
    ],
    asc: [
      'Transmites seriedad y competencia. Desde temprano te tratan como a alguien mayor, y con la edad suele aparecer tu lado más juguetón.',
      'Tu camino es construir algo propio sin cargar el mundo. Aprendes que descansar también forma parte del ascenso.',
    ],
    consejo: 'Borra una tarea de tu lista que en realidad nadie te pidió.',
    frase: 'Subo mi montaña sin cargar lo que no es mío.',
  },
  {
    nombre: 'Acuario',
    arcano: 17,
    carta: 'La Estrella',
    fechas: '20 de enero al 18 de febrero',
    datos: 'Aire · Fijo · Regente: Urano, y Saturno en la tradición',
    claves: 'Originalidad · Amistad · Futuro',
    union:
      'La mujer de La Estrella vierte agua con dos jarros, igual que el aguador de Acuario. Las dos imágenes hablan de compartir algo que sirva a todo el mundo.',
    sol: [
      'Piensas distinto y no te molesta. Te interesan las personas, las causas y las ideas que todavía no llegan. Necesitas libertad para ser quien eres.',
      'Primero la amistad, después lo demás. Te asusta que te encierren. Explica cuándo necesitas espacio, para que no parezca frialdad.',
      'Te favorecen la tecnología, la innovación, los proyectos colectivos y todo lo que rompa moldes. Te ahogan las reglas sin sentido.',
      'La distancia emocional. Entender un sentimiento no es lo mismo que sentirlo.',
    ],
    asc: [
      'Das una impresión original, amistosa y un poco difícil de clasificar. La gente recuerda tu estilo o tus opiniones.',
      'Tu camino es aportar tu rareza al grupo sin aislarte. Aprendes que pertenecer no exige dejar de ser diferente.',
    ],
    consejo: 'Cuando alguien te pregunte cómo estás, responde con una emoción y no con una idea.',
    frase: 'Mi diferencia también alumbra a otras personas.',
  },
  {
    nombre: 'Piscis',
    arcano: 18,
    carta: 'La Luna',
    fechas: '19 de febrero al 20 de marzo',
    datos: 'Agua · Mutable · Regente: Neptuno, y Júpiter en la tradición',
    claves: 'Sensibilidad · Sueño · Compasión',
    union:
      'En La Luna, algo emerge del agua hacia un camino apenas iluminado. Piscis vive cerca de esa orilla, entre lo que se siente y lo que se puede explicar.',
    sol: [
      'Tienes una imaginación enorme y una empatía que no siempre puedes apagar. Entiendes el dolor ajeno sin que te lo cuenten. Necesitas ratos de silencio para saber qué es tuyo.',
      'Amas con ternura y entrega. Ves lo mejor de cada persona. Mira también lo que hace, no solo lo que podría llegar a ser.',
      'Te favorecen el arte, la música, las terapias, el cuidado y lo que mezcle inspiración y servicio. Un horario simple protege tu creatividad.',
      'La evasión y salvar a todo el mundo. Ayudar no debería dejarte sin fuerzas.',
    ],
    asc: [
      'Transmites dulzura y algo soñador. La gente proyecta en ti lo que necesita ver, y por eso a veces te entienden de maneras muy distintas.',
      'Tu camino es confiar en tu intuición y aprender a poner orillas. Cuando tienes límites, tu sensibilidad se vuelve un don.',
    ],
    consejo: 'Antes de ayudar, pregúntate si te lo pidieron y si hoy tienes fuerzas.',
    frase: 'Siento profundamente y sé volver a mi orilla.',
  },
];
