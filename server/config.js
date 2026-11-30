'use strict';
// Valores del juego. Cambia aquí los números para ajustar la partida y vuelve a arrancar el servidor.

module.exports = {
  BOMB_SECONDS: 30,       // segundos que tarda la bomba en explotar
  BOMB_TYPES: ['standard', 'frozen', 'explosive', 'mystery'],
  FROZEN_RADIUS: 210,     // radio de jugadores ralentizados por la bomba congelada
  FROZEN_SECONDS: 3,      // duración de la ralentización de la bomba congelada
  EXPLOSIVE_RADIUS: 150,  // radio de eliminación de la bomba explosiva
  COIN_RUSH_SECONDS: 90,  // duración del modo Coin Rush
  COINS_ON_MAP: 44,       // monedas visibles al mismo tiempo
  COIN_RESPAWN_SECONDS: 2.5, // segundos para que reaparezca una moneda recogida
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
  GADGETS_PER_TYPE: 8,    // cuántos gadgets de cada tipo hay en el mapa
  LENS_GADGETS: 4,        // lupas en el mapa (solo en Pasa la bomba)
  MAGNET_GADGETS: 4,      // imanes en el mapa (solo en Coin Rush)
  ICE_GADGETS: 8,         // hielos en el mapa (en los dos modos)
  ICE_SECONDS: 3,         // hielo: segundos patinando
  ICE_GRIP: 1.5,          // hielo: lo rápido que obedece el jugador a las teclas (por segundo); más bajo = patina más
  SHIELD_GADGETS: 4,      // escudos en el mapa (solo en Pasa la bomba)
  SHIELD_SECONDS: 3,      // escudo: segundos en los que nadie te puede pasar la bomba
  CLOCK_GADGETS: 4,       // relojes en el mapa (solo en Pasa la bomba)
  CLOCK_BONUS: 2.5,       // reloj: segundos que suma a la bomba si lo pisa quien la lleva
  CLOCK_PENALTY: 0.5,     // reloj: segundos que resta a la bomba si lo pisa otro jugador
  MAGNET_SECONDS: 5,      // imán: segundos recogiendo solas las monedas cercanas
  MAGNET_RADIUS: 1.75,    // imán: distancia, en casillas, a la que recoge las monedas
  LENS_SECONDS: 3,        // lupa: segundos viendo a todos en el minimapa (aunque lleves la bomba) y con flechas hacia ellos
  POND_TELEPORT_COOLDOWN: 1.5, // estanques: pausa antes de poder teletransportarse otra vez

  SPRINT_FACTOR: 1.6,     // esprint (tecla Espacio): velocidad multiplicada por este valor
  SPRINT_SECONDS: 1.5,    // esprint: cuánto dura
  SPRINT_COOLDOWN: 6,     // esprint: segundos de recarga desde que termina hasta que se puede repetir

  BOT_THINK_SECONDS: 0.25, // bots: cada cuántos segundos vuelven a decidir adónde ir (más alto = más lentos de reflejos)
  BOT_MISTAKE_CHANCE: 0.12, // bots: probabilidad de saltarse una decisión y seguir como iban (más alto = más torpes)
  BOT_SPRINT_TILES: 6,    // bots: usan el esprint cuando el objetivo o el peligro está a menos de estas casillas
};
