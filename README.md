# 🧭 SAP Module Finder

**SAP Module Finder** est une application web statique qui aide un utilisateur à identifier le(s) **module(s) SAP** le(s) plus adapté(s) à son profil, à travers une série de tests psychométriques et métiers.

Le site fonctionne **entièrement en local**, sans serveur ni base de données : il suffit d'ouvrir `index.html` dans un navigateur.

## ✨ Fonctionnalités

- **Profil de contexte** : 4 questions rapides (domaine, expérience SAP, préférences de tâches, environnement de travail).
- **5 tests successifs** (~20 min au total) :
  - 🧭 **RIASEC** – Intérêts professionnels (48 questions)
  - 🧠 **Cognitif** – Préférences cognitives (28 questions)
  - 🔢 **Logique** – Raisonnement logique (15 questions)
  - 🎭 **DISC** – Profil de personnalité (28 questions)
  - ⚙️ **Affinités SAP** – Appétences métiers (29 questions)
- **Résultats personnalisés** : les 3 modules SAP les plus adaptés, un indice de fiabilité de l'analyse, des graphiques détaillés par dimension (via Chart.js) et une interprétation textuelle.
- **Export PDF** des résultats.
- **Multilingue** : Français / English / Español.
- **Thème clair / sombre**.
- **100% local et hors-ligne** : aucune donnée n'est envoyée à un serveur (une connexion internet n'est requise que pour charger la librairie de graphiques Chart.js).

## 🗂️ Structure du projet

```
SAP-Module-Finder/
├── index.html                  # Point d'entrée de l'application
├── styles/                     # Feuilles de style
├── scripts/
│   ├── main.js                 # Logique principale / navigation entre écrans
│   ├── ui.js                   # Gestion de l'interface (i18n, thèmes, rendu)
│   ├── interpretation.js       # Génération de l'interprétation des résultats
│   ├── recommandationSAP.js    # Algorithme de recommandation des modules SAP
│   └── tests/                  # Un module par test (RIASEC, DISC, cognitif, logique, affinités SAP)
├── assets/
│   ├── data/                   # Données statiques (questions, référentiels)
│   └── icons/                  # Icônes et logos
└── INSTALLATION_FR/EN/ES.txt   # Guides d'installation et d'utilisation multilingues
```

## 🚀 Utilisation

1. Téléchargez ou clonez ce dépôt, puis **extrayez** le contenu si vous l'avez récupéré sous forme de ZIP.
2. Ouvrez le fichier `index.html` dans votre navigateur (Chrome, Firefox, Edge ou Safari).
3. Choisissez votre langue et votre thème, puis cliquez sur **Commencer le test**.
4. Répondez aux questions de contexte, puis enchaînez les 5 tests.
5. Consultez vos résultats et exportez-les en PDF si besoin.

📖 Des guides détaillés pas à pas sont disponibles dans les fichiers `INSTALLATION_FR.txt`, `INSTALLATION_EN.txt` et `INSTALLATION_ES.txt`.

> ⚠️ Ouvrez toujours `index.html` depuis le dossier extrait, et non directement depuis une archive ZIP.

## 🛠️ Stack technique

- **HTML5 / CSS3**
- **JavaScript vanilla** (aucun framework, aucune dépendance à installer)
- **Chart.js** (chargé via CDN) pour les visualisations graphiques

## 👤 Auteur

Développé par **Raphaël Legros**, dans le cadre de ma formation de Consultant ERP SAP (spécialisation SD/MM).

- LinkedIn : [Raphaël Legros](https://www.linkedin.com/in/raphaellegros51/)
