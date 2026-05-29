/**
 * logique.js – AgentQuestions : Test de raisonnement logique
 * Format : QCM à choix unique, une seule bonne réponse.
 * Score : 1 pt par bonne réponse, 0 sinon.
 * Score max : 15 pts
 */

const LogiqueTest = (() => {

  let questions = [];
  let answers   = {}; // { questionId: option choisie }

  function init(data) {
    questions = data;
    answers   = {};
  }

  function getQuestions() {
    // Mélange les options de chaque question pour éviter l'effet de position
    return questions.map(q => ({
      ...q,
      shuffledOptions: [...q.options].sort(() => Math.random() - 0.5)
    }));
  }

  /**
   * Enregistre la réponse choisie.
   * @param {string} questionId
   * @param {string} option - texte de l'option choisie
   */
  function answer(questionId, option) {
    answers[questionId] = option;
  }

  /**
   * Calcule le score brut (nombre de bonnes réponses).
   * @returns {number} 0 à 15
   */
  function computeScore() {
    let score = 0;
    questions.forEach(q => {
      if (answers[q.id] === q.answer) score++;
    });
    return score;
  }

  /**
   * Retourne le score en pourcentage.
   * @returns {number} 0 à 100
   */
  function getScorePercent() {
    return Math.round((computeScore() / questions.length) * 100);
  }

  /**
   * Retourne le détail des réponses (correcte / incorrecte) pour l'affichage.
   * @returns {Array} [{ id, text, chosen, correct, answer, explication }]
   */
  function getDetail() {
    return questions.map(q => ({
      id:         q.id,
      text:       q.text,
      chosen:     answers[q.id] ?? null,
      correct:    answers[q.id] === q.answer,
      answer:     q.answer,
      explication: q.explication
    }));
  }

  /**
   * Détermine le niveau logique de l'utilisateur.
   * @returns {string} 'faible' | 'moyen' | 'bon' | 'excellent'
   */
  function getNiveau() {
    const pct = getScorePercent();
    if (pct < 35) return 'faible';
    if (pct < 60) return 'moyen';
    if (pct < 85) return 'bon';
    return 'excellent';
  }

  function reset() { answers = {}; }

  return { init, getQuestions, answer, computeScore,
           getScorePercent, getDetail, getNiveau, reset };

})();
