/**
 * recommandationSAP.js – AgentScoring : algorithme de recommandation
 * Combine les 4 scores (RIASEC, Cognitif, Logique, Affinité SAP)
 * pour recommander 1 à 3 modules SAP, avec score de confiance.
 */

const RecommandationSAP = (() => {

  // ── Base de connaissance des modules SAP ─────────────────
  // Pour chaque module : profil RIASEC compatible, dimensions cognitives,
  // niveau logique minimum requis, description, métiers associés.
  const MODULES_DATA = {
    FI: {
      fullName:  'Finance (FI)',
      emoji:     '💰',
      color:     '#4F6AF0',
      riasec:    ['C', 'I', 'E'],
      cognitif:  ['analyse', 'structure'],
      disc:      ['C', 'D'],
      logiqueMin: 'moyen',
      description: 'Gestion de la comptabilité générale, auxiliaire, immobilisations, clôtures financières.',
      metiers:   ['Comptable', 'Contrôleur financier', 'Consultant SAP FI', 'DAF'],
      tags:      ['Comptabilité', 'Bilan', 'Trésorerie', 'Clôture']
    },
    CO: {
      fullName:  'Contrôle de gestion (CO)',
      emoji:     '📊',
      color:     '#7C5CBF',
      riasec:    ['C', 'I', 'E'],
      cognitif:  ['analyse', 'structure'],
      disc:      ['C', 'D'],
      logiqueMin: 'bon',
      description: 'Pilotage des coûts, centres de profit, budgets, reporting interne.',
      metiers:   ['Contrôleur de gestion', 'Analyste financier', 'Consultant SAP CO'],
      tags:      ['Budget', 'Coûts', 'Reporting', 'KPI']
    },
    MM: {
      fullName:  'Gestion des achats et stocks (MM)',
      emoji:     '📦',
      color:     '#F5A623',
      riasec:    ['C', 'R', 'E'],
      cognitif:  ['structure', 'analyse'],
      disc:      ['C', 'S'],
      logiqueMin: 'moyen',
      description: 'Approvisionnements, gestion des stocks, réception de marchandises, factures fournisseurs.',
      metiers:   ['Acheteur', 'Gestionnaire de stocks', 'Supply Chain', 'Consultant SAP MM'],
      tags:      ['Achats', 'Stocks', 'Fournisseurs', 'Logistique']
    },
    SD: {
      fullName:  'Ventes et distribution (SD)',
      emoji:     '🛒',
      color:     '#28C97B',
      riasec:    ['E', 'S', 'C'],
      cognitif:  ['communication', 'structure'],
      disc:      ['I', 'D'],
      logiqueMin: 'moyen',
      description: 'Processus de vente, facturation client, gestion des commandes et livraisons.',
      metiers:   ['Commercial', 'ADV', 'Responsable logistique', 'Consultant SAP SD'],
      tags:      ['Ventes', 'Clients', 'Commandes', 'Facturation']
    },
    PP: {
      fullName:  'Gestion de production (PP)',
      emoji:     '🏭',
      color:     '#E05454',
      riasec:    ['R', 'C', 'I'],
      cognitif:  ['structure', 'analyse'],
      disc:      ['C', 'S'],
      logiqueMin: 'bon',
      description: 'Planification de la production, ordres de fabrication, nomenclatures, gammes.',
      metiers:   ['Responsable production', 'Planificateur', 'Ingénieur méthodes', 'Consultant SAP PP'],
      tags:      ['Production', 'Fabrication', 'Planning', 'Nomenclature']
    },
    HCM: {
      fullName:  'Ressources humaines (HCM)',
      emoji:     '👥',
      color:     '#E8659A',
      riasec:    ['S', 'C', 'E'],
      cognitif:  ['communication', 'structure'],
      disc:      ['S', 'I'],
      logiqueMin: 'faible',
      description: 'Gestion administrative RH, paie, recrutement, formation, compétences.',
      metiers:   ['RRH', 'Gestionnaire paie', 'Consultant SAP HCM', 'DRH'],
      tags:      ['RH', 'Paie', 'Recrutement', 'Formation']
    },
    Basis: {
      fullName:  'Administration système (Basis)',
      emoji:     '⚙️',
      color:     '#5EC4C8',
      riasec:    ['R', 'I', 'C'],
      cognitif:  ['structure', 'analyse'],
      disc:      ['C', 'S'],
      logiqueMin: 'bon',
      description: 'Administration des systèmes SAP, transports, sécurité, performances, mises à jour.',
      metiers:   ['Administrateur SAP Basis', 'Architecte infrastructure', 'DSI'],
      tags:      ['Technique', 'Infrastructure', 'Sécurité', 'Administration']
    },
    ABAP: {
      fullName:  'Développement ABAP',
      emoji:     '💻',
      color:     '#F06A28',
      riasec:    ['I', 'R', 'C'],
      cognitif:  ['analyse', 'structure'],
      disc:      ['C', 'D'],
      logiqueMin: 'excellent',
      description: 'Développement sur mesure dans SAP : programmes, rapports, interfaces, user exits.',
      metiers:   ['Développeur ABAP', 'Consultant technique SAP', 'Architecte SAP'],
      tags:      ['Code', 'Développement', 'ABAP', 'Personnalisation']
    },
    BI: {
      fullName:  'Business Intelligence (BI/Analytics)',
      emoji:     '📈',
      color:     '#2193B0',
      riasec:    ['I', 'C', 'E'],
      cognitif:  ['analyse', 'creativite'],
      disc:      ['C', 'I'],
      logiqueMin: 'bon',
      description: 'Reporting, tableaux de bord, SAP BW/BI, analyse décisionnelle.',
      metiers:   ['Data Analyst', 'Consultant BI', 'Responsable reporting', 'CDO'],
      tags:      ['Data', 'Reporting', 'Dashboard', 'Décisionnel']
    }
  };

  // Ordre de priorité des niveaux logiques
  const NIVEAU_ORDER = { faible: 0, moyen: 1, bon: 2, excellent: 3 };

  // ── Poids contextuel par domaine / préférence ──────────────
  // Bonus en points (ajouté au score final 0-100, plafonné à 100)
  const CONTEXT_WEIGHTS = {
    domain: {
      finance:    { FI: 15, CO: 10 },
      supply:     { MM: 15, PP: 10, SD: 5 },
      rh:         { HCM: 18 },
      it:         { ABAP: 15, Basis: 12, BI: 8 },
      commercial: { SD: 15, MM: 5 },
      production: { PP: 15, MM: 10 },
      autre:      {}
    },
    taskPref: {
      data:    { FI: 8, CO: 10, BI: 12 },
      people:  { HCM: 12, SD: 10 },
      tech:    { ABAP: 15, Basis: 12 },
      process: { MM: 10, PP: 8, SD: 8 }
    },
    environment: {
      bigcorp: { FI: 5, CO: 5, PP: 8 },
      esn:     { ABAP: 8, Basis: 8, BI: 5 },
      pme:     { SD: 5, MM: 5 },
      public:  { HCM: 8, CO: 5 }
    }
  };

  /**
   * Calcule un score de compatibilité (0-100) pour chaque module.
   *
   * Algorithme :
   *  - 40 % : score d'affinité SAP direct (déjà normalisé 0-100)
   *  - 30 % : correspondance RIASEC (nb de dimensions communes / 3)
   *  - 20 % : correspondance cognitif (dimension dominante dans le profil du module)
   *  - 10 % : niveau logique suffisant (1 = oui, 0.5 = juste sous le seuil, 0 = sous)
   *
   * @param {Object} params
   * @param {Object} params.riasecScores      - scores normalisés RIASEC
   * @param {string[]} params.riasecTop3      - 3 dimensions dominantes
   * @param {Object} params.cognitifScores    - scores normalisés cognitif
   * @param {string}  params.cognitifDominant - dimension dominante
   * @param {string}  params.logiqueNiveau    - 'faible'|'moyen'|'bon'|'excellent'
   * @param {Object}  params.sapScores        - scores normalisés affinité SAP
   * @returns {Array} modules classés [{ module, fullName, score, emoji, color }]
   */
  function computeRecommandations({ riasecTop3, cognitifDominant, logiqueNiveau, sapScores, contextAnswers = {}, discDominant = null }) {
    const results = [];

    // Construction du bonus contextuel par module
    const contextBonus = {};
    AffiniteSAPTest.MODULES.forEach(m => { contextBonus[m] = 0; });

    ['domain', 'taskPref', 'environment'].forEach(key => {
      const val = contextAnswers[key];
      const table = CONTEXT_WEIGHTS[key];
      if (val && table && table[val]) {
        Object.entries(table[val]).forEach(([mod, pts]) => {
          if (contextBonus[mod] !== undefined) contextBonus[mod] += pts;
        });
      }
    });

    Object.entries(MODULES_DATA).forEach(([key, mod]) => {
      // 1. Score affinité SAP direct (40 %)
      const sapScore = (sapScores[key] ?? 0) * 0.40;

      // 2. RIASEC : nb de dimensions communes entre riasecTop3 et mod.riasec (30 %)
      const riasecMatch = riasecTop3.filter(d => mod.riasec.includes(d)).length;
      const riasecScore = (riasecMatch / Math.min(mod.riasec.length, 3)) * 100 * 0.30;

      // 3. Cognitif : dimension dominante dans le profil du module (20 %)
      const cognitifMatch = mod.cognitif.includes(cognitifDominant) ? 1 : 0.3;
      const cognitifScore = cognitifMatch * 100 * 0.20;

      // 4. Niveau logique (10 %)
      const userLevel  = NIVEAU_ORDER[logiqueNiveau]  ?? 0;
      const reqLevel   = NIVEAU_ORDER[mod.logiqueMin] ?? 0;
      let logiqueScore = 0;
      if (userLevel >= reqLevel) logiqueScore = 1;
      else if (userLevel === reqLevel - 1) logiqueScore = 0.5;
      const logiqueContrib = logiqueScore * 100 * 0.10;

      // 5. DISC : dimension dominante dans le profil du module (10 %)
      // Réduction équivalente du poids SAP (40% → 30%) pour intégrer DISC
      const discMatch = discDominant && mod.disc ? (mod.disc.includes(discDominant) ? 1 : 0.2) : 0.5;
      const discContrib = discMatch * 100 * 0.10;

      // 6. Bonus contextuel (plafonné à +15 pts)
      const ctxBonus = Math.min(contextBonus[key] ?? 0, 15);

      const total = Math.round(sapScore * 0.75 + riasecScore + cognitifScore + logiqueContrib + discContrib + ctxBonus);

      results.push({
        module:    key,
        fullName:  mod.fullName,
        emoji:     mod.emoji,
        color:     mod.color,
        score:     Math.min(total, 100),
        tags:      mod.tags,
        metiers:   mod.metiers,
        description: mod.description
      });
    });

    // Trier par score décroissant
    return results.sort((a, b) => b.score - a.score);
  }

  /**
   * Retourne les 3 meilleurs modules.
   * @param {Object} params - cf. computeRecommandations
   * @returns {Array} top 3
   */
  function getTop3(params) {
    return computeRecommandations(params).slice(0, 3);
  }

  /** Retourne tous les modules classés (utile pour les résultats détaillés). */
  function getAllRanked(params) {
    return computeRecommandations(params);
  }

  /**
   * Calcule un score de confiance global (0–99%) basé sur :
   *  - la cohérence des réponses (50 %)
   *  - la convergence entre l'affinité SAP directe et le top module algorithmique (50 %)
   * @param {Object} params
   * @param {number} params.riasecCoherence   - 0–100
   * @param {number} params.cognitifCoherence - 0–100
   * @param {string} params.top1Module        - module recommandé #1
   * @param {string[]} params.sapRanked       - modules classés par affinité SAP directe
   * @returns {number} 0–99
   */
  function computeConfidence({ riasecCoherence, cognitifCoherence, top1Module, sapRanked }) {
    // Cohérence des réponses
    const coherenceScore = (riasecCoherence * 0.6 + cognitifCoherence * 0.4);

    // Convergence : le top module algorithmique est-il dans le top 3 de l'affinité SAP ?
    let convergence = 40; // base
    if (sapRanked[0] === top1Module)                       convergence = 100;
    else if (sapRanked.slice(0, 2).includes(top1Module))   convergence = 80;
    else if (sapRanked.slice(0, 3).includes(top1Module))   convergence = 65;

    const confidence = Math.round(coherenceScore * 0.5 + convergence * 0.5);
    return Math.min(Math.max(confidence, 20), 99);
  }

  /** Retourne les données statiques d'un module. */
  function getModuleData(key) { return MODULES_DATA[key] ?? null; }

  return { computeRecommandations, getTop3, getAllRanked, computeConfidence, getModuleData, MODULES_DATA };

})();
