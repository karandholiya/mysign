import type { Text } from './en'

export const fr: Text = {
  tagline: 'Vos signes, à voix haute.',
  intro:
    'Apprenez à MySign vos propres signes, dans n’importe quelle langue des signes. Il apprend de vous, sur cet appareil.',
  back: 'Accueil',
  home: {
    teach: 'Apprendre un signe',
    talk: 'Commencer à parler',
    soon: 'Bientôt disponible',
    checkCamera: 'Vérifier ma caméra',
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
  limits:
    'MySign n’est pas un traducteur complet, ne remplace pas les interprètes et ne doit pas être utilisé en cas d’urgence.',
}
