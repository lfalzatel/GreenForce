// ══════════════════════════════════════════════════════════════════════════
//  Green Force — Pon a prueba tus conocimientos
//  quiz-data.js — 100 preguntas sobre la huerta. Salen de lo mismo que enseña
//  la Biblioteca verde (library-data.js) y del catálogo de cultivos.
//  Cada pregunta: [id, categoría, pregunta, opciones, índice correcto, explicación]
//  Los id no se cambian nunca: con ellos se recuerdan las que ya acertaste.
//  Para agregar más, ponlas al final con un id nuevo.
// ══════════════════════════════════════════════════════════════════════════

export const QUIZ_CATEGORIES = {
  plantas: { label: "Plantas", icon: "🌱" },
  vecinas: { label: "Buenas y malas vecinas", icon: "🤝" },
  abonos: { label: "Abonos", icon: "🧪" },
  aliados: { label: "Animales aliados", icon: "🐞" },
  plagas: { label: "Plagas y remedios", icon: "🛡️" },
  suelo: { label: "Suelo, agua y cuidados", icon: "💧" }
};

const RAW = [
  // ── Plantas: tiempos y forma de sembrar ──
  ["p01", "plantas", "¿Cuál de estas plantas se cosecha más rápido?", ["Rábano", "Zanahoria", "Tomate", "Fríjol"], 0, "El rábano está listo en unos 30 días: es el más rápido de la huerta."],
  ["p02", "plantas", "¿Más o menos cuántos días tarda el rábano en estar listo?", ["10 días", "30 días", "90 días", "6 meses"], 1, "Entre 25 y 35 días después de sembrarlo ya se puede arrancar."],
  ["p03", "plantas", "¿Cómo se siembra la zanahoria?", ["Directo en la cama", "En semillero y luego se trasplanta", "Por esquejes", "Por colinos"], 0, "La zanahoria se siembra directo: si se trasplanta, su raíz se tuerce."],
  ["p04", "plantas", "¿Cómo se siembra la cebolla de rama?", ["Con semillas en semillero", "Con colinos (hijos de otra planta)", "Con una hoja", "Con la flor"], 1, "Se separan los colinos de una mata grande y se siembran."],
  ["p05", "plantas", "¿Qué plantas de nuestra huerta pasan primero por un semillero?", ["Lechuga, tomate y acelga", "Rábano y zanahoria", "Fríjol y cilantro", "Ninguna"], 0, "Lechuga, tomate y acelga crecen un mes en semillero y luego se trasplantan."],
  ["p06", "plantas", "¿Cuánto tiempo pasa el tomate en el semillero antes de trasplantarlo?", ["Una semana", "Unos 30 días", "Tres meses", "Un año"], 1, "Unos 30 días, hasta que tiene varias hojas verdaderas."],
  ["p07", "plantas", "¿Cuántos días tarda la lechuga en estar lista después del trasplante?", ["Unos 45 días", "Unos 10 días", "Unos 120 días", "Un año"], 0, "Alrededor de 45 días en la cama, después del mes de semillero."],
  ["p08", "plantas", "¿Cuál de estas plantas es la más lenta en germinar (nacer)?", ["Zanahoria", "Rábano", "Fríjol", "Acelga"], 0, "La zanahoria puede tardar de 10 a 15 días en asomarse. ¡Paciencia!"],
  ["p09", "plantas", "¿En cuántos días nace el rábano?", ["De 3 a 5 días", "De 20 a 30 días", "Un día", "Dos meses"], 0, "El rábano germina muy rápido: de 3 a 5 días."],
  ["p10", "plantas", "¿Qué parte del rábano y de la zanahoria nos comemos?", ["La raíz", "La flor", "La semilla", "El tallo"], 0, "Ambas son raíces engrosadas que guardan alimento."],
  ["p12", "plantas", "¿Cuáles de estas plantas prefieren algo de sombra (sombra parcial)?", ["Lechuga y acelga", "Tomate y fríjol", "Rábano y zanahoria", "Ninguna, todas quieren pleno sol"], 0, "La lechuga y la acelga agradecen sombra en las horas de más calor."],
  ["p13", "plantas", "¿Qué necesita el tomate para que sus frutos no toquen el suelo?", ["Un tutor (vara o cuerda)", "Más agua", "Sombra total", "Arena"], 0, "El tutor lo sostiene derecho; los frutos en el suelo se pudren."],
  ["p14", "plantas", "¿Más o menos cuántos días tarda el tomate en dar cosecha después del trasplante?", ["Unos 90 días", "Unos 15 días", "Unos 30 días", "Dos años"], 0, "Unos 90 días; luego se cosecha por racimos varias semanas."],
  ["p16", "plantas", "¿Por qué conviene sembrar cilantro un poco cada 3 semanas?", ["Para tener siempre, porque se espiga rápido", "Porque se muere si no", "Porque así crece más alto", "No conviene"], 0, "Sembrar escalonado da cilantro fresco todo el tiempo."],
  ["p17", "plantas", "¿Qué significa que el cilantro \"se espiga\"?", ["Que florece y sus hojas se ponen duras", "Que lo atacó una plaga", "Que se secó la raíz", "Que está listo para trasplantar"], 0, "Pasa con el calor o la sequía: se va a flor y deja de dar hojas tiernas."],
  ["p18", "plantas", "¿Qué es \"ralear\" la zanahoria?", ["Sacar algunas plantitas para que las demás tengan espacio", "Regarla mucho", "Cortarle las hojas", "Echarle ceniza"], 0, "Si quedan muy juntas, las raíces salen delgadas y torcidas."],
  ["p19", "plantas", "¿Cuántos días necesita el fríjol para dar grano seco?", ["Unos 90 días", "Unos 10 días", "Unos 300 días", "Unos 30 días"], 0, "Unos 90 días: florece, llena vainas y luego se seca el grano."],
  ["p20", "plantas", "¿Qué etapa viene justo antes de que el tomate dé frutos?", ["La floración", "La germinación", "El semillero", "El raleo"], 0, "Primero salen las flores; de cada flor polinizada nace un tomate."],
  ["p21", "plantas", "¿Qué tiene de especial la raíz del fríjol?", ["Guarda nitrógeno del aire en unos nódulos y abona el suelo", "Es venenosa", "Se come como la zanahoria", "No tiene raíz"], 0, "Con ayuda de unas bacterias, el fríjol toma nitrógeno del aire y lo deja en el suelo."],
  ["p22", "plantas", "¿Por qué el cilantro florecido ayuda a la huerta?", ["Sus florecitas atraen insectos aliados", "Espanta a las gallinas", "Da sombra", "No ayuda"], 0, "Mariquitas, avispitas y sírfidos visitan sus flores."],
  ["p23", "plantas", "¿Cuál es el mejor momento para cosechar la lechuga?", ["Cuando forma su cabeza y antes de que florezca", "Cuando ya tiene flores", "Apenas nace", "Cuando se pone amarilla"], 0, "Si florece, se vuelve amarga."],

  // ── Buenas y malas vecinas ──
  ["v01", "vecinas", "¿Qué planta es buena vecina de la zanahoria porque confunde a la mosca de la zanahoria?", ["La cebolla", "El eneldo", "La papa", "El hinojo"], 0, "El olor de la cebolla confunde a la mosca de la zanahoria (y la zanahoria ayuda a la cebolla)."],
  ["v02", "vecinas", "¿Qué planta ayuda a alejar la mosca blanca del tomate?", ["La albahaca", "La papa", "El hinojo", "El girasol"], 0, "La albahaca al lado del tomate ayuda contra la mosca blanca."],
  ["v03", "vecinas", "¿Por qué no se siembra tomate al lado de la papa?", ["Son de la misma familia y se pasan la gota (tizón)", "Porque la papa le da sombra", "Porque se mezclan los sabores", "Sí se puede, no pasa nada"], 0, "Comparten enfermedades como la gota."],
  ["v04", "vecinas", "¿Qué planta frena el crecimiento de casi todas las plantas cercanas?", ["El hinojo", "La lechuga", "El rábano", "La caléndula"], 0, "El hinojo es mal vecino de casi todos: mejor en un rincón aparte."],
  ["v05", "vecinas", "¿Qué son las \"tres hermanas\"?", ["Maíz, fríjol y ahuyama sembrados juntos", "Tres lechugas", "Tomate, papa y ají", "Tres mariquitas"], 0, "El maíz es tutor, el fríjol abona y la ahuyama cubre el suelo."],
  ["v06", "vecinas", "En las tres hermanas, ¿para qué sirve el maíz?", ["De tutor para que el fríjol suba", "Para dar sombra al rábano", "Para espantar pájaros", "Para nada"], 0, "El fríjol se enreda en el tallo del maíz."],
  ["v07", "vecinas", "¿Por qué no se siembran juntos el fríjol y la cebolla?", ["Se frenan el uno al otro", "Porque el fríjol da sombra", "Porque se pasan los pulgones", "Sí se pueden sembrar juntos"], 0, "La cebolla frena al fríjol (y a la arveja)."],
  ["v08", "vecinas", "¿Qué flor atrae aliados y protege contra los nematodos?", ["La caléndula", "La rosa", "La orquídea", "El girasol"], 0, "La caléndula es una gran compañera para casi toda la huerta."],
  ["v09", "vecinas", "¿Qué es la asociación de cultivos?", ["Sembrar juntas plantas que se ayudan", "Sembrar una sola planta en toda la huerta", "Usar venenos juntos", "Regar con otra huerta"], 0, "Unas plantas protegen, abonan o dan sombra a otras."],
  ["v11", "vecinas", "¿Por qué no se siembra rábano junto a repollo o brócoli?", ["Son de la misma familia y comparten plagas", "Porque el rábano es muy alto", "Porque se ponen amargos", "Sí se puede siempre"], 0, "Todos son crucíferas: atraen las mismas pulguillas y gusanos."],
  ["v12", "vecinas", "¿Por qué el girasol no es buen vecino de la lechuga?", ["Suelta sustancias por la raíz que la frenan", "Porque se la come", "Porque atrae babosas", "Sí es buen vecino"], 0, "Algunas plantas frenan a otras con lo que sueltan sus raíces."],
  ["v13", "vecinas", "¿Qué es rotar los cultivos?", ["No sembrar lo mismo en la misma cama una y otra vez", "Girar las plantas para que les dé el sol", "Cambiar de regadera", "Mover la huerta de lugar"], 0, "Rotar evita que se acumulen plagas y que el suelo se canse."],

  // ── Abonos ──
  ["a01", "abonos", "¿Qué es el compost?", ["Restos de cocina y hojas que se descomponen y se vuelven tierra negra", "Un veneno para plagas", "Una semilla", "Un tipo de agua"], 0, "En 2 a 3 meses los restos se vuelven abono que huele a bosque."],
  ["a02", "abonos", "¿Cuál de estos NO se echa a la compostera de la huerta?", ["Carne y huesos", "Cáscaras de fruta", "Hojas secas", "Cuncho de café"], 0, "La carne huele mal y atrae ratas y moscas."],
  ["a03", "abonos", "¿Cada cuánto conviene voltear el compost?", ["Cada semana", "Nunca", "Cada año", "Cada hora"], 0, "Voltearlo le da aire y lo hace más rápido."],
  ["a04", "abonos", "¿Cómo debe estar la mezcla del compost?", ["Húmeda como una esponja exprimida", "Seca como arena", "Encharcada", "Congelada"], 0, "Ni muy seca ni muy mojada: así trabajan los microorganismos."],
  ["a05", "abonos", "¿Quiénes hacen el humus de lombriz?", ["Las lombrices rojas californianas", "Las gallinas", "Las hormigas", "Los sapos"], 0, "Comen restos de cocina y dejan un abono muy rico."],
  ["a06", "abonos", "¿Qué es el bocashi?", ["Un abono fermentado de origen japonés", "Una plaga", "Una herramienta", "Una flor"], 0, "Se hace con estiércol seco, cascarilla, salvado, melaza y levadura."],
  ["a07", "abonos", "¿En cuánto tiempo está listo el bocashi?", ["De 2 a 3 semanas", "En un día", "En 2 años", "Nunca"], 0, "Fermenta rápido: de 2 a 3 semanas."],
  ["a08", "abonos", "¿Qué nutriente da sobre todo el purín de ortiga?", ["Nitrógeno, para las hojas", "Azúcar", "Sal", "Ninguno"], 0, "Además fortalece las plantas contra los pulgones."],
  ["a09", "abonos", "¿Cómo se usa el purín de ortiga como abono?", ["Diluido, 1 parte en 10 de agua", "Puro, sin agua", "Se toma", "Se quema"], 0, "Siempre diluido y regado al pie."],
  ["a10", "abonos", "¿Qué aporta la ceniza de madera?", ["Potasio para frutos y raíces", "Mucho nitrógeno", "Agua", "Nada"], 0, "Sirve a tomate y zanahoria; usada muy poquita."],
  ["a11", "abonos", "¿Qué ceniza NO se debe usar en la huerta?", ["La de papel impreso o carbón con químicos", "La de leña", "La de hojas secas", "Todas sirven"], 0, "Solo ceniza fría de leña limpia."],
  ["a12", "abonos", "¿Para qué sirve la cáscara de huevo molida?", ["Da calcio al tomate y evita la mancha negra del fruto", "Mata las mariquitas", "Hace crecer las raíces moradas", "Para nada"], 0, "El calcio, con riego parejo, evita la pudrición apical."],
  ["a13", "abonos", "¿Qué es un abono verde?", ["Sembrar plantas como fríjol o avena y luego dejarlas sobre la cama", "Pintar el abono de verde", "Un abono químico", "Hojas de lechuga podridas"], 0, "Se cortan antes de florecer del todo y devuelven nitrógeno al suelo."],
  ["a14", "abonos", "¿Qué pasa si al tomate le echas demasiado nitrógeno?", ["Da mucha hoja y pocos tomates", "Da tomates gigantes", "Se vuelve azul", "Nada"], 0, "El exceso de nitrógeno hace follaje, no frutos."],
  ["a15", "abonos", "¿Qué necesita más el tomate cuando empieza a florecer?", ["Potasio", "Sal", "Azúcar", "Nada"], 0, "Ceniza (poca) o compost de cáscaras de plátano le ayudan."],
  ["a18", "abonos", "¿Por qué una planta bien alimentada se enferma menos?", ["Porque está fuerte y resiste mejor las plagas", "Porque las plagas no la ven", "Porque crece de noche", "No es cierto"], 0, "Un suelo sano da plantas fuertes."],

  // ── Animales aliados ──
  ["al01", "aliados", "¿Qué come la mariquita?", ["Pulgones", "Hojas de lechuga", "Tomates", "Semillas"], 0, "Un adulto y su larva comen decenas de pulgones al día."],
  ["al02", "aliados", "¿Cómo es la larva de la mariquita?", ["Como un pequeño caimán gris con manchas naranjas", "Como un gusano blanco", "Igual a la mariquita adulta", "Como una mariposa"], 0, "¡No la confundas con una plaga! También come pulgones."],
  ["al03", "aliados", "Las avispas parasitoides...", ["Son diminutas, no pican a las personas y controlan plagas", "Pican muy fuerte", "Se comen los tomates", "Hacen miel"], 0, "Ponen sus huevos dentro de pulgones o de huevos de polilla."],
  ["al04", "aliados", "¿Qué hace la avispita Trichogramma?", ["Pone sus huevos dentro de los huevos de la polilla", "Poliniza las lechugas", "Come hojas", "Hace panales"], 0, "Así de esos huevos no nacen gusanos."],
  ["al05", "aliados", "¿A qué insecto le dicen \"el león de los pulgones\"?", ["A la larva de la crisopa", "A la hormiga", "A la mosca blanca", "Al grillo"], 0, "La larva de crisopa come pulgones, mosca blanca y trips."],
  ["al06", "aliados", "¿Qué son los sírfidos?", ["Moscas que parecen abejas y cuyas larvas comen pulgones", "Una enfermedad", "Gusanos del suelo", "Pájaros"], 0, "Sus adultos visitan flores y sus larvas cazan pulgones."],
  ["al07", "aliados", "¿Por qué no debemos destruir las telas de araña en la huerta?", ["Porque las arañas atrapan moscas y polillas", "Porque son bonitas", "Porque dan sombra", "Sí hay que destruirlas"], 0, "Las arañas son cazadoras aliadas."],
  ["al08", "aliados", "¿Cuándo pueden las gallinas escarbar una cama de la huerta?", ["Antes de sembrar o después de cosechar", "Cuando hay plántulas", "Cuando el tomate tiene frutos", "Nunca"], 0, "Con plantas pequeñas se las comen; con la cama vacía la limpian de gusanos."],
  ["al09", "aliados", "¿Qué plagas comen las gallinas?", ["Gusanos trozadores, babosas y larvas", "Mariquitas", "Lombrices de compost solamente", "Ninguna"], 0, "También comen semillas de maleza."],
  ["al10", "aliados", "¿Qué comen los sapos y las ranas en la huerta?", ["Babosas, caracoles e insectos", "Lechugas", "Semillas de tomate", "Compost"], 0, "Cazan de noche."],
  ["al11", "aliados", "¿Cómo atraemos sapos a la huerta?", ["Con un rincón húmedo, sombreado, con piedras", "Con luz fuerte toda la noche", "Con veneno", "Con sal"], 0, "Necesitan humedad y escondites."],
  ["al12", "aliados", "¿Cómo ayudan los murciélagos a la huerta?", ["Comen polillas que salen de noche", "Comen tomates", "Riegan las plantas", "No ayudan"], 0, "Las polillas son las mamás de muchos gusanos."],
  ["al13", "aliados", "¿Cómo ayudan las aves a la huerta?", ["Comen gusanos, orugas y saltamontes", "Siembran tomates", "Abonan con hojas", "Nunca ayudan"], 0, "Pon un bebedero con agua limpia; protege las semillas recién sembradas con malla."],
  ["al14", "aliados", "¿Qué hacen las lombrices por el suelo?", ["Lo airean y lo dejan sano y fértil", "Se comen las raíces", "Lo secan", "Nada"], 0, "No comen plagas, pero hacen un suelo vivo."],
  ["al15", "aliados", "¿Qué es el control biológico?", ["Usar animales aliados para controlar las plagas", "Usar venenos fuertes", "Cortar todas las plantas", "Contar las plagas"], 0, "Es dejar que la naturaleza trabaje a nuestro favor."],
  ["al16", "aliados", "Si usamos venenos en la huerta, ¿qué pasa con los aliados?", ["También mueren", "Se vuelven más fuertes", "No les pasa nada", "Se van a vivir a la cocina"], 0, "Por eso los venenos son el último recurso, o mejor ninguno."],
  ["al18", "aliados", "¿Por qué son importantes las abejas en la huerta?", ["Polinizan las flores para que haya frutos", "Se comen los pulgones", "Riegan", "Hacen compost"], 0, "Sin polinización, el tomate o el fríjol no dan fruto."],

  // ── Plagas y remedios ──
  ["pl01", "plagas", "¿Qué son los pulgones?", ["Insectos pequeños que chupan la savia", "Pájaros", "Hongos", "Semillas"], 0, "Se juntan en los brotes y debajo de las hojas."],
  ["pl02", "plagas", "¿Qué es lo PRIMERO que hacemos ante una plaga?", ["Revisar, recoger a mano y atraer aliados", "Echar veneno fuerte", "Arrancar toda la cama", "Nada, esperar"], 0, "El remedio es lo último, después de recoger y atraer aliados."],
  ["pl03", "plagas", "¿A qué hora se aplican los remedios naturales?", ["Al atardecer", "A mediodía con sol fuerte", "Cuando llueve", "A cualquier hora"], 0, "El sol no quema las hojas mojadas y las abejas ya no vuelan."],
  ["pl04", "plagas", "¿Con quién se preparan y aplican los remedios?", ["Siempre con un adulto", "Solo", "Con un amigo de 5 años", "Con nadie"], 0, "Con guantes y lavándose las manos después."],
  ["pl05", "plagas", "¿Contra qué sirve el jabón potásico?", ["Pulgón, mosca blanca, trips y cochinilla", "Contra las lombrices", "Contra el sol", "Contra las abejas"], 0, "Se rocía por debajo de las hojas al atardecer."],
  ["pl07", "plagas", "¿Qué es el Bt (Bacillus thuringiensis)?", ["Una bacteria natural que solo afecta a orugas y gusanos", "Un veneno para todo", "Un abono", "Una semilla"], 0, "No hace daño a personas, aves, abejas ni mariquitas."],
  ["pl08", "plagas", "¿Qué hay que tener en cuenta con el remedio de ajo y ají?", ["Usar guantes y no tocarse los ojos", "Tomárselo", "Echarlo a mediodía", "Nada"], 0, "El ají pica mucho en los ojos y la piel."],
  ["pl09", "plagas", "¿Quién puede preparar el caldo bordelés?", ["Solo un adulto, con guantes", "Cualquier niño", "Nadie, es una comida", "Las gallinas"], 0, "Lleva sulfato de cobre: es tóxico si se traga."],
  ["pl10", "plagas", "¿Contra qué sirve el caldo bordelés?", ["Contra hongos como la gota del tomate", "Contra las mariquitas", "Contra la sed", "Contra el viento"], 0, "Es un fungicida, para hongos."],
  ["pl11", "plagas", "¿Cuándo se recogen las babosas y caracoles?", ["Al anochecer", "A mediodía", "Nunca", "Solo en vacaciones"], 0, "Salen cuando está oscuro y húmedo."],
  ["pl12", "plagas", "¿Qué barrera frena a las babosas?", ["Un anillo de ceniza o cáscara de huevo molida", "Un vaso de leche", "Una cinta roja", "Una piedra lisa"], 0, "No les gusta arrastrarse sobre cosas ásperas y secas."],
  ["pl13", "plagas", "¿De qué color es la trampa pegajosa para la mosca blanca?", ["Amarilla", "Negra", "Blanca", "Verde"], 0, "El amarillo las atrae; la azul sirve para los trips."],
  ["pl15", "plagas", "¿Qué hace el gusano trozador?", ["Corta las plantitas al pie, cerca del suelo", "Poliniza", "Hace compost", "Come pulgones"], 0, "Búscalo al pie de la planta y recógelo."],
  ["pl16", "plagas", "Las hojas con \"caminitos\" por dentro tienen...", ["Minador de hojas", "Exceso de agua", "Demasiado sol", "Mariquitas"], 0, "Son larvitas: corta esas hojas y sácalas de la huerta."],
  ["pl17", "plagas", "¿Qué es la gota o tizón del tomate?", ["Una enfermedad causada por un hongo", "Un insecto", "Un abono", "Una gota de agua"], 0, "Aparece con humedad: manchas cafés en hojas y frutos."],
  ["pl18", "plagas", "¿Cómo evitamos los hongos en las hojas al regar?", ["Regando al pie y en la mañana", "Mojando las hojas de noche", "Regando con agua sucia", "No regando nunca"], 0, "Las hojas mojadas de noche son la casa de los hongos."],
  ["pl19", "plagas", "¿Qué hace la pulguilla en el rábano?", ["Huequitos en las hojas", "Lo pinta de azul", "Lo hace crecer", "Nada"], 0, "Son escarabajitos que saltan; ayuda la tierra húmeda y una malla fina."],
  ["pl20", "plagas", "¿Por qué no se dejan en el suelo las zanahorias que arrancas al ralear?", ["Su olor atrae a la mosca de la zanahoria", "Porque se vuelven a sembrar", "Porque las gallinas se enferman", "Da igual"], 0, "Llévalas al compost."],
  ["pl21", "plagas", "¿Qué remedio sirve contra pulgones y además abona?", ["El purín de ortiga", "El caldo bordelés", "La sal", "El cloro"], 0, "Fortalece la planta y la alimenta."],
  ["pl23", "plagas", "Antes de rociar un remedio en toda la planta, ¿qué hacemos?", ["Probar en una sola hoja y esperar un día", "Rociar el doble", "Nada", "Pedirle permiso a la planta"], 0, "Así sabemos si la planta lo tolera."],
  ["pl25", "plagas", "¿Por qué en la huerta escolar no usamos venenos químicos de síntesis?", ["Matan a los aliados y son peligrosos para nosotros", "Porque son baratos", "Porque huelen bien", "Sí los usamos"], 0, "Nuestra huerta es agroecológica."],

  // ── Suelo, agua y cuidados ──
  ["s01", "suelo", "¿Cada cuánto se riega la mayoría de los cultivos de nuestra huerta?", ["Cada 2 días", "Una vez al mes", "Cada hora", "Nunca"], 0, "Cada 2 días, y el fríjol cada 3, según el clima."],
  ["s02", "suelo", "¿Cuál es el mejor momento del día para regar?", ["Temprano en la mañana", "A mediodía con sol fuerte", "A medianoche", "Da igual"], 0, "El agua no se evapora tan rápido y las hojas se secan durante el día."],
  ["s03", "suelo", "Si llovió bastante, ¿hay que regar ese día?", ["No, ya tienen agua", "Sí, el doble", "Sí, siempre", "Hay que secarlas"], 0, "Revisa con el dedo: si la tierra está húmeda, no riegues."],
  ["s04", "suelo", "¿Cómo sabemos si una cama necesita agua?", ["Metemos el dedo: si la tierra está seca a 2 cm, toca regar", "Mirando el cielo", "Oliendo las hojas", "Contando las plantas"], 0, "El dedo es el mejor medidor de humedad."],
  ["s05", "suelo", "¿Qué pasa si encharcamos una cama?", ["Las raíces se ahogan y salen hongos", "Crecen más rápido", "Nada", "Dan más frutos"], 0, "Las raíces también necesitan aire."],
  ["s06", "suelo", "¿Qué es el mulch o acolchado?", ["Cubrir el suelo con hojas secas o paja", "Un tipo de semilla", "Un insecto", "Una herramienta"], 0, "Guarda la humedad, frena la maleza y alimenta a las lombrices."],
  ["s07", "suelo", "¿Por qué no se deja el suelo desnudo?", ["Se seca, se lava con la lluvia y pierde vida", "Porque se ve feo", "Porque lo pisan", "Sí se debe dejar desnudo"], 0, "Un suelo cubierto es un suelo vivo."],
  ["s08", "suelo", "¿Qué necesita una planta para hacer su alimento (fotosíntesis)?", ["Luz, agua y aire", "Solo azúcar", "Solo tierra", "Música"], 0, "Con la luz del sol, el agua y el aire fabrica su alimento."],
  ["s10", "suelo", "¿Qué es la maleza?", ["Plantas que crecen donde no las sembramos y compiten", "Una plaga de insectos", "Un abono", "Una flor de adorno"], 0, "Se saca con la mano, sobre todo cuando las plantas son pequeñas."],
  ["s11", "suelo", "¿A qué profundidad se siembra una semilla, más o menos?", ["2 o 3 veces su tamaño", "Un metro", "Encima del suelo sin tapar", "10 veces su tamaño"], 0, "Las semillas pequeñas van casi en la superficie."],
  ["s12", "suelo", "¿Para qué sirve un semillero?", ["Para cuidar las plantitas hasta que estén fuertes", "Para guardar herramientas", "Para hacer compost", "Para las gallinas"], 0, "Luego se trasplantan a la cama."],
  ["s14", "suelo", "¿Por qué escribimos en la bitácora cada riego y cosecha?", ["Para saber qué pasó, cuándo y quién lo hizo", "Para gastar papel", "Porque es obligatorio sin razón", "No sirve"], 0, "La bitácora nos ayuda a aprender y a cuidar mejor la huerta."],
  ["s15", "suelo", "¿Qué hacemos con las plantas enfermas que sacamos?", ["Las sacamos de la huerta, lejos de las sanas", "Las dejamos en la cama", "Se las damos a las otras plantas", "Las enterramos al lado"], 0, "Así no contagian a las demás."]
];

export const QUIZ_QUESTIONS = RAW.map(([id, cat, q, options, answer, why]) => ({ id, cat, q, options, answer, why }));
