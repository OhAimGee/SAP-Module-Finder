/**
 * affiniteSAP.js – AgentQuestions : Test d'affinité SAP
 * Format : Likert 1→5.
 * Chaque question peut pointer vers un ou plusieurs modules SAP.
 * Score max par module : variable (nb questions × 5)
 */

const AffiniteSAPTest = (() => {

  // Liste des modules SAP reconnus
  const MODULES = ['FI', 'CO', 'MM', 'SD', 'PP', 'HCM', 'Basis', 'ABAP', 'BI'];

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
   * Calcule les scores bruts par module SAP.
   * Chaque réponse est répartie équitablement sur les modules ciblés.
   * Ex : question visant [FI, CO] avec score 4 → +4 sur FI ET +4 sur CO.
   *
   * @returns {Object} { FI: n, CO: n, ... }
   */
  function computeScores() {
    const scores = {};
    MODULES.forEach(m => { scores[m] = 0; });

    questions.forEach(q => {
      const val = answers[q.id] ?? 0;
      q.modules.forEach(mod => {
        if (scores[mod] !== undefined) {
          scores[mod] += val;
        }
      });
    });

    return scores;
  }

  /**
   * Normalise les scores entre 0 et 100.
   * Pour un module M, le score max possible = (nb questions ciblant M) × 5.
   * @returns {Object}
   */
  function getNormalizedScores() {
    // Calculer le poids max de chaque module
    const maxScores = {};
    MODULES.forEach(m => { maxScores[m] = 0; });
    questions.forEach(q => {
      q.modules.forEach(mod => {
        if (maxScores[mod] !== undefined) maxScores[mod] += 5;
      });
    });

    const raw = computeScores();
    const normalized = {};
    MODULES.forEach(m => {
      const max = maxScores[m] || 1;
      normalized[m] = Math.round((raw[m] / max) * 100);
    });
    return normalized;
  }

  /**
   * Retourne les modules classés du plus au moins affin.
   * @returns {string[]} ex. ['FI', 'CO', 'BI', ...]
   */
  function getRankedModules() {
    const norm = getNormalizedScores();
    return Object.entries(norm)
      .sort((a, b) => b[1] - a[1])
      .map(([mod]) => mod);
  }

  function reset() { answers = {}; }

  return { init, getQuestions, answer, computeScores,
           getNormalizedScores, getRankedModules, MODULES, reset };

})();
