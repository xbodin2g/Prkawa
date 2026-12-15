import { ExerciseMeta, SpeedGrade } from '../types/brain';

export const EXERCISES_CATALOG: ExerciseMeta[] = [
  {
    id: 'calc20',
    title: 'Calcul Mental 20',
    shortTitle: 'Calcul 20',
    category: 'calcul',
    subtitle: '20 opérations en rafale. Visez le grade Fusée !',
    dsOrigin: 'Classique DS — Calcul 20',
    durationLabel: '30 sec',
  },
  {
    id: 'stroop',
    title: 'Couleurs Trompeuses',
    shortTitle: 'Stroop',
    category: 'logique',
    subtitle: 'Touchez la couleur de l’encre, pas le mot écrit.',
    dsOrigin: 'Classique DS — Test de Stroop',
    durationLabel: '35 sec',
  },
  {
    id: 'memory_numbers',
    title: 'Chiffres Éclair',
    shortTitle: 'Chiffres Éclair',
    category: 'memoire',
    subtitle: 'Mémorisez les cartes puis touchez-les dans l’ordre.',
    dsOrigin: 'Classique DS — Mémoire des chiffres',
    durationLabel: '1 min',
  },
  {
    id: 'lyrics_yt',
    title: 'On a oublié les paroles !',
    shortTitle: 'Paroles YouTube',
    category: 'musique',
    subtitle: 'Écoutez l’extrait YouTube et complétez le trou du refrain.',
    dsOrigin: 'Édition Moderne — API YouTube',
    durationLabel: '2 min',
  },
  {
    id: 'passengers',
    title: 'Le Compte des Passagers',
    shortTitle: 'Passagers',
    category: 'memoire',
    subtitle: 'Les passagers montent et descendent. Combien restent à bord ?',
    dsOrigin: 'Classique DS — Compte des personnes',
    durationLabel: '45 sec',
  },
  {
    id: 'missing_op',
    title: 'Signes Manquants',
    shortTitle: 'Signes ?',
    category: 'calcul',
    subtitle: 'Retrouvez le bon opérateur (+, −, ×) à toute allure.',
    dsOrigin: 'Classique DS — Calcul à trous',
    durationLabel: '40 sec',
  },
  {
    id: 'change_maker',
    title: 'La Monnaie Exacte',
    shortTitle: 'Monnaie',
    category: 'logique',
    subtitle: 'Rendez la monnaie juste avec les pièces et billets.',
    dsOrigin: 'Classique DS — Rendre la monnaie',
    durationLabel: '1 min',
  },
  {
    id: 'memory_words',
    title: 'Mémoire des Mots',
    shortTitle: 'Mots Éclair',
    category: 'memoire',
    subtitle: '20 secondes pour retenir la liste, puis retrouvez-la sans intrus.',
    dsOrigin: 'Classique DS — Mémoire des mots',
    durationLabel: '1 min',
  },
  {
    id: 'pyramid',
    title: 'Pyramide Additive',
    shortTitle: 'Pyramide',
    category: 'calcul',
    subtitle: 'Chaque case vaut la somme des deux briques en dessous.',
    dsOrigin: 'Classique DS — Pyramide',
    durationLabel: '1 min',
  },
  {
    id: 'calc100',
    title: 'Marathon Calcul 50',
    shortTitle: 'Calcul 50',
    category: 'calcul',
    subtitle: 'L’épreuve d’endurance du Professeur. Rythme et sang-froid !',
    dsOrigin: 'Classique DS — Calcul 100 (format poche)',
    durationLabel: '1 min 30',
  },
  {
    id: 'meowdoku',
    title: 'Miaou-doku',
    shortTitle: 'Miaou-doku',
    category: 'logique',
    subtitle: 'Placez chaque chat numéroté 1 fois par ligne, colonne et panier.',
    dsOrigin: 'Logique Cozy — Inspiré de Meowdoku',
    durationLabel: '2 min',
  },
  {
    id: 'color_sort',
    title: 'Tri des Fioles',
    shortTitle: 'Color Sort',
    category: 'logique',
    subtitle: 'Versez les élixirs du labo pour regrouper chaque couleur par fiole.',
    dsOrigin: 'Logique Tactile — Color Sort Puzzle',
    durationLabel: '1 min 30',
  },
];

export function getGreetingQuote(name: string, brainAge: number | null, streak: number): {
  mood: 'happy' | 'teasing' | 'amazed';
  greeting: string;
  quip: string;
} {
  const hour = new Date().getHours();
  let greeting = `Bonjour ${name} !`;
  if (hour >= 18) greeting = `Bonsoir ${name} !`;
  else if (hour >= 12) greeting = `Bon après-midi ${name} !`;

  if (streak >= 5) {
    return {
      mood: 'amazed',
      greeting,
      quip: `${streak} jours d’affilée ! Vos neurones méritent un abonnement VIP au café du labo.`,
    };
  }
  if (brainAge !== null && brainAge <= 25) {
    return {
      mood: 'amazed',
      greeting,
      quip: `Âge cérébral de ${brainAge} ans... Vous allez finir par corriger mes propres équations !`,
    };
  }
  if (brainAge !== null && brainAge >= 55) {
    return {
      mood: 'teasing',
      greeting,
      quip: `${brainAge} ans au dernier test ? Un petit Calcul 20 et un refrain oublié, et on rajeunit ça !`,
    };
  }
  if (hour >= 22 || hour < 6) {
    return {
      mood: 'teasing',
      greeting,
      quip: `Entraînement nocturne ? Promis, mes exercices font moins mal aux yeux qu’un écran bleu sans pause.`,
    };
  }

  const quips = [
    'Prêt à réveiller le cortex préfrontal ? Promis, ça pique moins qu’une douche froide.',
    'Une petite série de calculs ou un trou de mémoire musical ? Votre tampon du jour vous attend !',
    'Saviez-vous que chanter un refrain mobilise la mémoire procédurale ET le rythme ? Testons ça !',
    'Mon stylo plume est prêt, ma tasse d’espresso aussi. On attaque par un échauffement ?',
  ];
  const dayIndex = new Date().getDate() % quips.length;
  return {
    mood: 'happy',
    greeting,
    quip: quips[dayIndex],
  };
}

export function getBrainAgeVerdict(age: number): {
  mood: 'happy' | 'teasing' | 'amazed';
  title: string;
  comment: string;
} {
  if (age <= 22) {
    return {
      mood: 'amazed',
      title: 'Cortex Olympique !',
      comment: '20 ans ! C’est l’âge cérébral idéal. Vous calculez plus vite que mon chronomètre.',
    };
  }
  if (age <= 34) {
    return {
      mood: 'happy',
      title: 'Esprit Affûté',
      comment: 'Très belle réactivité ! Encore deux ou trois séances et vous tutoyez les 20 ans.',
    };
  }
  if (age <= 49) {
    return {
      mood: 'happy',
      title: 'Beau Potentiel',
      comment: 'Votre cerveau est en forme de croisière, mais il garde une marge d’accélération !',
    };
  }
  return {
    mood: 'teasing',
    title: 'Réveil en Douceur',
    comment: 'Vos neurones prenaient visiblement le soleil. Revenez demain tamponner la case pour descendre vite !',
  };
}

export const GRADE_DESCRIPTIONS: Record<SpeedGrade, { emoji: string; label: string; quip: string }> = {
  Fusée: {
    emoji: '🚀',
    label: 'Vitesse Fusée',
    quip: 'Décollage immédiat ! Les professeurs de maths veulent votre secret.',
  },
  TGV: {
    emoji: '🚄',
    label: 'Vitesse TGV',
    quip: 'À pleine vitesse sur les rails de la logique, zéro retard à l’arrivée !',
  },
  Voiture: {
    emoji: '🚗',
    label: 'Vitesse Voiture',
    quip: 'Conduite souple et régulière. Passez la cinquième au prochain essai !',
  },
  Vélo: {
    emoji: '🚲',
    label: 'Vitesse Vélo',
    quip: 'Balade tranquille le nez au vent. Pédalez un poil plus fort demain !',
  },
  Piéton: {
    emoji: '🚶',
    label: 'Vitesse Piéton',
    quip: 'Promenade digestive ! L’important c’est de ne pas s’arrêter en chemin.',
  },
};

export const BRAIN_TIPS: string[] = [
  'Lire à voix haute ou chanter des paroles active simultanément les zones motrices, auditives et mémorielles.',
  'Faire 3 minutes de calcul mental simple augmente le flux sanguin dans le cortex préfrontal.',
  'La régularité bat l’intensité : 5 minutes par jour suffisent pour accumuler vos tampons et progresser.',
  'Alterner logique visuelle (Stroop) et mémoire de travail (Passagers) stimule l’attention sélective.',
];
