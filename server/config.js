'use strict';
// Valores del juego. Cambia aquí los números para ajustar la partida y vuelve a arrancar el servidor.

module.exports = {
  // Tamaños de mapa que el máster puede elegir en la sala de espera (el de siempre es `normal`).
  //   cols, rows: casillas de ancho y de alto.
  //   pondScale: tamaño de los estanques respecto al mapa Normal (en el Pequeño son algo menores; en el Grande, algo mayores).
  //   landmarkClearance: casillas libres de muros alrededor del estanque central.
  MAP_SIZES: {
    small: { cols: 24, rows: 18, pondScale: 0.7, landmarkClearance: 2 },
    normal: { cols: 40, rows: 30, pondScale: 1, landmarkClearance: 4 },
    large: { cols: 60, rows: 45, pondScale: 1.25, landmarkClearance: 5 },
  },
  DEFAULT_MAP_SIZE: 'normal',

  BOMB_SECONDS: 30,       // segundos que tarda la bomba en explotar
  // Tutorial («Aprender a jugar»): partida contra un bot en el mapa pequeño, con una bomba más lenta para que dé
  // tiempo a probar cada paso (moverse, esprintar, pisar un gadget y pasar la bomba). Sin zona que se encoge.
  TUTORIAL_BOMB_SECONDS: 60,
  // Modo «Bomba caliente» (sesión 45): las reglas de Pasa la bomba, pero cada pase le quita segundos a la bomba, así que
  // pasarla sin parar la acelera. El pase nunca la deja por debajo de HOT_BOMB_MIN_LEFT, para que quien la recibe
  // (que se queda parado RECEIVE_STUN) tenga siempre un momento para reaccionar.
  HOT_BOMB_PASS_PENALTY: 1,
  HOT_BOMB_MIN_LEFT: 2,
  // Dos bombas a la vez (Pasa la bomba): cada una tiene su temporizador y su portador, y nadie lleva las dos.
  // Se juegan dos desde el principio si la sala tiene al menos estos jugadores, y la segunda solo se vuelve a repartir
  // mientras queden vivos al menos tantos (con menos, tras explotar, sigue una sola bomba).
  TWO_BOMBS_MIN_PLAYERS: 6,
  BOMB_TYPES: ['standard', 'frozen', 'explosive', 'mystery'],
  FROZEN_RADIUS: 210,     // radio de jugadores ralentizados por la bomba congelada
  FROZEN_SECONDS: 3,      // duración de la ralentización de la bomba congelada
  EXPLOSIVE_RADIUS: 150,  // radio de eliminación de la bomba explosiva
  COIN_RUSH_SECONDS: 90,  // duración del modo Coin Rush
  COIN_RUSH_LEVEL_COUNT: 10, // rutas de plataformas disponibles en Coin Rush
  COIN_ROUTE_SPEED: 250,   // velocidad horizontal del personaje en las rutas
  COIN_ROUTE_JUMP_SPEED: 590, // impulso vertical al saltar
  COIN_ROUTE_GRAVITY: 1550, // gravedad de las rutas, en píxeles por segundo al cuadrado
  COIN_ROUTE_PLAYER_HEIGHT: 40, // altura de la figura para colisiones y aterrizajes
  COIN_ROUTE_PLAYER_RADIUS: 13, // ancho del personaje para colisiones laterales
  COINS_PER_100_FREE: 6.68, // monedas visibles al mismo tiempo, por cada 100 casillas libres del mapa (en Normal, unas 44)
  COIN_RESPAWN_SECONDS: 2.5, // segundos para que reaparezca una moneda recogida
  RECONNECT_GRACE_SECONDS: 15, // segundos que el servidor guarda a un jugador desconectado (por ejemplo, al refrescar la página) antes de sacarlo de la sala
  START_COUNTDOWN: 3,     // segundos de espera al empezar, antes de repartir la primera bomba
  EXPLOSION_PAUSE: 3,     // segundos entre una explosión y la bomba siguiente
  BOMB_SPEED: 1.15,       // quien lleva la bomba corre un poco más (x1,15) para poder alcanzar a los demás
  PASS_IMMUNITY: 1,       // segundos en los que quien acaba de pasar la bomba no puede recibirla
  RECEIVE_STUN: 0.5,      // segundos que se queda parado quien recibe la bomba (da ventaja al que huye)

  TRAP_SECONDS: 1.5,      // trampa de oso: segundos sin poder moverse
  GUM_FACTOR: 0.5,        // chicle: velocidad multiplicada por este valor
  GUM_SECONDS: 3,         // chicle: duración
  BOOST_FACTOR: 1.5,      // acelerador: velocidad multiplicada por este valor
  BOOST_SECONDS: 3,       // acelerador: duración
  // Cantidad de gadgets: siempre por cada 100 casillas libres del mapa generado, así que crecen y bajan con su tamaño.
  // Calibrados para que el mapa Normal (40×30) tenga 4 de cada tipo básico y 2 de cada objeto propio de un modo (la mitad
  // que hasta la sesión 45, porque el alumno vio el mapa demasiado lleno). Siempre hay al menos 1 de cada tipo.
  GADGETS_PER_TYPE: 0.605, // gadgets de cada tipo (trampa, chicle y acelerador), por cada 100 casillas libres
  LENS_GADGETS: 0.305,     // lupas (solo en Pasa la bomba), por cada 100 casillas libres
  MAGNET_GADGETS: 0.305,   // imanes (solo en Coin Rush), por cada 100 casillas libres
  LENS_MAGNET_MIN: 2,     // mínimo de lupas y de imanes por mapa (el Pequeño se quedaba con uno solo para hasta 8 jugadores)
  ICE_GADGETS: 0.605,     // hielos (en los dos modos), por cada 100 casillas libres
  ICE_SECONDS: 3,         // hielo: segundos patinando
  ICE_GRIP: 1.5,          // hielo: lo rápido que obedece el jugador a las teclas (por segundo); más bajo = patina más
  SHIELD_GADGETS: 0.305,   // escudos (solo en Pasa la bomba), por cada 100 casillas libres
  SHIELD_SECONDS: 3,      // escudo: segundos en los que nadie te puede pasar la bomba
  CLOCK_GADGETS: 0.305,    // relojes (solo en Pasa la bomba), por cada 100 casillas libres
  CLOCK_BONUS: 2.5,       // reloj: segundos que suma a la bomba si lo pisa quien la lleva
  CLOCK_PENALTY: 0.5,     // reloj: segundos que resta a la bomba si lo pisa otro jugador
  MAGNET_SECONDS: 5,      // imán: segundos recogiendo solas las monedas cercanas
  MAGNET_RADIUS: 1.75,    // imán: distancia, en casillas, a la que recoge las monedas
  SWAP_GADGETS: 0.305,     // intercambios (solo en Pasa la bomba), por cada 100 casillas libres
  SWAP_IMMUNITY: 1,       // intercambio: segundos en los que ninguno de los dos puede recibir la bomba tras cambiar de sitio
  DOUBLE_GADGETS: 0.305,   // monedas dobles (solo en Coin Rush), por cada 100 casillas libres
  DOUBLE_SECONDS: 5,      // moneda doble: segundos en los que cada moneda recogida vale 2
  FOG_GADGETS: 0.305,      // nieblas (solo en Pasa la bomba), por cada 100 casillas libres
  FOG_SECONDS: 4,         // niebla: segundos en los que los demás jugadores no te ven (salvo si llevas una bomba)
  JUMP_GADGETS: 0.305,     // saltos (en los dos modos), por cada 100 casillas libres
  JUMP_TILES: 3,          // salto: casillas que te lanza hacia donde te mueves, por encima de los muros
  JUMP_MAX_STORED: 1,     // salto: cuántos se pueden llevar guardados (con uno guardado, los demás no se recogen)
  LENS_SECONDS: 4,        // lupa: segundos viendo a todos en el minimapa (aunque lleves la bomba) y con flechas hacia ellos
  // Corrector de la densidad según el tema: el desierto tiene muros más grandes y menos casillas libres que el bosque o las ruinas.
  // Con él, el mapa Normal de cada tema conserva la misma cantidad de gadgets y monedas que antes de existir los tamaños.
  // La playa tiene un tercio de mar (menos casillas libres) y la jungla muros pequeños; calibradas el 20-12-2026.
  THEME_DENSITY: { forest: 0.96, desert: 1.19, ruins: 0.9, beach: 1.7, jungle: 0.92 },
  POND_TELEPORT_COOLDOWN: 1.5, // estanques: pausa antes de poder teletransportarse otra vez

  SPRINT_FACTOR: 1.6,     // esprint (tecla Espacio): velocidad multiplicada por este valor
  SPRINT_SECONDS: 1.5,    // esprint: cuánto dura
  SPRINT_COOLDOWN: 6,     // esprint: segundos de recarga desde que termina hasta que se puede repetir

  // Zona segura que se encoge (solo en Pasa la bomba). Empieza cuando quedan SHRINK_ALIVE_MAX jugadores vivos o menos
  // (y ya ha habido una eliminación) o cuando la partida lleva SHRINK_AFTER_SECONDS. Quien queda fuera no muere: lo recoloca
  // el servidor en la casilla libre más cercana de la zona. Los pasos son proporcionales, así que sirve en los tres tamaños.
  SHRINK_ENABLED: true,
  SHRINK_ALIVE_MAX: 3,      // con tantos jugadores vivos o menos, la zona empieza a encogerse
  SHRINK_AFTER_SECONDS: 90, // o cuando la partida lleva tantos segundos
  SHRINK_WARN_SECONDS: 6,   // aviso previo a cada paso: la zona nueva se ve marcada antes de aplicarse
  SHRINK_STEP_SECONDS: 15,  // segundos entre un paso y el siguiente (aviso incluido)
  SHRINK_STEPS: 5,          // pasos hasta la zona mínima
  SHRINK_MIN_FRACTION: 0.4, // la zona mínima mide esta fracción del ancho y del alto del mapa

  BOT_THINK_SECONDS: 0.25, // bots: cada cuántos segundos vuelven a decidir adónde ir (más alto = más lentos de reflejos)
  BOT_MISTAKE_CHANCE: 0.12, // bots: probabilidad de saltarse una decisión y seguir como iban (más alto = más torpes)
  BOT_SPRINT_TILES: 6,    // bots: usan el esprint cuando el objetivo o el peligro está a menos de estas casillas
};
