export const workPrefix = '[Ejemplo] ';

// Título, género, año, duración y sinopsis. Las obras son ficticias.
const movies = [
  ['El faro de Niebla', 'Ciencia ficción', 1982, '103 min', 'Una guardiana recibe señales de un barco que todavía no ha zarpado.'],
  ['Órbita de sal', 'Ciencia ficción', 2019, '118 min', 'Una nave de rescate llega a un planeta cuyo océano conserva recuerdos.'],
  ['La casa del último tren', 'Misterio', 1996, '98 min', 'Una fotógrafa busca la estación que aparece en todos los retratos de su abuelo.'],
  ['Domingo en el mercado', 'Comedia', 2019, '91 min', 'Dos vendedores enfrentados deben compartir el mismo puesto durante una feria.'],
  ['Bosque de ceniza', 'Fantasía', 2007, '110 min', 'Un aprendiz de cartógrafo dibuja caminos que solo duran hasta el amanecer.'],
  ['La orilla prestada', 'Drama', 2024, '105 min', 'Dos hermanas vuelven a la isla de su infancia para decidir el futuro de una escuela.'],
  ['Turno de medianoche', 'Terror', 1978, '94 min', 'El último empleado de un cine descubre que las voces de una película responden a sus preguntas.'],
];

const series = [
  ['Las cartas de la marea', 'Misterio', 2019, '8 episodios', 'Cada cambio de marea deja una carta nueva en el buzón de un pueblo costero.'],
  ['Órbita suburbana', 'Ciencia ficción', 2022, '10 episodios', 'Una comunidad de vecinos aprende a administrar una estación espacial heredada.'],
  ['La brigada del mediodía', 'Comedia', 2014, '12 episodios', 'Un equipo municipal afronta una cadena de malentendidos antes de cada pleno.'],
  ['Tres inviernos en Valjunco', 'Drama', 2003, '6 episodios', 'Tres generaciones disputan el destino de un taller de instrumentos musicales.'],
  ['Mapa de las luciérnagas', 'Fantasía', 2024, '8 episodios', 'Dos hermanas recorren caminos que solo aparecen cuando se apagan los faroles.'],
  ['Hotel de agua', 'Terror', 2017, '7 episodios', 'En un balneario vacío, cada huésped sueña con la misma habitación inundada.'],
  ['Los puentes de Abril', 'Aventura', 1998, '13 episodios', 'Un grupo de ciclistas lleva cartas a aldeas incomunicadas por una crecida.'],
];

const books = [
  ['Atlas del silencio', 'Ciencia ficción', 1968, '264 páginas', 'Una lingüista compila las últimas palabras de ciudades que ya no salen en los mapas.'],
  ['El faro de papel', 'Fantasía', 2024, '320 páginas', 'Un niño descubre que las ilustraciones de un cuaderno anuncian el tiempo del día siguiente.'],
  ['La maleta del herbolario', 'Misterio', 1986, '212 páginas', 'Una restauradora encuentra en una maleta la lista de quienes visitaron un jardín cerrado.'],
  ['Siete formas de llegar tarde', 'Comedia', 2019, '184 páginas', 'Un cronista cuenta la misma tarde desde el punto de vista de siete viajeros impuntuales.'],
  ['El huerto de las voces', 'Drama', 2008, '276 páginas', 'La reunión anual de una familia cambia cuando alguien decide recuperar un terreno comunal.'],
  ['La habitación entreabierta', 'Terror', 1992, '230 páginas', 'Una estudiante encuentra una puerta que se abre a la noche en que desapareció su vecina.'],
  ['Río arriba', 'Aventura', 2015, '298 páginas', 'Una barquera remonta un río para devolver un instrumento a la persona que lo construyó.'],
];

export const works = Object.entries({ movie: movies, series, book: books }).flatMap(([type, entries]) =>
  entries.map(([title, genre, release_year, duration, synopsis]) => ({
    title: workPrefix + title,
    type,
    genre,
    release_year,
    duration,
    synopsis,
  }))
);

// En cada debate comenta primero la otra cuenta de prueba y después la autora.
export const debates = [
  {
    work: 'El faro de Niebla',
    author: 'alba',
    title: '¿El faro advierte o provoca el accidente?',
    description: 'Comparemos las señales de la apertura con la decisión de la guardiana en el desenlace.',
    comments: [
      'El registro de guardia anterior al primer aviso me hace pensar que el faro solo advierte.',
      'La guardiana cambia el ritmo de la señal en el último plano. Ahí veo una intervención.',
    ],
  },
  {
    work: 'El faro de Niebla',
    author: 'bruno',
    title: 'Cómo se oye la niebla',
    description: 'Me interesa lo que cuenta la película con los silencios, la bocina y la radio.',
    comments: [
      'El primer silencio largo llega justo cuando ella deja de confiar en la radio.',
      'Y la bocina vuelve cuando sale a buscar el barco. Parece marcar el paso de la duda a la acción.',
    ],
  },
  {
    work: 'Órbita de sal',
    author: 'alba',
    title: 'Los recuerdos del océano y el derecho a decidir',
    description: '¿Quién debería decidir si los recuerdos recuperados se pueden compartir?',
    comments: [
      'La tripulación trata algunos recuerdos como pruebas, aunque pertenecen a los rescatados.',
      'Ese conflicto cambia cuando los personajes entienden que el océano también puede olvidar.',
    ],
  },
  {
    work: 'Las cartas de la marea',
    author: 'bruno',
    title: 'El episodio en que cambia el remitente',
    description: 'Propongo revisar la letra, los sellos y la hora a la que aparece cada carta.',
    comments: [
      'La hora se repite aunque el sello cambia. Creo que el sello es la pista menos fiable.',
      'La diferencia de caligrafía me convenció al volver a ver el segundo episodio.',
    ],
  },
  {
    work: 'Las cartas de la marea',
    author: 'alba',
    title: '¿Qué secretos merecen salir a la luz?',
    description: 'El pueblo decide en común qué cartas abrir. ¿Dónde debería estar el límite?',
    comments: [
      'Las cartas privadas deberían necesitar permiso, aunque resuelvan parte del misterio.',
      'También distinguiría entre revelar algo y avisar de un peligro inmediato.',
    ],
  },
  {
    work: 'Órbita suburbana',
    author: 'bruno',
    title: 'Una estación espacial como comunidad de vecinos',
    description: '¿Qué problema cotidiano aprovecha mejor el escenario de ciencia ficción?',
    comments: [
      'La discusión sobre el ascensor funciona porque todos dependen de la misma esclusa.',
      'También me gustó el reparto de oxígeno durante la fiesta del cuarto episodio.',
    ],
  },
  {
    work: 'Atlas del silencio',
    author: 'alba',
    title: 'La primera palabra que falta en el atlas',
    description: 'El libro abre con una página que parece incompleta. ¿Qué lectura permite ese hueco?',
    comments: [
      'Lo leí como una ciudad olvidada que la autora del atlas todavía busca.',
      'La nota final sobre la imprenta también permite entenderlo como un borrado deliberado.',
    ],
  },
  {
    work: 'Atlas del silencio',
    author: 'bruno',
    title: '¿Son fiables las notas del margen?',
    description: 'Me gustaría comparar los testimonios de las notas con el itinerario principal.',
    comments: [
      'Las notas sobre distancias son más precisas que las del relato principal.',
      'En cambio, sus fechas se contradicen. Creo que las anotaron varias personas.',
    ],
  },
  {
    work: 'El faro de papel',
    author: 'alba',
    title: 'El dibujo que decide guardar',
    description: '¿Qué cambia en la historia cuando el protagonista deja de enseñar todas las ilustraciones?',
    comments: [
      'Por primera vez conserva un secreto para proteger a alguien concreto.',
      'Me parece importante que guarde el dibujo sin romperlo. Todavía admite que podría equivocarse.',
    ],
  },
];
