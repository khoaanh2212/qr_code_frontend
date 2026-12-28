import type { LegalContent } from ".";

export const legal: LegalContent = {
  privacy: {
    title: "Politique de confidentialité",
    description: "Ce que ProofQR collecte sur les titulaires de compte et sur les personnes qui scannent un code, pourquoi, combien de temps, et comment exercer vos droits.",
    intro:
      "ProofQR crée des codes QR. Cette politique explique ce que nous collectons, pourquoi, combien de temps nous le conservons, qui le traite pour nous et comment exercer vos droits. Elle concerne deux groupes de personnes : les titulaires de compte et les personnes qui scannent un code créé avec ProofQR.",
    sections: [
      {
        id: "accounts",
        heading: "Si vous avez un compte",
        paragraphs: [
          "Nous conservons votre adresse e-mail, votre nom affiché, votre mot de passe (uniquement sous forme de hachage irréversible), l’e-mail et l’identifiant de votre compte Google si vous vous connectez avec Google, vos réglages de validation en deux étapes et vos sessions.",
          "Nous conservons ce que vous créez : vos codes, leur destination actuelle et passée, vos pages hébergées et les fichiers que vous envoyez, vos designs, dossiers et informations de campagne, ainsi qu’un journal des actions de sécurité de votre compte.",
          "Nous les utilisons pour faire fonctionner le service, protéger votre compte et vous répondre. Nous ne les vendons pas et ne les utilisons pas pour la publicité.",
        ],
      },
      {
        id: "scans",
        heading: "Si vous scannez un code",
        paragraphs: [
          "Lorsqu’un code dynamique est scanné, nous enregistrons l’heure (à la minute), le pays et la ville que notre fournisseur réseau déduit de la connexion, ainsi que le type d’appareil, le système d’exploitation et le navigateur, lus dans un user agent raccourci.",
          "Nous ne conservons jamais votre adresse IP, votre position précise ni la page d’où vous venez. Pour compter les scans uniques, nous gardons un hachage à clé de votre adresse réseau ; la clé change chaque jour et est supprimée au bout de deux jours, si bien que le hachage ne peut ensuite plus être rattaché à vous.",
          "Si vous envoyez un formulaire sur une page hébergée (avis ou note), nous conservons ce que vous écrivez, avec votre nom et votre e-mail si vous choisissez de les laisser, pour le propriétaire du code, et un hachage à clé de votre adresse réseau pendant 30 jours pour limiter les abus.",
        ],
      },
      {
        id: "visits",
        heading: "Si vous visitez notre site",
        paragraphs: [
          "Nos pages publiques (l’accueil, les tarifs, les politiques et pages similaires) comptent les visites sous forme de totaux quotidiens anonymes par page. Seule l’adresse de la page est envoyée, sans ses paramètres ; aucun cookie n’est déposé, aucune adresse IP ni aucun identifiant d’appareil n’est conservé, et les robots sont ignorés. Si votre navigateur envoie Do Not Track ou Global Privacy Control, rien n’est compté.",
        ],
      },
      {
        id: "retention",
        heading: "Durée de conservation",
        paragraphs: [
          "Les scans individuels sont supprimés après 13 mois ; les totaux quotidiens et les nombres par ville restent tant que le code existe.",
          "Les envois de formulaires sont supprimés après 24 mois. Les signalements conservent le hachage réseau de leur auteur jusqu’à 30 jours après leur traitement.",
          "Si vous supprimez votre compte, vos sessions prennent fin aussitôt, vos codes cessent de fonctionner et vos données personnelles sont effacées après 30 jours.",
        ],
      },
      {
        id: "processors",
        heading: "Qui traite des données pour nous",
        paragraphs: [
          "Cloudflare achemine notre trafic, stocke les fichiers envoyés, vérifie les formulaires contre les robots (Turnstile) et protège nos outils d’administration. Un fournisseur d’e-mail envoie nos e-mails. Google fournit la connexion avec Google et vérifie les destinations avec Safe Browsing. Quand les offres payantes arriveront, Stripe traitera les paiements ; nous ne voyons jamais les numéros de carte complets.",
          "Nos serveurs et ces fournisseurs peuvent stocker et traiter des données hors du Vietnam. Nous choisissons des fournisseurs qui les protègent à un niveau comparable au nôtre.",
        ],
      },
      {
        id: "cookies",
        heading: "Cookies et stockage du navigateur",
        paragraphs: [
          "Nous ne déposons que les cookies nécessaires au fonctionnement du site : un cookie qui vous garde connecté, des cookies de courte durée pour la validation en deux étapes et la connexion avec Google, et ceux que notre fournisseur de sécurité dépose pour protéger les formulaires. Aucun cookie publicitaire ni de suivi.",
          "Votre navigateur retient aussi que vous avez vu notre avis sur les cookies, l’e-mail de votre dernière connexion si vous le choisissez, et le travail en cours pendant que vous créez un code. Cela reste sur votre appareil.",
        ],
      },
      {
        id: "rights",
        heading: "Vos droits",
        paragraphs: [
          "Vous pouvez consulter et corriger vos données dans votre compte, supprimer votre compte à tout moment depuis ses réglages, et nous demander une copie de vos données, une rectification, un effacement ou une limitation du traitement.",
          "Écrivez à {email}. Vous pouvez aussi saisir l’autorité de protection des données de votre lieu de résidence.",
        ],
      },
      {
        id: "changes",
        heading: "Modifications",
        paragraphs: [
          "La date en haut indique la version en vigueur. Lorsqu’une modification est importante, nous prévenons les titulaires de compte avant qu’elle s’applique.",
        ],
      },
    ],
  },
  terms: {
    title: "Conditions d’utilisation",
    description: "Les règles d’utilisation de ProofQR : vers quoi vous pouvez renvoyer, ce que nous pouvons faire en cas d’abus et les limites de notre responsabilité.",
    intro:
      "Ces conditions s’appliquent lorsque vous utilisez ProofQR, avec ou sans compte. En créant un compte ou en continuant avec Google, vous les acceptez.",
    sections: [
      {
        id: "service",
        heading: "Le service",
        paragraphs: [
          "ProofQR crée des codes QR statiques, qui fonctionnent sans nous, ainsi que des codes dynamiques et des pages hébergées, qui passent par nos serveurs pour que vous puissiez les modifier après impression et voir leurs scans.",
        ],
      },
      {
        id: "account",
        heading: "Votre compte",
        paragraphs: [
          "Indiquez une vraie adresse e-mail et protégez vos identifiants. Vous êtes responsable de ce qui se passe sur votre compte. Prévenez-nous immédiatement si vous pensez qu’une autre personne y a accès.",
        ],
      },
      {
        id: "use",
        heading: "Ce que vous ne pouvez pas faire",
        paragraphs: [
          "N’utilisez pas ProofQR pour quoi que ce soit d’illégal, de trompeur ou de nuisible : pas d’hameçonnage, de logiciels malveillants, d’arnaques, de fausses pages de connexion ou de paiement, de contenus qui portent atteinte aux droits d’autrui ou qui sont illégaux au Vietnam ou là où ils sont affichés.",
          "N’essayez pas de perturber, de surcharger ou de contourner les limites et protections du service.",
        ],
      },
      {
        id: "enforcement",
        heading: "Ce que nous pouvons faire",
        paragraphs: [
          "Nous vérifions les destinations avec Google Safe Browsing et chacun peut signaler un code. Nous pouvons bloquer un code ou une page, sans préavis, lorsqu’ils enfreignent ces conditions ou mettent des personnes en danger ; un code bloqué affiche un avis au lieu de sa destination.",
          "Lorsqu’une autorité compétente nous demande de retirer un contenu illégal, nous agissons, en général sous 24 heures. Nous pouvons fermer les comptes qui enfreignent ces conditions de façon répétée ou grave.",
        ],
      },
      {
        id: "content",
        heading: "Votre contenu",
        paragraphs: [
          "Ce que vous envoyez et écrivez vous appartient. Vous nous autorisez à le stocker, à le montrer aux personnes qui scannent vos codes et à le traiter dans la mesure nécessaire au service. Vous confirmez avoir le droit de l’utiliser.",
        ],
      },
      {
        id: "warranty",
        heading: "Absence de garantie, responsabilité limitée",
        paragraphs: [
          "Nous faisons en sorte que ProofQR reste disponible et que vos codes fonctionnent, mais le service est fourni en l’état, sans garantie. Vérifiez chaque code avant de l’imprimer.",
          "Dans la mesure permise par la loi, nous ne sommes pas responsables des pertes indirectes, du manque à gagner ni des frais d’impression, et notre responsabilité totale est limitée à ce que vous nous avez payé au cours des douze derniers mois.",
        ],
      },
      {
        id: "changes",
        heading: "Modifications et droit applicable",
        paragraphs: [
          "Nous pouvons modifier ces conditions ; lorsqu’une modification est importante, nous prévenons les titulaires de compte avant qu’elle s’applique. Ces conditions sont régies par le droit vietnamien.",
        ],
      },
      {
        id: "trademark",
        heading: "Marque",
        paragraphs: ["QR Code est une marque déposée de DENSO WAVE INCORPORATED."],
      },
    ],
  },
};
