/**
 * disc.js – AgentQuestions : Test de personnalité DISC
 * Dimensions : D (Dominance), I (Influence), S (Stabilité), C (Conformité)
 * Score : échelle de Likert 1→5 par question.
 * 7 questions/dimension (6 normales + 1 inversée) × 5 pts = 35 pts max
 */

const DiscTest = (() => {

  let questions = [];
  let answers   = {};

  function init(data) {
    questions = data;
    answers   = {};
  }

  /** Retourne les questions dans un ordre aléatoire. */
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
   * Les questions inversées sont recodées : 6 - valeur.
   * @returns {Object} { D, I, S, C }
   */
  function computeScores() {
    const scores = { D: 0, I: 0, S: 0, C: 0 };

    questions.forEach(q => {
      const rawVal = answers[q.id] ?? 0;
      const val    = q.reverse ? (6 - rawVal) : rawVal;
      if (scores[q.dimension] !== undefined) {
        scores[q.dimension] += val;
      }
    });

    return scores;
  }

  /**
   * Retourne la dimension DISC dominante.
   * @returns {string} 'D' | 'I' | 'S' | 'C'
   */
  function getDominantDimension() {
    const scores = computeScores();
    return Object.entries(scores)
      .sort((a, b) => b[1] - a[1])[0][0];
  }

  /**
   * Retourne les 2 dimensions DISC dominantes (profil combiné).
   * @returns {string[]}
   */
  function getDominantDimensions() {
    const scores = computeScores();
    return Object.entries(scores)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([dim]) => dim);
  }

  /**
   * Normalise les scores en pourcentage (0-100).
   * @returns {Object} { D, I, S, C }
   */
  function getNormalizedScores() {
    const scores   = computeScores();
    // 7 questions/dimension × 5 pts = 35 max
    const maxScore = questions.filter(q => q.dimension === 'D').length * 5;
    const normalized = {};
    Object.entries(scores).forEach(([dim, val]) => {
      normalized[dim] = Math.round((val / Math.max(maxScore, 1)) * 100);
    });
    return normalized;
  }

  /**
   * Score de cohérence basé sur les questions inversées.
   * Compare la moyenne des réponses normales vs inversées par dimension.
   * @returns {number} 0–100
   */
  function computeCoherence() {
    const DIMS = ['D', 'I', 'S', 'C'];
    let totalCoherence = 0;
    let dimCount = 0;

    DIMS.forEach(dim => {
      const normalQs  = questions.filter(q => q.dimension === dim && !q.reverse);
      const reverseQs = questions.filter(q => q.dimension === dim &&  q.reverse);
      if (normalQs.length === 0 || reverseQs.length === 0) return;

      const answNormal  = normalQs.filter(q => answers[q.id] !== undefined);
      const answReverse = reverseQs.filter(q => answers[q.id] !== undefined);
      if (answNormal.length === 0 || answReverse.length === 0) return;

      const avgN = answNormal.reduce((s, q)  => s + (answers[q.id] - 1) / 4, 0)  / answNormal.length;
      const avgR = answReverse.reduce((s, q) => s + (5 - answers[q.id]) / 4, 0)  / answReverse.length;

      totalCoherence += 1 - Math.abs(avgN - avgR);
      dimCount++;
    });

    return dimCount > 0 ? Math.round((totalCoherence / dimCount) * 100) : 100;
  }

  /** Remet les réponses à zéro. */
  function reset() { answers = {}; }

  return {
    init, getQuestions, answer, computeScores,
    getDominantDimension, getDominantDimensions,
    getNormalizedScores, computeCoherence, reset
  };

})();
