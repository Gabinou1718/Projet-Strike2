# PROJECT STRIKE — FPS tactique 1v1

Jeu de tir à la première personne multijoueur (navigateur) : **HTML5 / CSS3 / JavaScript, Three.js, Node.js, Socket.IO**.
Tous les sons et textures sont générés par le code : aucun modèle, son ou image externe, donc aucune licence à vérifier.

## 1. Installation (une seule fois)

1. Installer **Node.js LTS** (version 18 ou plus) : https://nodejs.org  
   Vérifier dans un terminal : `node -v` et `npm -v`.
2. Ouvrir le dossier `PROJECT-STRIKE` dans Visual Studio Code (Fichier > Ouvrir le dossier).
3. Ouvrir un terminal (Terminal > Nouveau terminal) et lancer :
   ```
   npm install
   ```
   (`npm install` télécharge Express, Socket.IO et Three.js depuis le registre npm : l'accès réseau correspondant doit être autorisé.)

> Sur un poste de campus/stage : si l'installation de Node.js ou l'accès à npm est bloqué, demandez l'autorisation au service informatique. Ne contournez pas les restrictions.

## 2. Lancement

```
npm start
```
ou double-clic sur `LANCER-LE-JEU.bat` (Windows).  
Le terminal affiche les adresses :
- `http://localhost:3000` : sur votre ordinateur ;
- `http://192.168.x.x:3000` : pour un autre ordinateur du **même réseau local**.

Navigateur conseillé : Chrome ou Edge (récents).

## 3. Jouer à deux

**Même ordinateur (test)** : ouvrir deux onglets sur `http://localhost:3000`.  
**Deux ordinateurs** :
1. Ordinateur A (celui qui lance le serveur) : `npm start`.
2. Ordinateur B : ouvrir l'adresse « Réseau (LAN) » affichée (si Windows demande d'autoriser Node.js dans le pare-feu sur le réseau privé, accepter — sur un réseau de campus, vérifier que c'est permis).
3. Joueur 1 : **Jouer avec un ami > Créer une partie** → un code `STRIKE-4821` s'affiche.
4. Joueur 2 : **Jouer avec un ami > Rejoindre** → saisir le code.
5. La partie démarre : cliquer dans la fenêtre pour capturer la souris.

**Jouer** (menu) = recherche automatique d'un adversaire (duel classique ou deathmatch).

## 4. Modes

| Mode | Règles |
|---|---|
| Duel classique | 1v1, 100 PV, première personne à 13 manches. Manche de 120 s : au temps, le plus de PV gagne. |
| Deathmatch | 5 minutes, réapparition automatique après 3 s, 1 point par élimination. |
| Entraînement | Cibles fixes et mobiles, compteur de précision, test des armes (`T` change d'arme, `E` remet les stats à zéro). |
| Duel personnalisé | (Jouer avec un ami) manches, PV, durée, famille d'armes, carte. |

## 5. Commandes (modifiables dans Paramètres)

| Touche | Action |
|---|---|
| Z Q S D | Se déplacer (clavier AZERTY ; positions physiques W A S D en QWERTY) |
| Souris | Regarder · clic gauche : tirer · clic droit : viser |
| R | Recharger |
| Espace / Maj / Ctrl | Sauter / Courir / S'accroupir |
| 1 / 2 / 3 / 4 | Arme principale / secondaire / couteau / capacité |
| E | Interagir (remet les stats à zéro en entraînement) |
| Tab | Tableau des scores |
| Échap | Pause |

Astuce : `Ctrl+R` et `Ctrl+W` sont des raccourcis du navigateur. Si vous accroupir + recharger recharge la page, ou si `Ctrl+W` ferme l'onglet, remplacez « S'accroupir » par une autre touche (par exemple `C`) dans Paramètres > Commandes.

## 5 bis. Mode debug (développement)

Touche **H** en jeu : ouvre/ferme le panneau (le curseur est libéré pour cliquer ; H ou Échap pour fermer).

| Debug | Effet |
|---|---|
| Invincible | aucun dégât subi |
| Munitions infinies | plus de rechargement |
| Tir ultra-rapide | cadence maximale, même au pistolet |
| One-shot | chaque tir touché élimine |
| Précision parfaite | zéro dispersion, zéro recul |
| Super vitesse ×2 / Super saut | déplacement et saut renforcés |
| Boutons | Soin complet · Munitions · Arme suivante |

- **Entraînement** : fonctionne directement, en local.
- **En ligne** : le serveur doit être lancé avec `ALLOW_DEBUG=1` — utiliser `LANCER-LE-JEU-DEBUG.bat` (ou `$env:ALLOW_DEBUG=1; npm start` sous PowerShell). Sans cette variable, le serveur refuse tout (le panneau l'indique) : **ne l'activez jamais sur un serveur public** (Render, etc.).
- Quand un joueur active le mode debug en ligne, l'adversaire reçoit une notification, et un badge « DEBUG » s'affiche à l'écran du joueur concerné.
- Code : `client/js/debug.js` (panneau + effets côté client), `server/debug.js` (validation côté serveur). La touche se change avec `DEBUG_KEY` dans `client/js/debug.js`.

## 6. Contenu

- **Personnages** : PHANTOM (sprint), VOLT (impulsion qui ralentit), SHADE (fumigène), MEDIC (soin +30 PV, une fois par manche). Recharge des capacités remise à zéro à chaque manche.
- **Armes** : P-01, Shadow, Rapid · Vandal X, Phantom X, Spectre · Sentinel, Falcon · couteau. Zones de dégâts : tête ×2,5 · torse ×1 · bras ×0,8 · jambes ×0,7.
- **Cartes** : NEON CITY, DESERT BASE, UNDERGROUND (toutes symétriques : deux zones de départ équilibrées).
- **Paramètres** : qualité (Faible/Moyen/Élevé), résolution, sensibilité, volumes, touches — sauvegardés dans le navigateur (localStorage).
- **Déconnexion** : la partie est suspendue 30 s ; si le joueur ne revient pas, retour au menu.

## 7. Architecture

```
PROJECT-STRIKE/
├── client/
│   ├── index.html
│   ├── css/ style.css · menu.css · game.css
│   ├── js/
│   │   ├── main.js         point d'entrée, relie tout
│   │   ├── game.js         scène 3D, boucle, tirs, effets, HUD, entraînement
│   │   ├── player.js       physique/collisions du joueur, modèle adversaire, arme en vue
│   │   ├── controls.js     clavier, souris, pointer lock
│   │   ├── debug.js       mode debug (touche H)
│   │   ├── weapons.js      stats des armes, munitions, zones de touche (partagé serveur)
│   │   ├── abilities.js    personnages et capacités (partagé serveur)
│   │   ├── maps.js         cartes + collisions (partagé serveur)
│   │   ├── multiplayer.js  Socket.IO, interpolation
│   │   ├── interface.js    menus et HUD
│   │   └── audio.js        sons synthétisés, audio spatial 3D
│   ├── config/settings.js  paramètres par défaut et sauvegarde
│   └── assets/             (vide : tout est généré par le code)
├── server/
│   ├── server.js  rooms.js  players.js  combat.js  rounds.js  debug.js
├── package.json
└── README.md
```

**Réseau** : le client calcule son déplacement et envoie sa position 20 fois par seconde ; le serveur (source de vérité) vérifie les déplacements, la cadence de tir, les munitions, résout les tirs (avec compensation de latence et obstacles), calcule les dégâts, les éliminations, les scores et les manches, et diffuse l'état à 20 Hz.

## 8. Équilibrage

Dégâts, chargeurs, cadence, recul, portée, rechargement, vitesse : `client/js/weapons.js`.  
Durées et recharges des capacités : `client/js/abilities.js`. Cartes : `client/js/maps.js`.  
Redémarrer le serveur (`Ctrl+C` puis `npm start`) et recharger la page après modification.

## 9. Variables d'environnement (optionnelles)

`PORT` (3000), `HOST` (0.0.0.0), `MAX_CONNECTIONS` (200), `MAX_PER_IP` (8), `MAX_ROOMS` (40), `TRUST_PROXY` (1 derrière un hébergeur), `FORCE_HTTPS` (1 pour rediriger vers https), `ALLOWED_ORIGINS` (liste d'origines autorisées, séparées par des virgules), `ALLOW_DEBUG` (1 = autorise le mode debug en ligne, développement uniquement).  
Exemple PowerShell : `$env:PORT=4000; npm start`

## 10. Mise en ligne (jouer avec n'importe qui, sans réseau local)

Le jeu est un serveur Node.js : il suffit de l'héberger chez un fournisseur qui accepte les **WebSockets** et de partager l'adresse `https://...` obtenue. Les joueurs n'installent rien : ils ouvrent le lien.

### Option A : Render (le plus simple)
1. Créer un dépôt Git (GitHub) contenant le projet (sans `node_modules`, déjà dans `.gitignore`).
2. Sur https://render.com : *New > Blueprint* (ou *Web Service*), choisir le dépôt. `render.yaml` configure tout.  
   En mode *Web Service* manuel : Build `npm install --omit=dev`, Start `node server/server.js`, Health check `/healthz`, variables `TRUST_PROXY=1` et `FORCE_HTTPS=1`.
3. Après le déploiement, Render donne une adresse `https://project-strike-xxxx.onrender.com` : c'est le lien à envoyer à tout le monde.

### Option B : Docker (VPS, Railway, Fly.io, etc.)
```
docker build -t project-strike .
docker run -p 3000:3000 -e TRUST_PROXY=1 project-strike
```
Placer le conteneur derrière HTTPS (la plateforme le fait en général ; sinon Caddy ou Nginx avec support WebSocket).

### À savoir
- **Une seule instance** : les parties sont gardées en mémoire du serveur. Ne pas lancer plusieurs instances.
- **Offres gratuites** : elles se mettent souvent en veille après inactivité (premier chargement lent, parties en cours coupées) et ont des quotas. Vérifier les conditions actuelles du fournisseur.
- **Latence** : choisir une région proche des joueurs (Europe pour la France).
- **Protections incluses** : limite de connexions par adresse IP (`MAX_PER_IP`, 8) et au total (`MAX_CONNECTIONS`, 200), limite de messages par seconde, validation serveur des tirs/déplacements, refus des connexions WebSocket venant d'un autre site (`ALLOWED_ORIGINS` pour autoriser un domaine personnalisé), salons inactifs fermés, en-têtes de sécurité.
- **Données** : aucune donnée personnelle stockée côté serveur ; le pseudo n'est conservé que le temps de la partie.
- Pas de comptes ni de classement : n'importe qui avec le lien peut jouer, et les codes `STRIKE-xxxx` servent uniquement à se retrouver entre amis.

## 11. Dépannage

| Problème | Solution |
|---|---|
| « Serveur introuvable » | Lancer `npm start` et ouvrir l'adresse affichée (pas le fichier index.html directement). |
| Page blanche / erreur Three.js | Vérifier que `npm install` s'est terminé sans erreur (dossier `node_modules/three`). |
| L'autre PC n'arrive pas à se connecter | Même réseau ? Pare-feu Windows ? Utiliser l'adresse « Réseau (LAN) ». |
| La souris ne se capture pas | Cliquer dans la fenêtre ; après Échap, attendre ~1 s avant de recliquer. |
| Jeu lent | Paramètres : qualité Faible, résolution 1280 × 720. |
