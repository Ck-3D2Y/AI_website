// simple dictionary for EN / ES / FR language toggle

export const TEXT = {
  en: {
    logo: 'Thinking Machines',
    tabHistory: 'History',
    tabLab: 'Train & Test AI',
    about: 'About',
    kicker: 'Hack Club Explorables · Interactive Guide',
    heroTitle: 'How did we go from brass gears to AI?',
    heroSub:
      "AI didn't just appear out of nowhere. It started with spinning metal wheels, room-sized vacuum tube calculators, and wired-up dials. Scroll down to see how each machine worked and play with the interactive models.",
    startBtn: 'Start at 1843',
    jumpBtn: 'Train an AI Model →',
    e1Tag: '1843 – 1936 · Mechanical Logic',
    e1Title: '1. Computers used to just turn gears.',
    e1Body:
      'Charles Babbage designed a mechanical calculator out of brass gearwheels. Later, Alan Turing showed that a simple machine reading 0 and 1 off a paper tape could solve any math problem.',
    e2Tag: '1951 · Vacuum Tube Mainframes',
    e2Title: '2. A room-sized computer plays Checkers.',
    e2Body:
      'Early computers were huge steel cabinets packed with glowing glass vacuum tubes. In 1951, Christopher Strachey wrote one of the first AI programs—it played Checkers by searching ahead down a tree of possible moves.',
    e3Tag: '1958 · Mark I Perceptron',
    e3Title: '3. The first physical neural network.',
    e3Body:
      'No Python yet! Frank Rosenblatt wired a 400-pixel camera to motorized dials (potentiometers). When the machine guessed wrong, little motors physically turned the dials to update its weights.',
    e4Tag: '1986 – 2012 · Deep Neural Nets',
    e4Title: '4. Click any node to see how it thinks.',
    e4Body:
      'Modern networks stack layers of nodes. Click any glowing node in the diagram (or use Prev/Next) to inspect its live inputs, weights, and output.',
    e5Tag: 'Today · Transformers',
    e5Title: '5. Attention connects every word at once.',
    e5Body:
      'Instead of reading left-to-right one word at a time, transformers use self-attention so every word can weigh how much it relates to every other word in parallel.',
    labKicker: 'Inspired by Stanford PAI · Interactive ML Lab',
    labTitle: 'Train a real model & test it.',
    labSub:
      'Circles train the model. White-outlined diamonds are held out as a test set to see if it actually learned or just memorized.',
  },
  es: {
    logo: 'Máquinas Pensantes',
    tabHistory: 'Historia',
    tabLab: 'Entrenar IA',
    about: 'Acerca de',
    kicker: 'Hack Club Explorables · Guía Interactiva',
    heroTitle: '¿Cómo pasamos de engranajes de latón a la IA?',
    heroSub:
      'La IA no apareció de la nada. Empezó con ruedas de metal girando, calculadoras de tubos de vacío del tamaño de un cuarto y diales con cables. Baja para ver cómo funcionaba cada máquina y jugar con los modelos.',
    startBtn: 'Empezar en 1843',
    jumpBtn: 'Entrenar un modelo →',
    e1Tag: '1843 – 1936 · Lógica Mecánica',
    e1Title: '1. Las primeras computadoras solo giraban engranajes.',
    e1Body:
      'Charles Babbage diseñó una calculadora mecánica con ruedas de latón. Más tarde, Alan Turing demostró que una máquina leyendo 0 y 1 en una cinta podía resolver cualquier problema matemático.',
    e2Tag: '1951 · Tubos de Vacío',
    e2Title: '2. Una computadora gigante juega Damas.',
    e2Body:
      'Las primeras computadoras eran armarios enormes llenos de tubos de vidrio brillantes. En 1951, Christopher Strachey creó uno de los primeros programas de IA buscando jugadas futuras en un árbol.',
    e3Tag: '1958 · Perceptrón Mark I',
    e3Title: '3. La primera red neuronal física.',
    e3Body:
      '¡Sin Python todavía! Frank Rosenblatt conectó una cámara de 400 píxeles a diales motorizados. Cuando fallaba, pequeños motores giraban los diales físicamente para ajustar sus pesos.',
    e4Tag: '1986 – 2012 · Redes Profundas',
    e4Title: '4. Haz clic en cualquier nodo para ver cómo piensa.',
    e4Body:
      'Las redes modernas apilan capas de nodos. Haz clic en cualquier nodo del diagrama (o usa Anterior/Siguiente) para inspeccionar sus entradas, pesos y salida.',
    e5Tag: 'Hoy · Transformers',
    e5Title: '5. La atención conecta cada palabra a la vez.',
    e5Body:
      'En lugar de leer palabra por palabra, los transformers usan autoatención para que cada palabra evalúe su relación con todas las demás en paralelo.',
    labKicker: 'Inspirado en Stanford PAI · Laboratorio ML',
    labTitle: 'Entrena un modelo real y pruébalo.',
    labSub:
      'Los círculos entrenan el modelo. Los rombos con borde blanco son el conjunto de prueba para ver si aprendió de verdad.',
  },
  fr: {
    logo: 'Machines Pensantes',
    tabHistory: 'Histoire',
    tabLab: 'Entraîner l’IA',
    about: 'À propos',
    kicker: 'Hack Club Explorables · Guide Interactif',
    heroTitle: 'Comment sommes-nous passés des engrenages à l’IA ?',
    heroSub:
      'L’IA n’est pas apparue par magie. Tout a commencé avec des roues en laiton, des calculateurs à tubes à vide et des cadrans câblés. Faites défiler pour manipuler chaque machine.',
    startBtn: 'Commencer en 1843',
    jumpBtn: 'Entraîner un modèle →',
    e1Tag: '1843 – 1936 · Logique Mécanique',
    e1Title: '1. Les premiers ordinateurs tournaient des roues.',
    e1Body:
      'Charles Babbage a conçu une calculatrice mécanique en laiton. Plus tard, Alan Turing a montré qu’une machine lisant des 0 et des 1 sur un ruban pouvait tout calculer.',
    e2Tag: '1951 · Tubes à Vide',
    e2Title: '2. Un ordinateur géant joue aux Dames.',
    e2Body:
      'Les premiers ordinateurs étaient d’immenses armoires remplies de tubes en verre. En 1951, Christopher Strachey a codé une IA explorant un arbre de coups possibles.',
    e3Tag: '1958 · Perceptron Mark I',
    e3Title: '3. Le premier réseau de neurones physique.',
    e3Body:
      'Pas encore de Python ! Frank Rosenblatt a relié une caméra de 400 pixels à des potentiomètres motorisés qui tournaient physiquement pour ajuster les poids.',
    e4Tag: '1986 – 2012 · Réseaux Profonds',
    e4Title: '4. Cliquez sur un nœud pour voir comment il pense.',
    e4Body:
      'Les réseaux modernes empilent des couches de nœuds. Cliquez sur n’importe quel nœud pour inspecter ses entrées, ses poids et sa sortie en direct.',
    e5Tag: 'Aujourd’hui · Transformers',
    e5Title: '5. L’attention relie chaque mot en même temps.',
    e5Body:
      'Au lieu de lire mot à mot, les transformers utilisent l’auto-attention afin que chaque mot pèse ses liens avec tous les autres en parallèle.',
    labKicker: 'Inspiré par Stanford PAI · Labo ML',
    labTitle: 'Entraînez un vrai modèle et testez-le.',
    labSub:
      'Les cercles entraînent le modèle. Les losanges blancs servent de jeu de test pour vérifier qu’il généralise vraiment.',
  },
};
