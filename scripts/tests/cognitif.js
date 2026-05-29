/**
 * cognitif.js – AgentQuestions : Test de préférences cognitives
 * Dimensions : analyse, communication, structure, creativite
 * Score : Likert 1→5 par question.
 * Score max par dimension : 5 × 5 = 25 pts
 */

const CognitifTest = (() => {

  let questions = [];
  let answers   = {};

  function init(data) {
    questions = data;
    answers   = {};
  }

  function getQuestions() {
    return [...questions].sort(() => Math.random() - 0.5);
  }

  function answer(questionId, value) {
    answers[questionId] = parseInt(value, 10);
  }

  /**
   * Calcule les scores bruts par dimension cognitive.
   * @returns {Object} { analyse, communication, structure, creativite }
   */
  function computeScores() {
    const scores = {
      analyse:       0,
      communication: 0,
      structure:     0,
      creativite:    0
    };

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
   * Retourne la dimension dominante.
   * @returns {string}
   */
  function getDominantDimension() {
    const scores = computeScores();
    return Object.entries(scores)
      .sort((a, b) => b[1] - a[1])[0][0];
  }

  /**
   * Normalise les scores en pourcentage (0-100).
   * @returns {Object}
   */
  function getNormalizedScores() {
    const scores  = computeScores();
    // 6 questions/dimension × 5 pts max = 30
    const maxScore = questions.filter(q => q.dimension === 'analyse').length * 5;
    const normalized = {};
    Object.entries(scores).forEach(([dim, val]) => {
      normalized[dim] = Math.round((val / Math.max(maxScore, 1)) * 100);
    });
    return normalized;
  }

  /**
   * Score de cohérence : compare questions normales vs inversées par dimension.
   * @returns {number} 0–100
   */
  function computeCoherence() {
    const DIMS = ['analyse', 'communication', 'structure', 'creativite'];
    let totalCoherence = 0;
    let dimCount = 0;

    DIMS.forEach(dim => {
      const normalQs  = questions.filter(q => q.dimension === dim && !q.reverse);
      const reverseQs = questions.filter(q => q.dimension === dim && q.reverse);
      if (normalQs.length === 0 || reverseQs.length === 0) return;

      const answNormal  = normalQs.filter(q => answers[q.id] !== undefined);
      const answReverse = reverseQs.filter(q => answers[q.id] !== undefined);
      if (answNormal.length === 0 || answReverse.length === 0) return;

      const avgN = answNormal.reduce((s, q)  => s + (answers[q.id] - 1) / 4, 0) / answNormal.length;
      const avgR = answReverse.reduce((s, q) => s + (5 - answers[q.id]) / 4, 0) / answReverse.length;

      totalCoherence += 1 - Math.abs(avgN - avgR);
      dimCount++;
    });

    return dimCount > 0 ? Math.round((totalCoherence / dimCount) * 100) : 100;
  }

  function reset() { answers = {}; }

  return { init, getQuestions, answer, computeScores,
           getDominantDimension, getNormalizedScores, computeCoherence, reset };

})();
