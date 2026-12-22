// ══════════════════════════════════════════════════════════════════════════
//  Green Force — Biblioteca verde (Huerta 3D)
//  library-data.js — Fichas para aprender sobre las plantas de la huerta:
//  mejor abono, buenas y malas vecinas, plagas y cómo controlarlas, y los
//  animales aliados. Los tiempos (germinación, cosecha, riego, abono, sol,
//  etapas) NO están aquí: salen del catálogo real de cultivos (cropTypes).
//  Se descarga solo al entrar a la biblioteca.
//
//  Enfoque: huerta escolar agroecológica en clima frío andino. Nada de
//  venenos de síntesis; los remedios caseros se preparan con un adulto.
// ══════════════════════════════════════════════════════════════════════════

// Fichas por cultivo (las claves son los id del catálogo cropTypes)
export const PLANT_GUIDE = {
  lechuga: {
    abono: [
      "Compost maduro o humus de lombriz al trasplantar: un puñado por planta.",
      "Le gusta el nitrógeno suave: un poco de compost cada 15 días mientras hace hojas.",
      "Nunca estiércol fresco: quema las raíces y puede ensuciar las hojas que nos comemos."
    ],
    buenas: [
      { id: "zanahoria", por: "una crece hacia abajo y la otra arriba: no compiten" },
      { id: "rabano", por: "sale rápido y deja el suelo suelto" },
      { id: "cebolla", por: "su olor confunde a varios insectos" },
      { id: "cilantro", por: "sus flores atraen insectos que comen pulgones" }
    ],
    malas: [
      { nombre: "Girasol", icon: "🌻", por: "suelta sustancias por la raíz que frenan a la lechuga" },
      { nombre: "Perejil", icon: "🌿", por: "compiten por el mismo espacio y agua" }
    ],
    plagas: [
      { nombre: "Babosas y caracoles", icon: "🐌", control: "Recógelas al anochecer, pon un anillo de ceniza o cáscara de huevo molida alrededor y trampas de cerveza. Los sapos y las aves se las comen." },
      { nombre: "Pulgones", icon: "🐜", control: "Mariquitas, crisopas y sírfidos. Si son muchos: agua con jabón potásico al atardecer." },
      { nombre: "Gusano trozador", icon: "🐛", control: "Busca al pie de la planta y recógelo. Antes de sembrar, deja que las gallinas escarben la cama." }
    ],
    dato: "Cosecha en la mañana: las hojas están más frescas y crujientes."
  },
  zanahoria: {
    abono: [
      "Compost muy bien descompuesto, mezclado en la tierra ANTES de sembrar.",
      "Poco nitrógeno: si se abona de más, la raíz sale torcida, partida o con \"pelos\".",
      "Un poco de ceniza de madera (potasio) ayuda a que la raíz engrose. Muy poca.",
      "Lo más importante: tierra suelta y sin piedras, para que la raíz baje derecha."
    ],
    buenas: [
      { id: "cebolla", por: "se protegen: la cebolla ahuyenta a la mosca de la zanahoria y la zanahoria a la de la cebolla" },
      { id: "lechuga", por: "aprovechan distinto el espacio" },
      { id: "rabano", por: "sale primero, marca la hilera y afloja la tierra" },
      { id: "tomate", por: "el tomate le da algo de sombra en días muy soleados" }
    ],
    malas: [
      { nombre: "Eneldo", icon: "🌼", por: "es de la misma familia: compite y puede frenarla" }
    ],
    plagas: [
      { nombre: "Mosca de la zanahoria", icon: "🪰", control: "Siembra cebolla al lado y no dejes en el suelo las plantitas que arrancas al ralear (su olor la atrae)." },
      { nombre: "Pulgones", icon: "🐜", control: "Mariquitas y crisopas. Jabón potásico si hay muchos." },
      { nombre: "Nematodos (gusanitos del suelo)", icon: "🪱", control: "Rota los cultivos: no siembres zanahoria en la misma cama varias veces seguidas. Las caléndulas cerca ayudan." }
    ],
    dato: "Ralea (saca las plantitas sobrantes) para dejar unos 5 cm entre cada una: así engrosan."
  },
  rabano: {
    abono: [
      "Casi no necesita: le basta el compost que dejó el cultivo anterior.",
      "Si se abona de más, hace mucha hoja y poca raíz."
    ],
    buenas: [
      { id: "lechuga", por: "crecen juntas sin estorbarse" },
      { id: "zanahoria", por: "el rábano sale primero y abre camino" },
      { id: "frijol", por: "el frijol deja nitrógeno en el suelo" },
      { id: "cilantro", por: "sus flores traen insectos aliados" }
    ],
    malas: [
      { nombre: "Repollo y brócoli", icon: "🥦", por: "son de la misma familia: comparten plagas y enfermedades" }
    ],
    plagas: [
      { nombre: "Pulguilla", icon: "🦗", control: "Son escarabajitos que saltan y hacen huequitos en las hojas. Mantén la tierra húmeda y cubre con malla fina las primeras semanas." },
      { nombre: "Babosas", icon: "🐌", control: "Recógelas al anochecer; ceniza alrededor de la cama." }
    ],
    dato: "Es el cultivo más rápido de la huerta: ideal para ver resultados en pocas semanas."
  },
  cilantro: {
    abono: [
      "Compost ligero al sembrar. No necesita mucho.",
      "Con exceso de abono y calor se \"espiga\" (florece) antes de tiempo."
    ],
    buenas: [
      { id: "tomate", por: "sus flores atraen avispitas que atacan los gusanos del tomate" },
      { id: "lechuga", por: "crecen bien juntos" },
      { id: "acelga", por: "aprovechan distinto el espacio" }
    ],
    malas: [
      { nombre: "Hinojo", icon: "🌾", por: "frena el crecimiento de casi todas las plantas cercanas" }
    ],
    plagas: [
      { nombre: "Pulgones", icon: "🐜", control: "Mariquitas y sírfidos. Agua con jabón potásico si hace falta." },
      { nombre: "Se espiga muy rápido", icon: "🌼", control: "No es plaga: es calor o sequía. Riega parejo y siembra un poco cada 3 semanas para tener siempre." }
    ],
    dato: "Deja florecer una o dos plantas: sus florecitas blancas atraen mariquitas, sírfidos y avispas aliadas."
  },
  tomate: {
    abono: [
      "Compost al trasplantar, en el hueco de cada planta.",
      "Cuando empieza a florecer necesita más potasio: ceniza de madera (poca) o compost hecho con cáscaras de plátano.",
      "Cáscara de huevo molida aporta calcio. Junto con un riego parejo evita la \"pudrición apical\" (la mancha negra en la punta del fruto).",
      "Mucho nitrógeno = mucha hoja y pocos tomates."
    ],
    buenas: [
      { id: "cebolla", por: "su olor confunde a varias plagas" },
      { id: "zanahoria", por: "comparten la cama sin competir" },
      { id: "cilantro", por: "atrae insectos aliados" },
      { nombre: "Albahaca", icon: "🌿", por: "ayuda a alejar la mosca blanca" },
      { nombre: "Caléndula", icon: "🌼", por: "atrae aliados y protege contra nematodos" }
    ],
    malas: [
      { nombre: "Papa", icon: "🥔", por: "son de la misma familia: se pasan la gota (tizón)" },
      { nombre: "Hinojo", icon: "🌾", por: "frena su crecimiento" }
    ],
    plagas: [
      { nombre: "Mosca blanca", icon: "🦟", control: "Trampas amarillas con pegante, albahaca al lado y jabón potásico por debajo de las hojas al atardecer." },
      { nombre: "Gusanos del fruto y polilla del tomate", icon: "🐛", control: "Revisa y recoge. Quita las hojas con caminitos (minas). Bacillus thuringiensis (Bt) es un remedio biológico que solo afecta a orugas. Las avispitas Trichogramma ponen sus huevos dentro de los huevos de la polilla, y así no nacen gusanos." },
      { nombre: "Gota o tizón (hongo)", icon: "🍂", control: "No mojes las hojas al regar, riega en la mañana, quita las hojas de abajo y deja espacio para que corra el aire. Si avanza, un adulto puede aplicar caldo bordelés." }
    ],
    dato: "Ponle tutor (una vara o cuerda) desde pequeño: los tomates no deben tocar el suelo."
  },
  frijol: {
    abono: [
      "¡Casi no necesita nitrógeno! Sus raíces tienen unas bolitas con bacterias (Rhizobium) que toman nitrógeno del aire.",
      "Al cosecharlo, deja las raíces en la tierra: abonan la cama para el siguiente cultivo.",
      "Un poco de compost al sembrar es suficiente."
    ],
    buenas: [
      { nombre: "Maíz y ahuyama", icon: "🌽", por: "las \"tres hermanas\": el maíz es su tutor, el frijol abona y la ahuyama cubre el suelo" },
      { id: "zanahoria", por: "el frijol le deja nitrógeno" },
      { id: "rabano", por: "crecen bien juntos" },
      { nombre: "Pepino", icon: "🥒", por: "se acompañan bien en la cama" }
    ],
    malas: [
      { id: "cebolla", por: "la cebolla y el ajo frenan su crecimiento" }
    ],
    plagas: [
      { nombre: "Cucarroncitos (crisomélidos)", icon: "🪲", control: "Recógelos en la mañana. Antes de sembrar, las gallinas escarbando ayudan a limpiar la cama." },
      { nombre: "Pulgones", icon: "🐜", control: "Mariquitas y crisopas; jabón potásico si hay muchos." },
      { nombre: "Hongos en hojas", icon: "🍂", control: "Riega al pie y en la mañana, nunca de noche." }
    ],
    dato: "Es una planta que \"abona\" la huerta: por eso conviene sembrarlo antes de cultivos que piden mucho, como la lechuga."
  },
  cebolla: {
    abono: [
      "Compost al sembrar y un poco cada mes.",
      "Le gusta el nitrógeno para hacer buenas hojas (cebolla de rama)."
    ],
    buenas: [
      { id: "zanahoria", por: "se cuidan entre sí de sus moscas" },
      { id: "lechuga", por: "su olor aleja algunos insectos" },
      { id: "tomate", por: "lo protege de varias plagas" },
      { nombre: "Fresa", icon: "🍓", por: "se acompañan bien" }
    ],
    malas: [
      { id: "frijol", por: "la cebolla frena el crecimiento del frijol" },
      { nombre: "Arveja", icon: "🫛", por: "igual que con el frijol: se frenan" }
    ],
    plagas: [
      { nombre: "Trips", icon: "🦗", control: "Insectos diminutos que dejan las hojas plateadas. Agua a presión, trampas azules y jabón potásico." },
      { nombre: "Hongos en las hojas", icon: "🍂", control: "No encharques la cama y deja espacio entre plantas." }
    ],
    dato: "La cebolla de rama se puede cosechar varias veces: corta hojas y deja la base."
  },
  acelga: {
    abono: [
      "Compost o humus de lombriz al sembrar.",
      "Le gusta el nitrógeno: un poco de compost cada 3 semanas la mantiene produciendo."
    ],
    buenas: [
      { id: "cebolla", por: "su olor aleja insectos" },
      { id: "lechuga", por: "se acompañan bien" },
      { id: "frijol", por: "le deja nitrógeno al suelo" }
    ],
    malas: [
      { nombre: "Remolacha y espinaca", icon: "🥬", por: "son de la misma familia: comparten plagas" }
    ],
    plagas: [
      { nombre: "Minador de hojas", icon: "🐛", control: "Unas larvitas hacen caminitos dentro de la hoja. Corta y saca esas hojas de la huerta." },
      { nombre: "Babosas", icon: "🐌", control: "Recógelas al anochecer; ceniza o cáscara de huevo alrededor." },
      { nombre: "Pulgones", icon: "🐜", control: "Mariquitas y crisopas." }
    ],
    dato: "Corta siempre las hojas de afuera: la planta sigue dando hojas nuevas por el centro durante meses."
  }
};

// Abonos que se pueden hacer en el colegio
export const FERTILIZERS = [
  { nombre: "Compost", icon: "🍂", que: "Restos de cocina (cáscaras, café, frutas) + hojas secas, en capas, húmedo y volteándolo cada semana. En 2 a 3 meses es tierra negra que huele a bosque.", cuando: "Al sembrar o trasplantar, y como refuerzo según cada cultivo.", sirve: "Para todo: es el abono base de la huerta." },
  { nombre: "Humus de lombriz", icon: "🪱", que: "Lo que dejan las lombrices rojas californianas comiendo restos de cocina. Es suave y muy rico.", cuando: "Un puñado al trasplantar o alrededor de la planta.", sirve: "Plántulas, lechuga, acelga y plantas de hoja." },
  { nombre: "Bocashi", icon: "🧺", que: "Abono fermentado japonés: estiércol seco, cascarilla, salvado, melaza y levadura. Listo en 2 a 3 semanas.", cuando: "Mezclado en la tierra una o dos semanas antes de sembrar.", sirve: "Camas nuevas o tierra cansada." },
  { nombre: "Purín de ortiga", icon: "🌿", que: "Ortiga remojada en agua de 1 a 2 semanas. Se cuela y se diluye (1 parte en 10 de agua).", cuando: "Regado al pie cada 15 días.", sirve: "Da nitrógeno y fortalece contra pulgones." },
  { nombre: "Ceniza de madera", icon: "🔥", que: "La ceniza fría de leña (no de carbón con químicos ni de papel impreso).", cuando: "Muy poquita, espolvoreada y mezclada.", sirve: "Potasio para frutos y raíces: tomate, zanahoria. También frena babosas." },
  { nombre: "Cáscara de huevo", icon: "🥚", que: "Lavada, secada y molida muy fina.", cuando: "Mezclada en el hueco al trasplantar.", sirve: "Calcio para el tomate (evita la mancha negra del fruto)." },
  { nombre: "Abono verde", icon: "🌱", que: "Sembrar frijol, arveja o avena y, antes de que florezcan del todo, cortarlos y dejarlos sobre la cama.", cuando: "Entre una cosecha y la siguiente siembra.", sirve: "Devuelve nitrógeno y vida al suelo." }
];

// Animales aliados: control biológico de plagas
export const ALLIES = [
  { nombre: "Mariquita", icon: "🐞", come: "Pulgones, cochinillas y ácaros. Tanto el adulto como su larva (que parece un pequeño caimán gris con manchas naranjas) comen decenas de pulgones al día.", atraer: "Flores pequeñas: cilantro, eneldo y caléndula. No uses venenos: también las matan a ellas." },
  { nombre: "Avispas parasitoides", icon: "🐝", come: "Son avispitas diminutas que no pican a las personas. Ponen sus huevos dentro de pulgones, gusanos o huevos de polilla (como la Trichogramma), y así los controlan.", atraer: "Flores de cilantro, eneldo, hinojo silvestre y zanahoria florecida." },
  { nombre: "Crisopa", icon: "🦋", come: "Su larva es el \"león de los pulgones\": come pulgones, mosca blanca, trips y huevos de polilla.", atraer: "Flores y una zona de la huerta sin podar." },
  { nombre: "Sírfidos", icon: "🪰", come: "Moscas que parecen abejas. Sus larvas comen muchísimos pulgones.", atraer: "Flores abiertas como caléndula, margaritas y cilantro florido." },
  { nombre: "Arañas", icon: "🕷️", come: "Atrapan moscas, polillas y muchos otros insectos.", atraer: "No destruyas sus telas en la huerta." },
  { nombre: "Aves", icon: "🐦", come: "Gusanos, orugas, saltamontes y escarabajos.", atraer: "Un bebedero con agua limpia y árboles o arbustos cerca. Protege las semillas recién sembradas con malla." },
  { nombre: "Gallinas", icon: "🐓", come: "Gusanos trozadores, babosas, larvas y semillas de maleza.", atraer: "Déjalas escarbar la cama ANTES de sembrar o después de cosechar, nunca con plantas pequeñas: se las comen." },
  { nombre: "Sapos y ranas", icon: "🐸", come: "Babosas, caracoles e insectos de noche.", atraer: "Un rincón húmedo y sombreado, piedras o una pequeña poza." },
  { nombre: "Murciélagos", icon: "🦇", come: "Polillas que salen de noche (los papás de muchos gusanos).", atraer: "Árboles cerca y no espantarlos." },
  { nombre: "Lombrices", icon: "🪱", come: "No comen plagas, pero hacen el suelo sano y aireado. Una planta fuerte resiste mejor las plagas.", atraer: "Compost, suelo cubierto con hojas (mulch) y nada de químicos." }
];

// Remedios caseros: preparar SIEMPRE con un adulto
export const REMEDIES = [
  { nombre: "Jabón potásico", icon: "🧼", contra: "Pulgón, mosca blanca, trips, cochinilla.", como: "Jabón potásico (o jabón de barra sin detergente) disuelto en agua tibia, 1 a 2 cucharadas por litro. Rociar por debajo de las hojas al atardecer." },
  { nombre: "Ajo y ají", icon: "🌶️", contra: "Repele pulgones, gusanos y varios insectos.", como: "Licuar 1 cabeza de ajo y 2 ajíes con 1 litro de agua, dejar reposar una noche, colar y diluir en 3 litros más. Rociar. ¡No tocarse los ojos! Usar guantes." },
  { nombre: "Neem", icon: "🌳", contra: "Muchas plagas que mastican o chupan.", como: "Aceite de neem comprado, en la dosis que dice la etiqueta, con unas gotas de jabón. Al atardecer." },
  { nombre: "Bacillus thuringiensis (Bt)", icon: "🦠", contra: "Solo orugas y gusanos (de mariposas y polillas).", como: "Es una bacteria natural que se compra en agropecuarias. No hace daño a personas, aves, abejas ni mariquitas. Seguir la etiqueta." },
  { nombre: "Purín de ortiga", icon: "🌿", contra: "Pulgones (y además abona).", como: "1 kilo de ortiga en 10 litros de agua por 3 a 4 días (para insectos), colado y diluido." },
  { nombre: "Caldo bordelés", icon: "🧪", contra: "Hongos como la gota o tizón del tomate.", como: "Sulfato de cobre con cal. Lo prepara y aplica SOLO un adulto, con guantes: es tóxico si se traga y no debe caer a fuentes de agua." },
  { nombre: "Barreras y trampas", icon: "🪤", contra: "Babosas, caracoles, mosca blanca, trips.", como: "Anillo de ceniza o cáscara de huevo (babosas), vasito con cerveza enterrado a ras del suelo (babosas), cartulina amarilla con pegante (mosca blanca), azul (trips)." }
];

// Reglas de oro para usar cualquier remedio
export const REMEDY_RULES = [
  "Siempre con un adulto, con guantes y lavándose las manos después.",
  "Aplicar al atardecer: el sol no quema las hojas mojadas y las abejas ya no están volando.",
  "Probar primero en una sola hoja y esperar un día.",
  "No mezclar productos entre sí.",
  "Primero recoger a mano y atraer aliados; el remedio es lo último.",
  "Nunca usar venenos químicos de síntesis en la huerta escolar: matan también a los aliados."
];
