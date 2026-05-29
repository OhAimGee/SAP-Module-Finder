/**
 * main.js – Orchestrateur central de l'application
 * Gère le flux : Accueil → Contexte → RIASEC → Cognitif → Logique → DISC → Affinité SAP → Résultats
 */

(() => {

  // ── 1. Chargement des données ──────────────────────────────
  // Les données sont embarquées dans assets/data/questions.js (variable globale)
  // → aucun fetch nécessaire, fonctionne en file:// sans serveur HTTP
  const questionsData = window.QUESTIONS_DATA;

  // Initialisation des modules de test
  RiasecTest.init(questionsData.riasec);
  CognitifTest.init(questionsData.cognitif);
  LogiqueTest.init(questionsData.logique);
  DiscTest.init(questionsData.disc);
  AffiniteSAPTest.init(questionsData.affiniteSAP);
  /** Retourne la traduction UI d'une clé pour la langue courante. */
  function t(key) {
    const lang = window.APP_LANG || 'fr';
    return window.I18N?.[lang]?.ui?.[key] ?? window.I18N?.fr?.ui?.[key] ?? '';
  }
  // ── 2. Définition des étapes ───────────────────────────────
  const STEPS = [
    {
      key:   'riasec',
      icon:  '🧭',
      title: 'Test RIASEC',
      description: 'Évaluez votre accord avec chaque affirmation (1 = pas du tout, 5 = tout à fait).',
      type:  'likert',
      module: RiasecTest
    },
    {
      key:   'cognitif',
      icon:  '🧠',
      title: 'Préférences cognitives',
      description: 'Indiquez dans quelle mesure chaque affirmation vous correspond.',
      type:  'likert',
      module: CognitifTest
    },
    {
      key:   'logique',
      icon:  '🔢',
      title: 'Test de logique',
      description: 'Choisissez la réponse correcte pour chaque question.',
      type:  'qcm',
      module: LogiqueTest
    },
    {      key:   'disc',
      icon:  '🎭',
      title: 'Profil DISC',
      description: 'Évaluez dans quelle mesure chaque affirmation vous correspond (1 = pas du tout, 5 = tout à fait).',
      type:  'likert',
      module: DiscTest
    },
    {      key:   'affiniteSAP',
      icon:  '⚙️',
      title: 'Affinités SAP',
      description: 'Évaluez votre intérêt pour chaque situation ou domaine métier.',
      type:  'likert',
      module: AffiniteSAPTest
    }
  ];

  // ── 3. État de l'application ───────────────────────────────
  let currentStepIndex  = 0;  // 0-3
  let currentQuestions  = [];
  let currentQIndex     = 0;
  let selectedAnswer    = null;

  // ── 4. Données de contexte ───────────────────────────────────────────────
  let contextAnswers = {};

  // ── 5. Bouton démarrage → écran contexte ─────────────────────────────
  document.getElementById('btn-start').addEventListener('click', () => {
    UI.showScreen('context');
  });

  // ── Mentions légales ───────────────────────────────────────────────────
  let _legalFrom = 'home';
  function openLegal(from) { _legalFrom = from; UI.showScreen('legal'); }
  document.getElementById('btn-legal').addEventListener('click', () => openLegal('home'));
  document.getElementById('btn-legal-results').addEventListener('click', () => openLegal('results'));
  document.getElementById('btn-legal-back').addEventListener('click', () => UI.showScreen(_legalFrom));

  // ── 5b. Écran contexte : chips + identité + bouton suivant ─────────────

  /** Vérifie si le formulaire contexte est complet et active/désactive le bouton. */
  function checkContextReady() {
    const total    = document.querySelectorAll('.context-chips').length;
    const answered = document.querySelectorAll('.context-chips .chip.selected').length;
    const prenomOk = document.getElementById('input-prenom').value.trim().length > 0;
    const nomOk    = document.getElementById('input-nom').value.trim().length > 0;
    document.getElementById('btn-context-next').disabled = (answered < total || !prenomOk || !nomOk);
  }

  // Gestion des chips (sélection exclusive par groupe)
  document.getElementById('screen-context').addEventListener('click', e => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    const group = chip.closest('.context-chips');
    group.querySelectorAll('.chip').forEach(c => c.classList.remove('selected'));
    chip.classList.add('selected');
    checkContextReady();
  });

  // Gestion des champs nom / prénom
  document.getElementById('input-prenom').addEventListener('input', checkContextReady);
  document.getElementById('input-nom').addEventListener('input', checkContextReady);

  document.getElementById('btn-context-next').addEventListener('click', () => {
    contextAnswers = UI.getContextAnswers();
    currentStepIndex = 0;
    startStep(0);
  });

  // ── 5. Bouton suivant ──────────────────────────────────────
  const btnNext = document.getElementById('btn-next');
  btnNext.addEventListener('click', () => {
    if (selectedAnswer === null) return;

    const step = STEPS[currentStepIndex];

    // Enregistrer la réponse
    step.module.answer(currentQuestions[currentQIndex].id, selectedAnswer);

    currentQIndex++;
    selectedAnswer = null;
    btnNext.disabled = true;

    if (currentQIndex < currentQuestions.length) {
      renderCurrentQuestion();
    } else {
      // Fin du test courant → transition
      showTransition();
    }
  });

  // ── 6. Bouton continuer (transition) ──────────────────────
  document.getElementById('btn-continue').addEventListener('click', () => {
    currentStepIndex++;
    if (currentStepIndex < STEPS.length) {
      startStep(currentStepIndex);
    } else {
      // Tous les tests terminés → calcul + résultats
      computeAndShowResults();
    }
  });

  // ── 8. Bouton recommencer ──────────────────────────────────────────────
  document.getElementById('btn-restart').addEventListener('click', () => {
    RiasecTest.reset();
    CognitifTest.reset();
    LogiqueTest.reset();
    DiscTest.reset();
    AffiniteSAPTest.reset();
    contextAnswers = {};
    UI.updateGlobalProgress(0, STEPS.length);
    UI.showScreen('home');
  });

  // ── 8. Bouton export PDF ───────────────────────────────────
  document.getElementById('btn-export').addEventListener('click', () => {
    // Forcer le thème clair pour l'impression
    const previousTheme = document.documentElement.getAttribute('data-theme') || 'light';
    document.documentElement.setAttribute('data-theme', 'light');

    // Remplir l'en-tête PDF avec identité + date
    const prenom  = document.getElementById('input-prenom').value.trim();
    const nom     = document.getElementById('input-nom').value.trim();
    const lang    = window.APP_LANG || 'fr';
    const locale  = lang === 'fr' ? 'fr-FR' : lang === 'en' ? 'en-GB' : 'es-ES';
    const dateStr = new Date().toLocaleDateString(locale, { day: '2-digit', month: 'long', year: 'numeric' });
    const labelDate = window.I18N?.[lang]?.ui?.pdfPassedOn ?? window.I18N?.fr?.ui?.pdfPassedOn ?? 'Passé le';

    document.getElementById('pdf-identity__name').textContent = [prenom, nom.toUpperCase()].filter(Boolean).join(' ') || '—';
    document.getElementById('pdf-identity__date').textContent = `${labelDate} ${dateStr}`;

    // Générer le nom du fichier PDF : Results_SAP_Module_<initiales>_<MMJJ>
    const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
    const prenomClean = normalize(prenom);
    const nomClean    = normalize(nom);
    const initiales   = (prenomClean[0] || '') + (nomClean[0] || '') + (nomClean[nomClean.length - 1] || '');
    const now = new Date();
    const mm  = String(now.getMonth() + 1).padStart(2, '0');
    const dd  = String(now.getDate()).padStart(2, '0');
    const originalTitle = document.title;
    document.title = `Results_SAP_Module_${initiales}_${mm}${dd}`;

    // Restaurer le thème et le titre après impression
    const restore = () => {
      document.documentElement.setAttribute('data-theme', previousTheme);
      document.title = originalTitle;
      window.removeEventListener('afterprint', restore);
    };
    window.addEventListener('afterprint', restore);

    window.print();
  });

  // ── 9. Fonctions de navigation ────────────────────────────

  /** Démarre une étape de test. */
  function startStep(stepIndex) {
    const step = STEPS[stepIndex];

    UI.updateGlobalProgress(stepIndex, STEPS.length);
    UI.setTestHeader({
      icon:        step.icon,
      title:       t('step_' + step.key + '_title') || step.title,
      description: t('step_' + step.key + '_desc') || step.description
    });

    currentQuestions = step.module.getQuestions();
    currentQIndex    = 0;
    selectedAnswer   = null;

    UI.showScreen('test');
    renderCurrentQuestion();
  }

  /** Affiche la question courante selon le type (Likert ou QCM). */
  function renderCurrentQuestion() {
    const step = STEPS[currentStepIndex];
    const q    = currentQuestions[currentQIndex];

    if (step.type === 'qcm') {
      UI.renderQCMQuestion(q, currentQIndex, currentQuestions.length);
    } else {
      UI.renderLikertQuestion(q, currentQIndex, currentQuestions.length);
    }
    UI.updateStepPct(currentStepIndex, currentQIndex, currentQuestions.length);
  }

  /** Affiche l'écran de transition entre deux tests. */
  function showTransition() {
    const step = STEPS[currentStepIndex];
    const isLast = currentStepIndex === STEPS.length - 1;
    const nextStep = STEPS[currentStepIndex + 1];
    const nextTitle = nextStep ? (t('step_' + nextStep.key + '_title') || nextStep.title) : '';
    const stepTitle = t('step_' + step.key + '_title') || step.title;

    UI.setTransition({
      icon:    '✅',
      title:   isLast
        ? (t('allTestsDone') || 'Tous les tests sont terminés !')
        : `${stepTitle} ${t('testDoneLabel') || 'terminé !'}`,
      message: isLast
        ? (t('calculatingResults') || 'Nous allons maintenant calculer vos résultats personnalisés.')
        : `${t('nextTestLabel') || 'Passons au test suivant :'} ${nextTitle}.`
    });

    UI.showScreen('transition');
  }

  // ── 10. Calcul et affichage des résultats ─────────────────

  async function computeAndShowResults() {
    UI.showScreen('loading');

    // Petite pause pour l'animation de chargement
    await new Promise(r => setTimeout(r, 1800));

    // Collecte des données
    const riasecNorm       = RiasecTest.getNormalizedScores();
    const riasecTop3       = RiasecTest.getDominantDimensions();
    const cognitifNorm     = CognitifTest.getNormalizedScores();
    const cognitifDominant = CognitifTest.getDominantDimension();
    const logiqueScore     = LogiqueTest.computeScore();
    const logiqueTotal     = LogiqueTest.getQuestions().length;
    const logiqueNiveau    = LogiqueTest.getNiveau();
    const discNorm         = DiscTest.getNormalizedScores();
    const discDominant     = DiscTest.getDominantDimension();
    const discTop2         = DiscTest.getDominantDimensions();
    const sapNorm          = AffiniteSAPTest.getNormalizedScores();
    const sapRanked        = AffiniteSAPTest.getRankedModules();

    // Cohérence des réponses (questions inversées)
    const riasecCoherence   = RiasecTest.computeCoherence();
    const cognitifCoherence = CognitifTest.computeCoherence();

    // Recommandations
    const top3 = RecommandationSAP.getTop3({
      riasecTop3,
      cognitifDominant,
      logiqueNiveau,
      sapScores: sapNorm,
      contextAnswers,
      discDominant
    });

    // Score de confiance
    const confidence     = RecommandationSAP.computeConfidence({
      riasecCoherence, cognitifCoherence,
      top1Module: top3[0]?.module,
      sapRanked
    });
    const confidenceInfo = Interpretation.interpretConfidence(confidence);

    // Interprétations textuelles
    const riasecText   = Interpretation.interpretRiasec(riasecTop3);
    const cognitifText = Interpretation.interpretCognitif(cognitifDominant);
    const niveauInfo   = Interpretation.interpretLogique(logiqueNiveau);

    // Mise à jour de la progression
    UI.updateGlobalProgress(STEPS.length, STEPS.length);

    // Affichage
    UI.showScreen('results');

    // Fiabilité
    UI.renderReliability(riasecCoherence, cognitifCoherence, confidence, confidenceInfo);

    // Cartes recommandations (avec badges de confiance)
    UI.renderRecommendations(top3, confidence);

    // Graphiques (délai pour laisser le DOM se rendre)
    requestAnimationFrame(() => {
      UI.renderChartRiasec(riasecNorm);
      UI.renderChartCognitif(cognitifNorm);
      UI.renderChartSAP(sapNorm);
    });

    // Textes d'interprétation
    UI.setRiasecInterpretation(riasecText);
    UI.setCognitifInterpretation(cognitifText);

    // DISC
    const discText = Interpretation.interpretDisc(discDominant, discTop2);
    const discInfo = Interpretation.getDiscLabel(discDominant);
    UI.renderChartDisc(discNorm);
    UI.setDiscInterpretation(discText, discInfo);

    // Score logique
    UI.renderLogicScore(logiqueScore, logiqueTotal, niveauInfo);

    // Détail des modules
    UI.renderModulesDetail(top3);
  }

  // ── 11. Délégation d'événements pour les réponses ─────────

  // Likert : clic sur un bouton radio visuellement
  document.getElementById('likert-scale').addEventListener('click', e => {
    // Ignorer le clic synthétique déclenché par l'<input> lors de l'activation du label
    if (e.target.tagName === 'INPUT') return;

    const option = e.target.closest('.likert-option');
    if (!option) return;

    document.querySelectorAll('.likert-option').forEach(o => o.classList.remove('selected'));
    option.classList.add('selected');
    option.querySelector('input').checked = true;

    selectedAnswer = parseInt(option.dataset.value, 10);
    document.getElementById('btn-next').disabled = false;
  });

  // QCM : clic sur une option
  document.getElementById('qcm-options').addEventListener('click', e => {
    const option = e.target.closest('.qcm-option');
    if (!option) return;

    document.querySelectorAll('.qcm-option').forEach(o => o.classList.remove('selected'));
    option.classList.add('selected');

    selectedAnswer = option.dataset.option;
    document.getElementById('btn-next').disabled = false;
  });

  // ── 12. Affichage initial ──────────────────────────────────

  // Langue & thème depuis localStorage
  window.APP_LANG  = localStorage.getItem('sapLang')  || 'fr';
  window.APP_THEME = localStorage.getItem('sapTheme') || 'light';
  document.documentElement.setAttribute('data-theme', window.APP_THEME);

  // Boutons de sélection de langue
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.lang === window.APP_LANG);
    btn.addEventListener('click', () => {
      window.APP_LANG = btn.dataset.lang;
      localStorage.setItem('sapLang', window.APP_LANG);
      document.querySelectorAll('.lang-btn').forEach(b =>
        b.classList.toggle('active', b.dataset.lang === window.APP_LANG)
      );
      UI.applyTranslations();
    });
  });

  // Bascule thème clair/sombre
  const btnTheme = document.getElementById('btn-theme');
  btnTheme.textContent = window.APP_THEME === 'dark' ? '☀️' : '🌙';
  btnTheme.addEventListener('click', () => {
    window.APP_THEME = window.APP_THEME === 'dark' ? 'light' : 'dark';
    localStorage.setItem('sapTheme', window.APP_THEME);
    document.documentElement.setAttribute('data-theme', window.APP_THEME);
    btnTheme.textContent = window.APP_THEME === 'dark' ? '☀️' : '🌙';
  });

  UI.applyTranslations();
  UI.showScreen('home');

})();
