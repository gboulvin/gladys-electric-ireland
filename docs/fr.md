# Electric Ireland

Tranches Smart TOU (nuit / boost / jour) et consommation électrique quotidienne de votre compte Electric Ireland. Service cloud, Irlande uniquement.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **Electric Ireland** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur.

## Configuration

Ouvrez l'onglet **Configuration** et renseignez l'e-mail, le mot de passe et le numéro de compte de votre compte en ligne Electric Ireland (le numéro imprimé sur votre facture). Ajustez les heures Smart TOU (heure irlandaise) si votre offre diffère : nuit 23-8 et boost 2-4 par défaut. Utilisez **Tester la connexion**, puis enregistrez.

## Utilisation

Dans l'onglet de découverte, ajoutez l'appareil **Electric Ireland**. Il expose le dernier jour complet : la consommation totale (avec historique, utilisable dans le tableau de bord énergie de Gladys) et les kWh des tranches nuit, boost et jour. Electric Ireland publie les données avec un délai, en général le lendemain. La tranche en cours est calculée localement d'après l'horloge.

## Scènes et tableaux de bord

- **Déclencheur « Changement de tranche tarifaire »** : se déclenche quand la tranche change (nuit, boost, jour) ; filtrable sur la nouvelle tranche.
- **Déclencheur « Nouvelle consommation »** : un nouveau jour a été publié ; fournit la date et les kWh de chaque tranche.
- **Action « Rafraîchir la consommation »** : lit le compte maintenant et renvoie les kWh du dernier jour et la tranche actuelle.
- **Widget « Electric Ireland »** : tranche actuelle, prochain changement, consommation du dernier jour et bouton de rafraîchissement.

## Limites

Electric Ireland n'a pas d'API publique : l'intégration lit le portail client, qui peut changer sans préavis. Votre mot de passe est stocké par Gladys et jamais journalisé.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-electric-ireland/issues).
