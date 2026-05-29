/**
 * interpretation.js – AgentScoring : moteur d'interprétation des scores
 * Traduit les scores bruts en textes lisibles et en étiquettes de profil.
 */

const Interpretation = (() => {

  // ── Libellés RIASEC ───────────────────────────────────────
  const RIASEC_LABELS = {
    R: { name: 'Réaliste',      emoji: '🔧', desc: 'Vous aimez les activités concrètes, manuelles et techniques.' },
    I: { name: 'Investigateur', emoji: '🔬', desc: 'Vous êtes analytique, curieux et orienté résolution de problèmes.' },
    A: { name: 'Artistique',    emoji: '🎨', desc: 'Vous privilégiez la créativité, l\'originalité et l\'expression.' },
    S: { name: 'Social',        emoji: '🤝', desc: 'Vous aimez aider, enseigner et interagir avec les autres.' },
    E: { name: 'Entrepreneur',  emoji: '🚀', desc: 'Vous êtes leader, ambitieux et aimez convaincre.' },
    C: { name: 'Conventionnel', emoji: '📋', desc: 'Vous appréciez l\'ordre, la méthode et la précision.' }
  };

  // ── Libellés cognitifs ────────────────────────────────────
  const COGNITIF_LABELS = {
    analyse:       { name: 'Analyse',       emoji: '📊', desc: 'Vous traitez l\'information de manière logique et factuelle.' },
    communication: { name: 'Communication', emoji: '💬', desc: 'Vous êtes à l\'aise pour transmettre et partager l\'information.' },
    structure:     { name: 'Structure',     emoji: '🗂️',  desc: 'Vous planifiez, organisez et structurez vos activités.' },
    creativite:    { name: 'Créativité',    emoji: '💡', desc: 'Vous innovez et proposez des solutions originales.' }
  };

  // ── Niveaux logique ───────────────────────────────────────
  const LOGIQUE_NIVEAUX = {
    faible:    { label: 'En développement', color: '#E05454', message: 'Des modules avec fort accompagnement métier sont recommandés.' },
    moyen:     { label: 'Intermédiaire',    color: '#F5A623', message: 'Vos aptitudes logiques vous permettront de progresser dans SAP.' },
    bon:       { label: 'Bon niveau',       color: '#28C97B', message: 'Votre raisonnement est un atout pour les modules techniques.' },
    excellent: { label: 'Excellent',        color: '#4F6AF0', message: 'Vos capacités analytiques sont parfaitement adaptées aux modules techniques SAP.' }
  };

  /**
   * Génère un texte d'interprétation RIASEC.
   * @param {string[]} topDimensions - les 3 dimensions dominantes
   * @returns {string}
   */
  function interpretRiasec(topDimensions) {
    const labels = topDimensions.map(d => RIASEC_LABELS[d]);
    if (!labels[0]) return '';
    return `Votre profil dominant est <strong>${labels[0].emoji} ${labels[0].name}</strong>. ` +
           `${labels[0].desc} ` +
           (labels[1] ? `Vous présentez aussi des traits <strong>${labels[1].name}</strong> et <strong>${labels[2]?.name || ''}</strong>.` : '');
  }

  /**
   * Génère un texte d'interprétation cognitif.
   * @param {string} dominant - dimension dominante
   * @returns {string}
   */
  function interpretCognitif(dominant) {
    const label = COGNITIF_LABELS[dominant];
    if (!label) return '';
    return `Votre mode de traitement privilégié est <strong>${label.emoji} ${label.name}</strong>. ${label.desc}`;
  }

  /**
   * Génère un texte d'interprétation logique.
   * @param {string} niveau - 'faible' | 'moyen' | 'bon' | 'excellent'
   * @returns {Object} { label, color, message }
   */
  function interpretLogique(niveau) {
    return LOGIQUE_NIVEAUX[niveau] ?? LOGIQUE_NIVEAUX.moyen;
  }

  // Getters des labels
  function getRiasecLabel(dim) { return RIASEC_LABELS[dim]; }
  function getCognitifLabel(dim) { return COGNITIF_LABELS[dim]; }

  // ── Labels DISC ───────────────────────────────────────────
  const DISC_LABELS = {
    D: {
      name:  'Dominant',
      emoji: '🦁',
      color: '#E05454',
      desc:  'Vous êtes orienté résultats, décidé et aimez relever des défis. Vous prenez les choses en main.',
      strengths: ['Leadership', 'Prise de décision', 'Orienté résultats', 'Efficacité'],
      challenges: ['Peut manquer de patience', 'Tendance à l\'autoritarisme'],
      sapFit: 'Vous vous épanouirez dans des rôles de chef de projet SAP, consultant senior ou responsable de déploiement.'
    },
    I: {
      name:  'Influent',
      emoji: '🌟',
      color: '#F5A623',
      desc:  'Vous êtes enthousiaste, communicatif et savez fédérer. Vous brillez dans les relations humaines.',
      strengths: ['Communication', 'Persuasion', 'Enthousiasme', 'Créativité'],
      challenges: ['Peut manquer de rigueur', 'Tendance à la désorganisation'],
      sapFit: 'Vous vous épanouirez dans des rôles de consultant fonctionnel, formateur SAP ou avant-vente.'
    },
    S: {
      name:  'Stable',
      emoji: '🏛️',
      color: '#28C97B',
      desc:  'Vous êtes fiable, patient et créez un environnement stable. Vous êtes un pilier pour votre équipe.',
      strengths: ['Fiabilité', 'Écoute', 'Patience', 'Travail d\'équipe'],
      challenges: ['Résistance au changement', 'Peut éviter les conflits nécessaires'],
      sapFit: 'Vous vous épanouirez dans des rôles de support SAP, gestionnaire de clé ou administrateur fonctionnel.'
    },
    C: {
      name:  'Consciencieux',
      emoji: '🔬',
      color: '#4F6AF0',
      desc:  'Vous êtes analytique, méthodique et soucieux de la qualité. Vous excellez dans la précision.',
      strengths: ['Précision', 'Analyse', 'Méthode', 'Qualité'],
      challenges: ['Peut être perfectionniste', 'Tendance à la sur-analyse'],
      sapFit: 'Vous vous épanouirez dans des rôles de développeur ABAP, consultant technique ou auditeur SAP.'
    }
  };

  /**
   * Génère un texte d'interprétation DISC.
   * @param {string} dominant - dimension dominante ('D'|'I'|'S'|'C')
   * @param {string[]} top2   - les 2 dimensions dominantes
   * @returns {string} HTML
   */
  function interpretDisc(dominant, top2 = []) {
    const label = DISC_LABELS[dominant];
    if (!label) return '';
    const second = top2[1] ? DISC_LABELS[top2[1]] : null;
    return `Votre profil dominant est <strong>${label.emoji} ${label.name}</strong>. ` +
           `${label.desc} ` +
           (second ? `Votre profil secondaire <strong>${second.name}</strong> renforce vos capacités relationnelles. ` : '') +
           `<br/><em>${label.sapFit}</em>`;
  }

  function getDiscLabel(dim) { return DISC_LABELS[dim]; }

  // ── Labels de confiance ───────────────────────────────────
  const CONFIDENCE_LEVELS = [
    { min: 85, label: 'Très fiable',  color: '#28C97B', desc: 'Vos réponses sont cohérentes et les tests convergent fortement.' },
    { min: 70, label: 'Fiable',       color: '#4F6AF0', desc: 'Votre profil est bien défini. Les recommandations sont solides.' },
    { min: 55, label: 'Correct',      color: '#F5A623', desc: 'Profil correct. Quelques réponses gagneraient en précision.' },
    { min:  0, label: 'Approximatif', color: '#E05454', desc: 'Des incohérences ont été détectées. Considérez de refaire le test.' }
  ];

  /**
   * Retourne le label de confiance correspondant à un score.
   * @param {number} score - 0–100
   * @returns {{ label, color, desc }}
   */
  function interpretConfidence(score) {
    return CONFIDENCE_LEVELS.find(l => score >= l.min) ?? CONFIDENCE_LEVELS[3];
  }

  return {
    interpretRiasec, interpretCognitif, interpretLogique, interpretConfidence,
    interpretDisc,
    getRiasecLabel, getCognitifLabel, getDiscLabel,
    RIASEC_LABELS, COGNITIF_LABELS, DISC_LABELS
  };

})();
