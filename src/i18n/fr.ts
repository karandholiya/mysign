import type { Text } from './en'

export const fr: Text = {
  tagline: 'Signez. MySign le dit.',
  intro:
    'MySign observe vos signes avec la caméra, affiche le mot en grandes lettres et le dit à voix haute. Tout reste sur cet appareil.',
  back: 'Accueil',
  home: {
    talk: 'Commencer à parler',
    signs: '{count} signes',
    next: 'Les langues des signes indienne et française arrivent ensuite.',
    checkCamera: 'Vérifier ma caméra',
  },
  languages: {
    american: 'Langue des signes américaine',
  },
  talk: {
    empty: 'Faites un signe. Le mot apparaît ici, en anglais.',
    status: {
      loading: 'Chargement des signes…',
      waiting: 'Prêt. Levez les mains et signez.',
      closer: 'Approchez-vous un peu de la caméra.',
      back: 'Reculez un peu.',
      signing: 'Je regarde votre signe…',
      thinking: 'Je cherche le mot…',
      'too-long': 'Un signe à la fois. Baissez les mains après chaque signe.',
    },
    notSure: 'Je ne suis pas sûr. Lequel est-ce ?',
    lookAlikes: 'Ces signes se ressemblent. Lequel est-ce ?',
    noneOfThese: 'Aucun des trois',
    speaking: 'En train de parler',
    repeat: 'Répéter',
    undo: 'Annuler',
    clear: 'Effacer',
    turnVoiceOn: 'Activer la voix',
    turnVoiceOff: 'Couper la voix',
    voiceBlocked: 'Appuyez sur « Répéter » pour l’entendre.',
    voiceMissing:
      'Cet appareil n’a pas de voix anglaise qui fonctionne hors ligne : les mots sont affichés, mais pas prononcés.',
    failed: 'Les signes n’ont pas pu être chargés.',
    tips: 'Faites un signe, puis baissez les mains. MySign a appris avec des personnes qui signaient d’une main en tenant un téléphone : signer d’une main fonctionne donc le mieux.',
    known: 'Voir les {count} signes connus',
  },
  camera: {
    title: 'Vérification de la caméra',
    help: 'Placez-vous pour que votre tête, vos épaules et vos deux mains soient visibles, avec la lumière devant vous.',
    videoLabel: 'Votre caméra, en miroir',
    starting: 'Démarrage de la caméra et chargement des modèles…',
    retry: 'Réessayer',
    problems: {
      blocked:
        'La caméra est bloquée. Autorisez-la avec l’icône de caméra dans la barre d’adresse, puis réessayez.',
      missing: 'Aucune caméra trouvée. Branchez-en une, puis réessayez.',
      busy: 'La caméra ne répond pas. Fermez les autres applications qui l’utilisent, puis réessayez.',
      insecure: 'Le navigateur n’autorise la caméra que sur une adresse sécurisée (https).',
      unknown: 'La caméra n’a pas pu démarrer. Réessayez ou redémarrez le navigateur.',
      'model-failed':
        'Les modèles de suivi n’ont pas pu démarrer. Réessayez, ou utilisez Chrome ou Edge.',
    },
    leftHand: 'Main gauche',
    rightHand: 'Main droite',
    body: 'Haut du corps',
    face: 'Visage',
    seen: 'Visible',
    notSeen: 'Non visible',
    leaving: 'Sort du cadre',
    speed: 'Vitesse',
    perSecond: 'images par seconde',
    work: 'ms par image',
    offlineReady: 'Prêt à fonctionner hors ligne',
    offlineLoading: 'Enregistrement pour l’utilisation hors ligne…',
    offlineUnavailable: 'L’utilisation hors ligne n’existe que dans la version installée',
  },
  privacy: 'L’image de la caméra ne quitte jamais cet appareil et n’est jamais enregistrée.',
  licences: 'Crédits et licences',
  limits:
    'MySign n’est pas un traducteur complet, ne remplace pas les interprètes et ne doit pas être utilisé en cas d’urgence.',
}
