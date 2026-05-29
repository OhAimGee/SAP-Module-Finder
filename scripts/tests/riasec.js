/**
 * riasec.js – AgentQuestions : Test RIASEC
 * Dimensions : R (Réaliste), I (Investigateur), A (Artistique),
 *              S (Social), E (Entrepreneur), C (Conventionnel)
 * Score : échelle de Likert 1→5 par question.
 * Score max par dimension : 5 × 6 = 30 pts
 */

const RiasecTest = (() => {

  // ── État interne ──────────────────────────────────────────
  let questions = [];   // chargées depuis questions.json
  let answers   = {};   // { questionId: valeur 1-5 }

  /**
   * Initialise le test à partir des données JSON.
   * @param {Array} data - tableau riasec de questions.json
   */
  function init(data) {
    questions = data;
    answers   = {};
  }

  /**
   * Retourne la liste des questions dans un ordre aléatoire.
   * @returns {Array}
   */
  function getQuestions() {
    return [...questions].sort(() => Math.random() - 0.5);
  }

  /**
   * Enregistre la réponse à une question.
   * @param {string} questionId
   * @param {number} value - 1 à 5
   */
  function answer(questionId, value) {
    answers[questionId] = parseInt(value, 10);
  }

  /**
   * Calcule les scores bruts par dimension.
   * @returns {Object} { R, I, A, S, E, C } – valeurs 0-30
   */
  function computeScores() {
    const scores = { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 };

    questions.forEach(q => {
      const rawVal = answers[q.id] ?? 0;
      // Les questions inversées sont recodées : 6 - valeur
      const val = q.reverse ? (6 - rawVal) : rawVal;
      if (scores[q.dimension] !== undefined) {
        scores[q.dimension] += val;
      }
    });

    return scores;
  }

  /**
   * Retourne les 3 dimensions dominantes (code RIASEC à 3 lettres).
   * @returns {string[]} ex. ['I', 'C', 'R']
   */
  function getDominantDimensions() {
    const scores = computeScores();
    return Object.entries(scores)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([dim]) => dim);
  }

  /**
   * Normalise les scores en pourcentage (0-100).
   * @returns {Object} { R, I, A, S, E, C } – valeurs 0-100
   */
  function getNormalizedScores() {
    const scores = computeScores();
    // 8 questions/dimension × 5 pts max = 40
    const maxScore = questions.filter(q => q.dimension === 'R').length * 5;
    const normalized = {};
    Object.entries(scores).forEach(([dim, val]) => {
      normalized[dim] = Math.round((val / Math.max(maxScore, 1)) * 100);
    });
    return normalized;
  }

  /**
   * Calcule le score de cohérence basé sur les questions inversées.
   * Compare, pour chaque dimension, la moyenne des réponses normales
   * avec la moyenne des réponses inversées (après récodage).
   * Résultat : 0 (très incohérent) à 100 (parfaitement cohérent).
   * @returns {number}
   */
  function computeCoherence() {
    const DIMS = ['R', 'I', 'A', 'S', 'E', 'C'];
    let totalCoherence = 0;
    let dimCount = 0;

    DIMS.forEach(dim => {
      const normalQs  = questions.filter(q => q.dimension === dim && !q.reverse);
      const reverseQs = questions.filter(q => q.dimension === dim && q.reverse);
      if (normalQs.length === 0 || reverseQs.length === 0) return;

      const answNormal  = normalQs.filter(q => answers[q.id] !== undefined);
      const answReverse = reverseQs.filter(q => answers[q.id] !== undefined);
      if (answNormal.length === 0 || answReverse.length === 0) return;

      // Normalisation sur [0,1] : (valeur - 1) / 4
      const avgN = answNormal.reduce((s, q)  => s + (answers[q.id] - 1) / 4, 0)  / answNormal.length;
      const avgR = answReverse.reduce((s, q) => s + (5 - answers[q.id]) / 4, 0)  / answReverse.length;

      totalCoherence += 1 - Math.abs(avgN - avgR);
      dimCount++;
    });

    return dimCount > 0 ? Math.round((totalCoherence / dimCount) * 100) : 100;
  }

  /** Remet les réponses à zéro. */
  function reset() { answers = {}; }

  // ── API publique ──────────────────────────────────────────
  return { init, getQuestions, answer, computeScores,
           getDominantDimensions, getNormalizedScores, computeCoherence, reset };

})();
