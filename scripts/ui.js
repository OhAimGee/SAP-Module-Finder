/**
 * ui.js – AgentUI : gestion de l'interface utilisateur
 * Responsable de toutes les manipulations DOM, animations et graphiques.
 */

const UI = (() => {

  // ── Références DOM ────────────────────────────────────────
  const screens = {
    home:       document.getElementById('screen-home'),    context:    document.getElementById('screen-context'),    test:       document.getElementById('screen-test'),
    transition: document.getElementById('screen-transition'),
    loading:    document.getElementById('screen-loading'),
    results:    document.getElementById('screen-results'),
    legal:      document.getElementById('screen-legal')
  };

  const globalProgress = document.getElementById('global-progress');


  // Instances Chart.js
  let chartRiasec  = null;
  let chartCognitif = null;
  let chartSap     = null;
  // ── Helpers i18n ─────────────────────────────────────────

  /** Retourne la traduction UI d'une clé pour la langue courante. */
  function _t(key) {
    const lang = window.APP_LANG || 'fr';
    return window.I18N?.[lang]?.ui?.[key] ?? window.I18N?.fr?.ui?.[key] ?? '';
  }

  /** Retourne le texte d'une question dans la langue courante. */
  function getQText(q) {
    const lang = window.APP_LANG || 'fr';
    if (lang === 'fr') return q.text;
    return window.I18N?.[lang]?.questions?.[q.id] || q.text;
  }

  /**
   * Retourne un Map original→traduit pour les options QCM.
   * null si aucune traduction disponible (lang === 'fr').
   */
  function getQDisplayOptions(q) {
    const lang = window.APP_LANG || 'fr';
    if (lang === 'fr') return null;
    const translated = window.I18N?.[lang]?.qcmOptions?.[q.id];
    if (!translated) return null;
    const map = {};
    (q.options || []).forEach((opt, i) => { map[opt] = translated[i] || opt; });
    return map;
  }

  /** Met à jour le DOM avec les traductions de la langue courante. */
  function applyTranslations() {
    const lang = window.APP_LANG || 'fr';
    const t = window.I18N?.[lang]?.ui || window.I18N?.fr?.ui || {};
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.dataset.i18n;
      if (t[key] !== undefined && !Array.isArray(t[key])) {
        el.innerHTML = t[key];
      }
    });
    // Placeholders traduits
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      const key = el.dataset.i18nPlaceholder;
      if (t[key] !== undefined) el.placeholder = t[key];
    });
    // Chips de contexte : clé dérivée du groupe + valeur
    document.querySelectorAll('.context-chips .chip').forEach(chip => {
      const group = chip.closest('.context-chips')?.dataset.group;
      if (group) {
        const key = `chip_${group}_${chip.dataset.value}`;
        if (t[key]) chip.innerHTML = t[key];
      }
    });
  }
  // ── Navigation entre écrans ───────────────────────────────

  /**
   * Affiche l'écran demandé et masque tous les autres.
   * @param {string} name - 'home' | 'test' | 'transition' | 'loading' | 'results'
   */
  function showScreen(name) {
    Object.entries(screens).forEach(([key, el]) => {
      if (!el) return;
      if (key === name) {
        el.style.display = 'flex';
        el.classList.add('active');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        el.style.display = 'none';
        el.classList.remove('active');
      }
    });

    // La barre de progression globale n'apparaît pas sur home, context ou legal
    if (name === 'home' || name === 'context' || name === 'legal') {
      globalProgress.classList.add('hidden');
    } else {
      globalProgress.classList.remove('hidden');
    }
  }

  // ── Progression globale ───────────────────────────────────

  /**
   * Met à jour la barre de progression globale.
   * @param {number} currentStep - 0 à 3 (index du test courant)
   * @param {number} totalSteps  - 4
   */
  function updateGlobalProgress(currentStep, totalSteps) {
    document.querySelectorAll('.step-item').forEach((item, i) => {
      item.classList.remove('active', 'done');
      if (i < currentStep)  item.classList.add('done');
      if (i === currentStep) item.classList.add('active');
      const pctEl = document.getElementById(`step-pct-${i}`);
      if (pctEl && i !== currentStep) pctEl.textContent = '';
    });
  }

  function updateStepPct(stepIndex, qIndex, qTotal) {
    const pctEl = document.getElementById(`step-pct-${stepIndex}`);
    if (!pctEl || qTotal <= 0) return;
    pctEl.textContent = Math.round((qIndex / qTotal) * 100) + ' %';
  }

  // ── Écran de test ─────────────────────────────────────────

  /**
   * Initialise l'en-tête d'un test.
   * @param {Object} config - { icon, title, description }
   */
  function setTestHeader({ icon, title, description }) {
    document.getElementById('test-icon').textContent        = icon;
    document.getElementById('test-title').textContent       = title;
    document.getElementById('test-description').textContent = description;
  }

  /**
   * Affiche une question Likert.
   * @param {Object} question - { id, text }
   * @param {number} index    - position actuelle (0-based)
   * @param {number} total    - nombre total de questions
   */
  function renderLikertQuestion(question, index, total) {
    document.getElementById('question-text').textContent = getQText(question);
    document.getElementById('progress-text').textContent = `${index + 1} / ${total}`;

    const fillPct = Math.round((index / total) * 100);
    document.getElementById('local-fill').style.width = `${fillPct}%`;

    // Réinitialiser la sélection
    document.querySelectorAll('.likert-option').forEach(opt => {
      opt.classList.remove('selected');
      opt.querySelector('input').checked = false;
    });

    // Afficher Likert, masquer QCM
    document.getElementById('likert-scale').style.display = 'flex';
    document.getElementById('qcm-options').style.display  = 'none';

    // Désactiver le bouton suivant jusqu'à une sélection
    document.getElementById('btn-next').disabled = true;
  }

  /**
   * Affiche une question QCM (logique).
   * @param {Object} question - { id, text, shuffledOptions }
   * @param {number} index
   * @param {number} total
   */
  function renderQCMQuestion(question, index, total) {
    document.getElementById('question-text').textContent = getQText(question);
    document.getElementById('progress-text').textContent = `${index + 1} / ${total}`;

    const fillPct = Math.round((index / total) * 100);
    document.getElementById('local-fill').style.width = `${fillPct}%`;

    // Afficher QCM, masquer Likert
    document.getElementById('likert-scale').style.display = 'none';
    const qcmContainer = document.getElementById('qcm-options');
    qcmContainer.style.display = 'flex';
    qcmContainer.innerHTML = '';

    const displayMap = getQDisplayOptions(question);
    (question.shuffledOptions || question.options).forEach(option => {
      const btn = document.createElement('button');
      btn.className      = 'qcm-option';
      btn.dataset.option = option;  // texte FR pour la vérification de la réponse
      btn.textContent    = displayMap ? (displayMap[option] || option) : option;
      qcmContainer.appendChild(btn);
    });

    document.getElementById('btn-next').disabled = true;
  }

  // ── Transition entre tests ────────────────────────────────

  /**
   * Configure l'écran de transition.
   * @param {Object} config - { icon, title, message }
   */
  function setTransition({ icon, title, message }) {
    document.getElementById('transition-icon').textContent   = icon;
    document.getElementById('transition-title').textContent  = title;
    document.getElementById('transition-message').textContent = message;
  }

  // ── Résultats ─────────────────────────────────────────────

  /**
   * Affiche les cartes de recommandation (top 3).
   * @param {Array} top3 - [{ module, fullName, emoji, color, score }]
   */
  function renderRecommendations(top3, confidence) {
    const grid = document.getElementById('recommendations-grid');
    grid.innerHTML = '';

    const ranks = ['🥇', '🥈', '🥉'];
    // La confiance diminue légèrement pour les rangs 2 et 3
    const confidenceByRank = [confidence, Math.max(confidence - 8, 10), Math.max(confidence - 15, 10)];

    top3.forEach((item, i) => {
      const conf = confidenceByRank[i];
      const card = document.createElement('div');
      card.className = `recommendation-card recommendation-card--rank-${i + 1}`;
      card.innerHTML = `
        <div class="recommendation-card__rank">${ranks[i]}</div>
        <div class="confidence-badge" style="background:${item.color}20;color:${item.color}">${_t('confidence')||'Confiance'} ${conf} %</div>
        <div class="recommendation-card__icon">${item.emoji}</div>
        <div class="recommendation-card__module" style="color:${item.color}">${item.module}</div>
        <div class="recommendation-card__name">${item.fullName}</div>
        <div class="recommendation-card__score-bar">
          <div class="recommendation-card__score-fill"
               style="background:${item.color}; width:0%"
               data-target="${item.score}">
          </div>
        </div>
      `;
      grid.appendChild(card);
    });

    // Animer les barres après insertion
    requestAnimationFrame(() => {
      document.querySelectorAll('.recommendation-card__score-fill').forEach(bar => {
        bar.style.width = `${bar.dataset.target}%`;
      });
    });
  }

  /**
   * Dessine le graphique radar RIASEC.
   * @param {Object} scores - { R, I, A, S, E, C } normalisés 0-100
   */
  function renderChartRiasec(scores) {
    const ctx = document.getElementById('chart-riasec').getContext('2d');
    if (chartRiasec) chartRiasec.destroy();

    chartRiasec = new Chart(ctx, {
      type: 'radar',
      data: {
        labels: _t('riasecLabels') || ['Réaliste', 'Investigateur', 'Artistique', 'Social', 'Entrepreneur', 'Conventionnel'],
        datasets: [{
          label: _t('chartProfile') || 'Votre profil',
          data: [scores.R, scores.I, scores.A, scores.S, scores.E, scores.C],
          backgroundColor: 'rgba(79, 106, 240, 0.15)',
          borderColor:     '#4F6AF0',
          borderWidth: 2.5,
          pointBackgroundColor: '#4F6AF0',
          pointRadius: 4
        }]
      },
      options: {
        scales: { r: { min: 0, max: 100, ticks: { stepSize: 20 } } },
        plugins: { legend: { display: false } }
      }
    });
  }

  /**
   * Dessine le graphique en barres horizontales cognitif.
   * @param {Object} scores - { analyse, communication, structure, creativite } 0-100
   */
  function renderChartCognitif(scores) {
    const ctx = document.getElementById('chart-cognitif').getContext('2d');
    if (chartCognitif) chartCognitif.destroy();

    const colors = ['#4F6AF0', '#28C97B', '#F5A623', '#E8659A'];

    chartCognitif = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: _t('cognitifLabels') || ['Analyse', 'Communication', 'Structure', 'Créativité'],
        datasets: [{
          label: _t('chartScore') || 'Score (%)',
          data: [scores.analyse, scores.communication, scores.structure, scores.creativite],
          backgroundColor: colors,
          borderRadius: 8,
          borderSkipped: false
        }]
      },
      options: {
        indexAxis: 'y',
        scales: {
          x: { min: 0, max: 100 }
        },
        plugins: { legend: { display: false } }
      }
    });
  }

  /**
   * Dessine le graphique en barres verticales affinité SAP.
   * @param {Object} scores - { FI, CO, ... } 0-100
   */
  function renderChartSAP(scores) {
    const ctx = document.getElementById('chart-sap').getContext('2d');
    if (chartSap) chartSap.destroy();

    const moduleColors = {
      FI: '#4F6AF0', CO: '#7C5CBF', MM: '#F5A623', SD: '#28C97B',
      PP: '#E05454', HCM: '#E8659A', Basis: '#5EC4C8', ABAP: '#F06A28', BI: '#2193B0'
    };

    const labels = Object.keys(scores);
    const data   = Object.values(scores);
    const bgColors = labels.map(l => moduleColors[l] ?? '#4F6AF0');

    chartSap = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: _t('chartAffinity') || 'Affinité (%)',
          data,
          backgroundColor: bgColors,
          borderRadius: 6,
          borderSkipped: false
        }]
      },
      options: {
        scales: { y: { min: 0, max: 100 } },
        plugins: { legend: { display: false } }
      }
    });
  }

  /**
   * Affiche l'interprétation sous le graphique RIASEC.
   * @param {string} html
   */
  function setRiasecInterpretation(html) {
    document.getElementById('riasec-interpretation').innerHTML = html;
  }

  /**
   * Dessine le graphique radar DISC et affiche les 4 badges de profil.
   * @param {Object} scores - { D, I, S, C } 0-100
   */
  function renderChartDisc(scores) {
    const ctx = document.getElementById('chart-disc').getContext('2d');
    if (window._chartDisc) window._chartDisc.destroy();

    window._chartDisc = new Chart(ctx, {
      type: 'radar',
      data: {
        labels: _t('discLabels') || ['D – Dominant', 'I – Influent', 'S – Stable', 'C – Consciencieux'],
        datasets: [{
          label: _t('chartProfile') || 'Profil DISC',
          data: [scores.D, scores.I, scores.S, scores.C],
          backgroundColor: 'rgba(79,106,240,0.15)',
          borderColor: '#4F6AF0',
          borderWidth: 2,
          pointBackgroundColor: ['#E05454', '#F5A623', '#28C97B', '#4F6AF0'],
          pointRadius: 5
        }]
      },
      options: {
        scales: {
          r: {
            min: 0, max: 100,
            ticks: { stepSize: 25, display: false },
            grid: { color: 'rgba(0,0,0,0.07)' }
          }
        },
        plugins: { legend: { display: false } }
      }
    });
  }

  /**
   * Affiche les badges de profil DISC et le texte d'interprétation.
   * @param {string} html      - texte d'interprétation
   * @param {Object} discInfo  - { name, emoji, color, strengths, challenges }
   */
  function setDiscInterpretation(html, discInfo) {
    document.getElementById('disc-interpretation').innerHTML = html;

    const container = document.getElementById('disc-profile-container');
    if (!container || !discInfo) return;

    const DISC_COLORS = { D: '#E05454', I: '#F5A623', S: '#28C97B', C: '#4F6AF0' };
    const DISC_DATA   = Interpretation.DISC_LABELS;

    container.innerHTML = Object.entries(DISC_DATA).map(([key, info]) => {
      const isActive = info.name === discInfo.name;
      return `
        <div class="disc-badge ${isActive ? 'disc-badge--active' : ''}" style="--disc-color:${DISC_COLORS[key]}">
          <div class="disc-badge__letter">${key}</div>
          <div class="disc-badge__name">${info.emoji} ${info.name}</div>
          ${isActive ? `<div class="disc-badge__strengths">${info.strengths.map(s => `<span class="disc-tag">${s}</span>`).join('')}</div>` : ''}
        </div>
      `;
    }).join('');
  }

  /**
   * Affiche l'interprétation sous le graphique cognitif.
   * @param {string} html
   */
  function setCognitifInterpretation(html) {
    document.getElementById('cognitif-interpretation').innerHTML = html;
  }

  /**
   * Affiche le score logique (cercle + texte).
   * @param {number} score    - ex: 10
   * @param {number} total    - ex: 15
   * @param {Object} niveauInfo - { label, color, message }
   */
  function renderLogicScore(score, total, niveauInfo) {
    const container = document.getElementById('logic-score-container');
    container.innerHTML = `
      <div class="logic-score-circle" style="border-color:${niveauInfo.color}">
        <div class="logic-score-circle__number" style="color:${niveauInfo.color}">${score}/${total}</div>
        <div class="logic-score-circle__label">${niveauInfo.label}</div>
      </div>
      <div class="logic-score-text">
        <p>${niveauInfo.message}</p>
      </div>
    `;
  }

  /**
   * Récupère les réponses des chips de contexte.
   * @returns {Object} ex: { domain: 'finance', sapExp: 'none', taskPref: 'data', environment: 'esn' }
   */
  function getContextAnswers() {
    const result = {};
    document.querySelectorAll('.context-chips').forEach(group => {
      const selected = group.querySelector('.chip.selected');
      if (selected) {
        result[group.dataset.group] = selected.dataset.value;
      }
    });
    return result;
  }

  /**
   * Affiche le bloc fiabilité dans les résultats.
   * @param {number} riasecCoherence  - 0-100
   * @param {number} cognitifCoherence - 0-100
   * @param {number} confidence       - 0-100
   * @param {Object} confidenceInfo   - { label, color, desc }
   */
  function renderReliability(riasecCoherence, cognitifCoherence, confidence, confidenceInfo) {
    const container = document.getElementById('reliability-container');
    if (!container) return;

    const lowCoherence = riasecCoherence < 50 || cognitifCoherence < 50;
    const warningHtml = lowCoherence ? `
      <div class="coherence-warning">
        ${_t('coherenceWarning') || '⚠️ <strong>Attention :</strong> certaines de vos réponses semblent contradictoires. Les résultats sont indicatifs — répondez instinctivement sans sur-analyser.'}
      </div>` : '';

    const r = Math.round;
    container.innerHTML = `
      ${warningHtml}
      <div class="reliability-grid">
        <div class="reliability-item">
          <div class="reliability-item__gauge">
            <svg class="gauge-svg" viewBox="0 0 36 36">
              <circle cx="18" cy="18" r="15.9" fill="none" stroke="#e9ecef" stroke-width="3"/>
              <circle cx="18" cy="18" r="15.9" fill="none"
                stroke="${confidenceInfo.color}" stroke-width="3"
                stroke-dasharray="${r(confidence)}, 100"
                stroke-linecap="round"/>
              <text x="18" y="20.5" text-anchor="middle"
                font-size="8" font-weight="800"
                fill="${confidenceInfo.color}"
                transform="rotate(90, 18, 18) translate(0, -36)"
                style="transform-origin:18px 18px">${r(confidence)}%</text>
            </svg>
          </div>
          <div class="reliability-item__info">
            <strong>${_t('reliabilityTitle')||'Fiabilité globale'}</strong>
            <span class="reliability-badge" style="background:${confidenceInfo.color}20;color:${confidenceInfo.color}">
              ${confidenceInfo.label}
            </span>
            <p>${confidenceInfo.desc}</p>
          </div>
        </div>
        <div class="reliability-bars">
          <div class="rbar">
            <span>${_t('coherenceRiasec')||'Cohérence RIASEC'}</span>
            <div class="rbar__track">
              <div class="rbar__fill" style="width:${r(riasecCoherence)}%;background:${riasecCoherence >= 60 ? '#22c55e' : riasecCoherence >= 40 ? '#f59e0b' : '#ef4444'}"></div>
            </div>
            <span>${r(riasecCoherence)}%</span>
          </div>
          <div class="rbar">
            <span>${_t('coherenceCognitif')||'Cohérence cognitif'}</span>
            <div class="rbar__track">
              <div class="rbar__fill" style="width:${r(cognitifCoherence)}%;background:${cognitifCoherence >= 60 ? '#22c55e' : cognitifCoherence >= 40 ? '#f59e0b' : '#ef4444'}"></div>
            </div>
            <span>${r(cognitifCoherence)}%</span>
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Génère les cartes de description détaillée des modules recommandés.
   * @param {Array} top3
   */
  function renderModulesDetail(top3) {
    const container = document.getElementById('modules-detail');
    container.innerHTML = '';

    top3.forEach(item => {
      const card = document.createElement('div');
      card.className = 'module-detail-card';
      card.innerHTML = `
        <div class="module-detail-card__badge" style="background:${item.color}">${item.module}</div>
        <div class="module-detail-card__content">
          <h3>${item.emoji} ${item.fullName}</h3>
          <p>${item.description}</p>
          <div class="module-detail-card__tags">
            ${item.tags.map(t => `<span class="tag">${t}</span>`).join('')}
          </div>
          <div class="module-detail-card__tags" style="margin-top:.5rem">
            ${item.metiers.map(m => `<span class="tag" style="border-color:${item.color};color:${item.color}">👤 ${m}</span>`).join('')}
          </div>
        </div>
      `;
      container.appendChild(card);
    });
  }

  return {
    showScreen, updateGlobalProgress, updateStepPct, setTestHeader,
    renderLikertQuestion, renderQCMQuestion, setTransition,
    getContextAnswers, applyTranslations,
    renderRecommendations, renderChartRiasec, renderChartCognitif, renderChartSAP,
    renderChartDisc, setDiscInterpretation,
    setRiasecInterpretation, setCognitifInterpretation,
    renderLogicScore, renderModulesDetail, renderReliability
  };

})();
