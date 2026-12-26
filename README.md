# Picon Counter

Journal personnel de consommation d’alcool, en français et utilisable hors ligne. Les saisies restent dans le navigateur, sans compte, sans publicité et sans service de suivi.

## Utilisation

- **Mon suivi** affiche les verres standard et les grammes d’alcool pur du jour. Le calendrier permet de compléter une journée passée. L’eau est suivie séparément.
- **Ajouter une boisson** propose des exemples modifiables pour la bière, le vin, les mousseux, le cidre, les spiritueux, les apéritifs, les liqueurs, les cocktails et le Picon-bière. La saisie libre accepte les autres boissons. Pour un mélange, indiquez chaque volume en cl et chaque titre en % vol. Utilisez les doses de votre portion, pas celles du pichet entier. Les recettes peuvent être mémorisées.
- **Jour sans alcool** confirme explicitement une journée. Un jour sans saisie ou avec uniquement de l’eau reste non renseigné tant qu’il n’est pas confirmé.
- **Journal** permet de consulter, modifier et supprimer chaque entrée. **Tendances** résume la semaine civile du lundi au dimanche ou trente jours consécutifs. Les totaux reflètent uniquement les saisies.
- **Prévention** donne accès aux repères français, aux conseils pour limiter les risques et aux numéros d’aide et d’urgence en France.
- **Réglages** permet de fixer un plafond personnel, de prévoir des jours sans alcool et d’exporter ou importer un fichier JSON.

## Le verre interactif

La scène présente la dernière boisson enregistrée pour le jour sélectionné, ou de l’eau en l’absence de saisie. Le volume dessiné est illustratif. Seuls les nombres affichés décrivent la quantité enregistrée. L’exploration permet de choisir une autre boisson sans modifier le journal.

Glissez sur le verre, utilisez les flèches du clavier ou appuyez sur Entrée pour revoir le versement. Dans l’explorateur, l’inclinaison du téléphone est facultative, avec autorisation sur les appareils compatibles. Les capteurs sont désactivés à la fermeture de l’explorateur. La réduction des animations du système est prioritaire.

Le rendu Canvas 2D projette six profils de verre, une surface libre amortie, des reflets, des bulles, des glaçons et de la mousse. Le niveau tient compte de la section du récipient. Il s’agit d’une approximation visuelle, sans simulation de débordement.

## Calcul et limites

Chaque ingrédient contribue en grammes à hauteur de `volume en ml × (% vol / 100) × 0,789`. La somme divisée par 10 donne une estimation en verres standard français. Les calculs utilisent les valeurs avant arrondi. Les repères ne garantissent pas l’absence de risque. L’application ne mesure pas l’alcoolémie et ne permet pas de décider si l’on peut conduire.

- [Santé publique France — Réduire les risques](https://www.santepubliquefrance.fr/alcool/comment-reduire-les-risques-de-la-consommation-dalcool)
- [Alcool Info Service — Repères et verres standard](https://www.alcool-info-service.fr/sinformer-et-evaluer-sa-consommation/alcool-et-sante/les-reperes-de-consommation-quest-ce-que-cest)
- [Alcool Info Service — Écoute et accompagnement](https://alcool-info-service.fr/nous-appeler)
- [Assurance Maladie — Agir en cas de malaise](https://www.ameli.fr/assure/sante/themes/alcool-sante/binge-drinking)

## Installation et mise à jour

Site statique, sans compilation ni dépendance à installer. Pour le serveur de développement et les tests, utilisez Node.js 22 ou plus récent.

```sh
npm test
npm run dev
```

Ouvrez [la version locale](http://127.0.0.1:4173/). Pour un téléphone, servez la racine du dépôt en HTTPS, ouvrez le site une première fois en ligne puis utilisez l’action d’installation du navigateur. Les chemins relatifs permettent un hébergement dans un sous-dossier. Après une mise à jour, fermez les onglets et relancez l’application en ligne. Pour publier des changements ultérieurs, actualisez la version du cache dans `sw.js`.

### Conservation du journal

La clé locale `picon-counter-state-v1` est conservée. Le schéma 3 relit les anciennes recettes et recalcule les verres standard. Les anciens plafonds personnels supérieurs à 10 sont ramenés à 10. Les anciens jours vides restent non renseignés. Les anciennes versions ne savent pas lire les nouvelles recettes.

Exportez votre journal avant de changer de version, de navigateur ou d’adresse du site. L’export en clair contient des données personnelles. Gardez-le en lieu sûr. L’import remplace le journal après validation et confirmation. Effacer les données du navigateur supprime le journal local.

### Ressources

Manrope et Bricolage Grotesque sont intégrées avec leurs licences SIL OFL dans `assets/fonts/`. Le paysage a été créé pour cette interface. Les illustrations du verre et de l’hydratation sont calculées dans le navigateur.
