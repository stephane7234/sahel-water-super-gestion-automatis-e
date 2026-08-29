/**
 * SAHEL WATER SANITATION & ENVIRONMENT
 * Application de Gestion des Stagiaires & Vérification d'Attestations
 * Maroua, Cameroun - Version Professionnelle
 */

// --- BASE DE DONNÉES INITIALE ---
const INITIAL_DATABASE = [
  {
    id: '1',
    code: 'SW-2026-0801',
    nom: 'LUCI',
    prenoms: 'anne',
    sexe: 'F',
    universite: 'Université de Maroua',
    filiere: 'Génie de l\'Eau, Assainissement & Environnement',
    dateDebut: '2026-08-01',
    dateFin: '2026-08-31',
    dateNaissance: '2001-04-12',
    lieuNaissance: 'Maroua',
    telephone: '+237 699 12 34 56',
    email: 'lucianne@gmail.cm',
    niveauEtude: 'Master 1',
    theme: 'Optimisation des réseaux d\'adduction en eau potable et valorisation des eaux usées traitées en zone sahélienne',
    mention: 'Très Bien',
    photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
    statut: 'Terminé',
    dateCreation: '2026-08-01T08:00:00Z',
    dateEmission: '2026-08-31',
    responsableNom: 'Patrice HASSANA',
    responsableTitre: 'Directeur Général'
  },
  {
    id: '2',
    code: 'SW-2026-0802',
    nom: 'AÏSSATOU',
    prenoms: 'Bouba Fadimatou',
    sexe: 'F',
    universite: 'Institut Universitaire de Technologie (IUT) de Maroua',
    filiere: 'Génie Civil & BTP',
    dateDebut: '2026-07-01',
    dateFin: '2026-08-30',
    dateNaissance: '2002-09-18',
    lieuNaissance: 'Garoua',
    telephone: '+237 677 88 99 00',
    email: 'aissatou.bouba@gmail.com',
    niveauEtude: 'Licence 3',
    theme: 'Dimensionnement hydraulique des forages solaires pour les communautés rurales de l\'Extrême-Nord',
    mention: 'Excellent',
    photo: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&auto=format&fit=crop&q=80',
    statut: 'Terminé',
    dateCreation: '2026-07-01T09:00:00Z',
    dateEmission: '2026-08-30',
    responsableNom: 'Patrice HASSANA',
    responsableTitre: 'Directeur Général'
  },
  {
    id: '3',
    code: 'SW-2026-0803',
    nom: 'MAMOUDOU',
    prenoms: 'Oumarou Djoulde',
    sexe: 'M',
    universite: 'École Nationale Supérieure Polytechnique de Maroua (ENSPM)',
    filiere: 'Énergies Renouvelables & Traitement des Eaux',
    dateDebut: '2026-08-15',
    dateFin: '2026-10-15',
    dateNaissance: '2000-11-23',
    lieuNaissance: 'Mokolo',
    telephone: '+237 690 45 67 89',
    email: 'mamoudou.oumarou@enspm.cm',
    niveauEtude: 'Ingénieur 4e année',
    theme: 'Système de pompage photovoltaïque autonome et télégestion des bornes-fontaines',
    mention: 'En cours d\'évaluation',
    photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
    statut: 'En cours',
    dateCreation: '2026-08-15T10:00:00Z',
    dateEmission: '',
    responsableNom: 'Patrice HASSANA',
    responsableTitre: 'Directeur Général'
  }
];

// --- PARAMETRES ENTREPRISE ---
const DEFAULT_COMPANY_SETTINGS = {
    "nom":  "SAHEL WATER, SANITATION AND ENVIRONMENT",
    "directeur":  "Patrice HASSANA",
    "titre":  "Directeur GÃ©nÃ©ral",
    "ville":  "Maroua",
    "pays":  "Cameroun",
    "email":  "contact@sahelwater.cm",
    "telephone":  "+237 699 00 00 00",
    "siteWeb":  "www.sahelwater.cm"
};

// --- ETAT GLOBAL DE L'APPLICATION ---
const STATE = {
  interns: [],
  settings: DEFAULT_COMPANY_SETTINGS,
  currentView: 'home',
  adminTab: 'interns',
  activeIntern: null,
  isAuthenticated: false,
  html5QrCode: null,
  sidebarOpen: false
};

// --- INITIALISATION DU STOCKAGE AVEC SYNCHRONISATION SERVEUR ---
async function initStorage() {
  // 1. Chargement initial rapide depuis le cache local (localStorage)
  const storedInterns = localStorage.getItem('sw_interns_db');
  if (storedInterns) {
    try {
      STATE.interns = JSON.parse(storedInterns);
    } catch (e) {
      STATE.interns = INITIAL_DATABASE;
    }
  } else {
    STATE.interns = INITIAL_DATABASE;
    saveStorageLocal();
  }

  const storedSettings = localStorage.getItem('sw_company_settings');
  if (storedSettings) {
    try {
      STATE.settings = { ...DEFAULT_COMPANY_SETTINGS, ...JSON.parse(storedSettings) };
    } catch (e) {
      STATE.settings = DEFAULT_COMPANY_SETTINGS;
    }
  }

  const auth = sessionStorage.getItem('sw_admin_auth');
  if (auth === 'true') {
    STATE.isAuthenticated = true;
  }

  // 2. Synchronisation bidirectionnelle intelligente avec le serveur Render (Zéro perte de données)
  try {
    const [resInterns, resSettings] = await Promise.all([
      fetch('/api/interns').then(r => r.ok ? r.json() : null).catch(() => null),
      fetch('/api/settings').then(r => r.ok ? r.json() : null).catch(() => null)
    ]);

    if (resInterns && resInterns.success && Array.isArray(resInterns.data)) {
      if (resInterns.data.length > 0) {
        // Fusion intelligente : combiner les données du serveur et les données locales sans doublons
        const serverCodes = new Set(resInterns.data.map(i => i.code));
        const localOnly = STATE.interns.filter(i => !serverCodes.has(i.code));
        
        if (localOnly.length > 0) {
          // Envoyer les données locales qui manquaient sur le serveur
          importInternsToServer(localOnly);
          STATE.interns = [...localOnly, ...resInterns.data];
        } else {
          STATE.interns = resInterns.data;
        }
      } else if (STATE.interns.length > 0) {
        // Le serveur Render vient de redémarrer et est vide : on lui renvoie automatiquement toutes nos données locales
        importInternsToServer(STATE.interns);
      }

      saveStorageLocal();
      if (STATE.currentView === 'admin') renderAdminDashboard();
      if (STATE.currentView === 'stats') renderStatsView();
    }

    if (resSettings && resSettings.success && resSettings.data) {
      STATE.settings = { ...DEFAULT_COMPANY_SETTINGS, ...resSettings.data };
      saveStorageLocal();
    } else if (STATE.settings) {
      // Envoyer les paramètres au serveur si absent
      fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(STATE.settings)
      }).catch(() => {});
    }
  } catch (err) {
    // Mode hors-ligne ou client autonome
  }
}

function saveStorageLocal() {
  try {
    localStorage.setItem('sw_interns_db', JSON.stringify(STATE.interns));
    localStorage.setItem('sw_company_settings', JSON.stringify(STATE.settings));
  } catch (e) {
    console.warn('Erreur écriture localStorage:', e);
  }
}
  
async function saveStorage() {
  saveStorageLocal();

  // Envoi asynchrone au serveur Render pour persistance permanente
  try {
    fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(STATE.settings)
    }).catch(() => {});
  } catch (e) {}
}

async function syncInternToServer(internData) {
  saveStorageLocal();
  try {
    await fetch('/api/interns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(internData)
    });
  } catch (e) {
    console.log('Synchronisation locale active');
  }
}

async function deleteInternFromServer(id) {
  saveStorageLocal();
  try {
    await fetch(`/api/interns/${id}`, { method: 'DELETE' });
  } catch (e) {}
}

async function importInternsToServer(internsList) {
  saveStorageLocal();
  try {
    await fetch('/api/interns/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ interns: internsList })
    });
  } catch (e) {}
}

// --- MODULE DE SAUVEGARDE & RESTAURATION COMPLÈTE DE LA BASE DE DONNÉES ---
function exportFullDatabaseBackup() {
  const backup = {
    metadata: {
      application: 'Sahel Water Certification Platform',
      version: '5.0',
      exportedAt: new Date().toISOString(),
      totalInterns: STATE.interns.length
    },
    settings: STATE.settings,
    interns: STATE.interns
  };

  const jsonStr = JSON.stringify(backup, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Sauvegarde_SahelWater_${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Fichier de sauvegarde téléchargé avec succès.', 'success');
}

function handleRestoreDatabase(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const backup = JSON.parse(e.target.result);
      if (!backup || !Array.isArray(backup.interns)) {
        showToast('Fichier de sauvegarde invalide ou corrompu.', 'error');
        return;
      }

      STATE.interns = backup.interns;
      if (backup.settings) {
        STATE.settings = { ...DEFAULT_COMPANY_SETTINGS, ...backup.settings };
      }

      saveStorageLocal();
      
      // Envoi au serveur
      fetch('/api/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ backup })
      }).catch(() => {});

      renderAdminDashboard();
      if (STATE.currentView === 'stats') renderStatsView();
      if (STATE.currentView === 'settings') renderSettingsView();

      showToast(`Restauration réussie : ${backup.interns.length} stagiaires restaurés.`, 'success');
    } catch (err) {
      showToast('Erreur lors du décodage du fichier de sauvegarde.', 'error');
    }
  };
  reader.readAsText(file, 'UTF-8');
}

// --- FORMATEURS DE DATE ET TEXTE ---
function formatDateFr(dateStr) {
  if (!dateStr) return '-';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const year = parts[0];
    const month = parts[1];
    const day = parts[2];
    const months = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
    const monthName = months[parseInt(month, 10) - 1] || month;
    return `${parseInt(day, 10) === 1 ? '1er' : parseInt(day, 10)} ${monthName} ${year}`;
  }
  return dateStr;
}

function formatDateShort(dateStr) {
  if (!dateStr) return '-';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
}

function getPeriodFr(dateDebut, dateFin) {
  if (!dateDebut || !dateFin) return 'Période non spécifiée';
  const d1 = new Date(dateDebut);
  const d2 = new Date(dateFin);
  const months = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  
  if (d1.getFullYear() === d2.getFullYear() && d1.getMonth() === d2.getMonth()) {
    const day1 = d1.getDate() === 1 ? '1er' : d1.getDate();
    return `du ${day1} au ${d2.getDate()} ${months[d2.getMonth()]}`;
  } else {
    return `du ${formatDateFr(dateDebut)} au ${formatDateFr(dateFin)}`;
  }
}

function generateCode() {
  const year = new Date().getFullYear();
  const count = STATE.interns.length + 1;
  const num = String(count).padStart(4, '0');
  return `SW-${year}-${num}`;
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  const bgClass = type === 'success' ? 'bg-slate-900 border-l-4 border-emerald-500 text-white' : 
                  type === 'error' ? 'bg-slate-900 border-l-4 border-rose-500 text-white' : 
                  'bg-slate-900 border-l-4 border-blue-500 text-white';

  toast.className = `p-4 rounded shadow-lg transition-all transform translate-y-2 opacity-0 duration-300 pointer-events-auto ${bgClass} z-50 text-xs font-medium`;
  toast.innerHTML = `<div>${message}</div>`;

  container.appendChild(toast);
  setTimeout(() => toast.classList.remove('translate-y-2', 'opacity-0'), 10);
  setTimeout(() => {
    toast.classList.add('opacity-0', 'translate-y-2');
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// --- GESTION DU MENU DÉROULANT LATÉRAL ---
function toggleSidebarMenu() {
  const sidebar = document.getElementById('app-sidebar-menu');
  const overlay = document.getElementById('sidebar-overlay');
  if (!sidebar) return;

  STATE.sidebarOpen = !STATE.sidebarOpen;
  if (STATE.sidebarOpen) {
    sidebar.classList.remove('collapsed');
    overlay?.classList.remove('hidden');
  } else {
    sidebar.classList.add('collapsed');
    overlay?.classList.add('hidden');
  }
}

function closeSidebarMenu() {
  const sidebar = document.getElementById('app-sidebar-menu');
  const overlay = document.getElementById('sidebar-overlay');
  STATE.sidebarOpen = false;
  sidebar?.classList.add('collapsed');
  overlay?.classList.add('hidden');
}

// --- ROUTAGE ET AFFICHAGE DES VUES ---
function navigate(viewName, params = {}) {
  STATE.currentView = viewName;
  window.location.hash = viewName + (params.code ? `?code=${params.code}` : params.id ? `?id=${params.id}` : '');
  
  closeSidebarMenu();
  closeModals();
  stopCamera();
  window.scrollTo({ top: 0, behavior: 'smooth' });

  // Mise à jour de l'état actif dans les menus
  document.querySelectorAll('[data-nav]').forEach(el => {
    if (el.getAttribute('data-nav') === viewName) {
      el.classList.add('active');
    } else {
      el.classList.remove('active');
    }
  });

  // Masquer toutes les sections
  document.querySelectorAll('.app-view').forEach(v => v.classList.add('hidden'));

  // Afficher la vue demandée
  const target = document.getElementById(`view-${viewName}`);
  if (target) target.classList.remove('hidden');

  // Hooks spécifiques
  if (viewName === 'home') {
    renderHomeStats();
  } else if (viewName === 'verify') {
    if (params.code) {
      const input = document.getElementById('verify-input');
      if (input) input.value = params.code;
      performVerification(params.code);
    }
  } else if (viewName === 'sheet') {
    renderVerificationSheet(params.code || params.id || (STATE.activeIntern ? STATE.activeIntern.id : '1'));
  } else if (viewName === 'certificate') {
    renderCertificateView(params.id || (STATE.activeIntern ? STATE.activeIntern.id : '1'));
  } else if (viewName === 'stats') {
    renderStatsView();
  } else if (viewName === 'settings') {
    renderSettingsView();
  } else if (viewName === 'admin') {
    if (!STATE.isAuthenticated) {
      document.getElementById('admin-login-card').classList.remove('hidden');
      document.getElementById('admin-dashboard-card').classList.add('hidden');
    } else {
      document.getElementById('admin-login-card').classList.add('hidden');
      document.getElementById('admin-dashboard-card').classList.remove('hidden');
      renderAdminDashboard();
    }
  }
}

function handleHashChange() {
  const rawHash = window.location.hash.replace('#', '') || 'home';
  const parts = rawHash.split('?');
  const view = parts[0] || 'home';
  const query = {};

  if (parts[1]) {
    const pairs = parts[1].split('&');
    pairs.forEach(p => {
      const [k, v] = p.split('=');
      if (k && v) query[k] = decodeURIComponent(v);
    });
  }

  navigate(view, query);
}

// --- STATISTIQUES ACCUEIL ---
function renderHomeStats() {
  const total = STATE.interns.length;
  const completed = STATE.interns.filter(i => i.statut === 'Terminé').length;
  const active = STATE.interns.filter(i => i.statut === 'En cours').length;

  const countTotalEl = document.getElementById('home-stat-total');
  const countCertEl = document.getElementById('home-stat-cert');
  const countActiveEl = document.getElementById('home-stat-active');

  if (countTotalEl) countTotalEl.innerText = total;
  if (countCertEl) countCertEl.innerText = completed;
  if (countActiveEl) countActiveEl.innerText = active;
}

// --- VÉRIFICATION PUBLIQUE ---
async function performVerification(codeQuery) {
  const input = codeQuery || document.getElementById('verify-input').value.trim();
  const resultContainer = document.getElementById('verify-result');
  const emptyState = document.getElementById('verify-empty');

  if (!input) {
    showToast('Veuillez renseigner un code d\'authentification.', 'error');
    return;
  }

  const normalized = input.toUpperCase().trim();
  let intern = STATE.interns.find(i => 
    i.code.toUpperCase() === normalized || 
    (i.nom + ' ' + i.prenoms).toUpperCase().includes(normalized) ||
    i.id === normalized
  );

  // Si le stagiaire n'est pas trouvé dans la mémoire locale, chercher sur le serveur/cloud
  if (!intern) {
    try {
      const res = await fetch('/api/interns').then(r => r.ok ? r.json() : null).catch(() => null);
      if (res && res.success && Array.isArray(res.data)) {
        STATE.interns = res.data;
        saveStorageLocal();
        intern = STATE.interns.find(i => 
          i.code.toUpperCase() === normalized || 
          (i.nom + ' ' + i.prenoms).toUpperCase().includes(normalized) ||
          i.id === normalized
        );
      }
    } catch (e) {}
  }

  if (intern) {
    STATE.activeIntern = intern;
    if (emptyState) emptyState.classList.add('hidden');
    if (resultContainer) {
      resultContainer.classList.remove('hidden');
      resultContainer.innerHTML = `
        <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden transition-all">
          <div class="bg-slate-900 px-6 py-4 text-white flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 class="text-base font-bold tracking-wide">Attestation Authentique & Enregistrée</h3>
              <p class="text-xs text-slate-300">Document certifié par la société Sahel Water Sanitation and Environment</p>
            </div>
            <div class="bg-slate-800 px-3 py-1.5 rounded font-mono text-xs font-bold text-cyan-400 border border-slate-700">
              CODE : ${intern.code}
            </div>
          </div>

          <div class="p-6">
            <div class="flex flex-col md:flex-row gap-6 items-start">
              <div class="w-36 h-44 rounded border border-slate-300 overflow-hidden bg-slate-100 flex-shrink-0">
                <img src="${intern.photo || 'assets/logo.png'}" alt="${intern.nom}" class="w-full h-full object-cover" onerror="this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(intern.nom + '+' + intern.prenoms)}&background=0055b8&color=fff&size=200'">
              </div>

              <div class="flex-1 space-y-3">
                <div>
                  <span class="text-xs text-slate-500 uppercase font-semibold">Identité du stagiaire</span>
                  <h2 class="text-xl font-bold text-slate-900">${intern.nom} ${intern.prenoms}</h2>
                  <p class="text-xs text-slate-600">${intern.filiere} • ${intern.niveauEtude}</p>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs border-y border-slate-100 py-3">
                  <div>
                    <span class="text-slate-400 block uppercase font-medium">Établissement</span>
                    <span class="font-semibold text-slate-800">${intern.universite}</span>
                  </div>
                  <div>
                    <span class="text-slate-400 block uppercase font-medium">Période du stage</span>
                    <span class="font-semibold text-slate-800">${getPeriodFr(intern.dateDebut, intern.dateFin)}</span>
                  </div>
                  <div>
                    <span class="text-slate-400 block uppercase font-medium">Date et lieu de naissance</span>
                    <span class="text-slate-700">${formatDateShort(intern.dateNaissance)} à ${intern.lieuNaissance}</span>
                  </div>
                  <div>
                    <span class="text-slate-400 block uppercase font-medium">Statut du dossier</span>
                    <span class="font-semibold ${intern.statut === 'Terminé' ? 'text-emerald-700' : 'text-amber-700'}">${intern.statut}</span>
                  </div>
                </div>

                <div>
                  <span class="text-slate-400 text-xs block uppercase font-medium">Thème du stage</span>
                  <div class="text-xs text-slate-800 bg-slate-50 p-3 rounded border border-slate-200 mt-1">
                    « ${intern.theme || 'Non spécifié'} »
                  </div>
                </div>

                <div class="pt-3 flex flex-wrap gap-3">
                  <button onclick="navigate('sheet', { id: '${intern.id}' })" class="px-4 py-2 bg-slate-900 hover:bg-black text-white rounded text-xs font-semibold transition">
                    Fiche Officielle A4
                  </button>
                  <button onclick="navigate('certificate', { id: '${intern.id}' })" class="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded text-xs font-semibold transition">
                    Attestation de Fin de Stage
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
    }
  } else {
    if (emptyState) emptyState.classList.add('hidden');
    if (resultContainer) {
      resultContainer.classList.remove('hidden');
      resultContainer.innerHTML = `
        <div class="bg-white rounded-xl border border-rose-300 p-8 text-center shadow-sm">
          <h3 class="text-lg font-bold text-slate-900 mb-2">Code Introuvable</h3>
          <p class="text-xs text-slate-600 max-w-md mx-auto mb-4">
            Aucun enregistrement ne correspond au code <strong class="text-rose-600 font-mono">"${input}"</strong> dans le registre de Sahel Water.
          </p>
          <button onclick="openQrScannerModal()" class="px-4 py-2 bg-slate-900 text-white rounded text-xs font-semibold">
            Scanner le QR code
          </button>
        </div>
      `;
    }
  }
}

// --- SCANNER QR CODE PAR CAMERA ---
function openQrScannerModal() {
  const modal = document.getElementById('qr-scanner-modal');
  if (!modal) return;
  modal.classList.remove('hidden');
  startCamera();
}

function closeQrScannerModal() {
  const modal = document.getElementById('qr-scanner-modal');
  if (modal) modal.classList.add('hidden');
  stopCamera();
}

function startCamera() {
  if (typeof Html5Qrcode === 'undefined') {
    showToast('Module caméra en cours de chargement...', 'info');
    return;
  }

  const qrReaderDiv = document.getElementById('qr-reader');
  if (!qrReaderDiv) return;

  STATE.html5QrCode = new Html5Qrcode('qr-reader');
  const config = { fps: 10, qrbox: { width: 220, height: 220 } };

  STATE.html5QrCode.start(
    { facingMode: 'environment' },
    config,
    (decodedText) => {
      stopCamera();
      closeQrScannerModal();
      showToast('QR Code scanné avec succès.', 'success');

      let code = decodedText;
      if (decodedText.includes('code=')) {
        code = decodedText.split('code=')[1].split('&')[0];
      } else if (decodedText.includes('#verify')) {
        const parts = decodedText.split('code=');
        if (parts[1]) code = parts[1];
      }

      navigate('verify', { code: code.trim() });
    },
    () => {}
  ).catch(() => {
    document.getElementById('scanner-fallback-msg')?.classList.remove('hidden');
  });
}

function stopCamera() {
  if (STATE.html5QrCode) {
    STATE.html5QrCode.stop().then(() => {
      STATE.html5QrCode.clear();
      STATE.html5QrCode = null;
    }).catch(() => {
      STATE.html5QrCode = null;
    });
  }
}

// --- FICHE OFFICIELLE DE VÉRIFICATION A4 (ENRICHIE & CONFORME) ---
async function renderVerificationSheet(internIdOrCode) {
  let intern = STATE.interns.find(i => i.id === internIdOrCode || i.code === internIdOrCode);

  if (!intern && internIdOrCode) {
    try {
      const res = await fetch('/api/interns').then(r => r.ok ? r.json() : null).catch(() => null);
      if (res && res.success && Array.isArray(res.data)) {
        STATE.interns = res.data;
        saveStorageLocal();
        intern = STATE.interns.find(i => i.id === internIdOrCode || i.code === internIdOrCode);
      }
    } catch (e) {}
  }

  if (!intern) {
    intern = STATE.interns[0];
  }
  if (!intern) return;

  STATE.activeIntern = intern;
  const container = document.getElementById('sheet-render-container');
  if (!container) return;

  const currentVerificationUrl = window.location.origin + window.location.pathname + '#sheet?code=' + encodeURIComponent(intern.code);
  const dateDoc = intern.dateEmission || intern.dateFin || new Date().toISOString().split('T')[0];

  container.innerHTML = `
    <div class="a4-verification-sheet bg-white" id="official-a4-sheet">
      
      <!-- En-tête : Logo officiel + Coordonnées de l'entreprise -->
      <div class="a4-header">
        <img src="assets/logo.png" alt="Logo Sahel Water" class="a4-header-logo">
        <div class="a4-header-title">SAHEL WATER SANITATION AND ENVIRONMENT</div>
        <div class="a4-header-sub">
          Eau Potable • Assainissement • Environnement • Bâtiment et Travaux Publics<br>
          Siège Social : Maroua, Région de l'Extrême-Nord, Cameroun • Email : ${STATE.settings.email} • Téléphone : ${STATE.settings.telephone}
        </div>
      </div>

      <!-- Titre du document -->
      <div class="text-center mb-6">
        <h2 class="text-base font-bold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-2 inline-block">
          FICHE OFFICIELLE DE VÉRIFICATION D'AUTHENTICITÉ DE STAGE
        </h2>
        <div class="text-[11px] text-slate-500 font-mono mt-1">RÉFÉRENCE D'ENREGISTREMENT OFFICIELLE : ${intern.code}</div>
      </div>

      <!-- Profil & Informations Détaillées (Données complètes à gauche, Photo à droite) -->
      <div class="a4-grid-profile">
        <!-- Tableau des informations détaillées du stagiaire (À gauche) -->
        <div>
          <!-- SECTION : IDENTIFICATION DU STAGIAIRE -->
          <div class="a4-section-badge">1. Identification &amp; État Civil</div>
          <div class="a4-info-row">
            <span class="a4-info-label">NOM DE FAMILLE :</span>
            <span class="a4-info-value">${intern.nom}</span>
          </div>
          <div class="a4-info-row">
            <span class="a4-info-label">PRÉNOMS :</span>
            <span class="a4-info-value">${intern.prenoms}</span>
          </div>
          <div class="a4-info-row">
            <span class="a4-info-label">GENRE / SEXE :</span>
            <span class="a4-info-value">${intern.sexe === 'F' ? 'Féminin' : 'Masculin'}</span>
          </div>
          <div class="a4-info-row">
            <span class="a4-info-label">DATE DE NAISSANCE :</span>
            <span class="a4-info-value">${formatDateShort(intern.dateNaissance)}</span>
          </div>
          <div class="a4-info-row">
            <span class="a4-info-label">LIEU DE NAISSANCE :</span>
            <span class="a4-info-value">${intern.lieuNaissance || 'Non spécifié'}</span>
          </div>
          <div class="a4-info-row">
            <span class="a4-info-label">NATIONALITÉ :</span>
            <span class="a4-info-value">${intern.nationalite || 'Camerounaise'}</span>
          </div>
          <div class="a4-info-row">
            <span class="a4-info-label">NUMÉRO DE TÉLÉPHONE :</span>
            <span class="a4-info-value">${intern.telephone || 'Non renseigné'}</span>
          </div>

          <!-- SECTION : FORMATION ACADÉMIQUE -->
          <div class="a4-section-badge">2. Cursus &amp; Formation Académique</div>
          <div class="a4-info-row">
            <span class="a4-info-label">UNIVERSITÉ / ÉTABLISSEMENT :</span>
            <span class="a4-info-value">${intern.universite}</span>
          </div>
          <div class="a4-info-row">
            <span class="a4-info-label">FILIÈRE DE SPÉCIALISATION :</span>
            <span class="a4-info-value">${intern.filiere}</span>
          </div>
          <div class="a4-info-row">
            <span class="a4-info-label">NIVEAU D'ÉTUDE :</span>
            <span class="a4-info-value">${intern.niveauEtude}</span>
          </div>

          <!-- SECTION : CARACTÉRISTIQUES DU STAGE -->
          <div class="a4-section-badge">3. Modalités &amp; Déroulement du Stage</div>
          <div class="a4-info-row">
            <span class="a4-info-label">PÉRIODE OFFICIELLE :</span>
            <span class="a4-info-value">${getPeriodFr(intern.dateDebut, intern.dateFin)}</span>
          </div>
          <div class="a4-info-row">
            <span class="a4-info-label">DÉPARTEMENT D'ACCUEIL :</span>
            <span class="a4-info-value">${intern.departement || 'Direction Technique & Projets Hydrauliques'}</span>
          </div>
          <div class="a4-info-row">
            <span class="a4-info-label">STATUT DU DOSSIER :</span>
            <span class="a4-info-value font-bold ${intern.statut === 'Terminé' ? 'text-emerald-700' : 'text-amber-700'}">${intern.statut}</span>
          </div>
          <div class="a4-info-row">
            <span class="a4-info-label">APPRÉCIATION GLOBALE :</span>
            <span class="a4-info-value font-semibold">${intern.mention || 'Très Favorable (Stage validé avec succès)'}</span>
          </div>
        </div>

        <!-- Photo d'identité certifiée (À droite) -->
        <div class="flex flex-col items-center justify-start">
          <div class="a4-photo-box">
            <img src="${intern.photo || 'assets/logo.png'}" class="w-full h-full object-cover" onerror="this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(intern.nom + '+' + intern.prenoms)}&background=0055b8&color=fff&size=200'">
          </div>
          <span class="text-[11px] font-mono font-bold text-slate-700 mt-2.5 text-center leading-tight">
            CODE D'ENREGISTREMENT :<br>
            <span class="text-[#0055b8] text-xs">${intern.code}</span>
          </span>
        </div>
      </div>

      <!-- Thème ou Sujet des travaux -->
      <div class="a4-theme-box mt-3">
        <div class="a4-theme-label">THÈME OU SUJET DES TRAVAUX DE STAGE :</div>
        <div class="a4-theme-text">${intern.theme || 'Travaux pratiques d\'ingénierie et d\'assainissement au sein des services opérationnels de Sahel Water.'}</div>
      </div>

      <!-- Bas de page : Code Numérique à gauche | Date et espace de signature libre sans encadrement à droite -->
      <div class="a4-footer">
        <!-- Code Numérique scannable à gauche -->
        <div class="a4-qr-container">
          <div id="sheet-qrcode-box" class="a4-qr-box"></div>
          <p class="text-[10px] text-slate-500 font-mono mt-1.5">Code de Vérification Numérique</p>
        </div>

        <!-- Zone épurée : Date officielle et espace complètement vide sans délimitation -->
        <div class="a4-signature-plain-container">
          <div class="a4-signature-place-date">Fait à Maroua, le ${formatDateFr(dateDoc)}</div>
          <!-- Espace complètement vide sans aucune bordure, ligne ou délimitation -->
          <div class="a4-signature-open-space"></div>
        </div>
      </div>

      <!-- Mentions légales de bas de page -->
      <div class="text-center text-[10px] text-slate-400 mt-6 pt-3 border-t border-slate-100">
        Sahel Water Sanitation and Environment • Maroua, Région de l'Extrême-Nord, Cameroun • Vérification en ligne certifiée
      </div>
    </div>
  `;

  setTimeout(() => {
    const qrBox = document.getElementById('sheet-qrcode-box');
    if (qrBox && window.QRCode) {
      qrBox.innerHTML = '';
      new QRCode(qrBox, {
        text: currentVerificationUrl,
        width: 110,
        height: 110,
        colorDark: '#003380',
        colorLight: '#ffffff',
        correctLevel: QRCode.CorrectLevel.H
      });
    }
  }, 50);
}

// --- ATTESTATION DE FIN DE STAGE (MODÈLE WORD PROFESSIONNEL AVEC ÉDITION ET DÉPLACEMENT) ---
let STATE_CERT_FORMATTING = {
  isEditing: true, // Mode édition actif par défaut pour permettre les ajustements Word immédiats
  bodyFontSize: '14.5px',
  nameFontSize: '50px',
  sealSize: '120px',
  lineHeight: '1.65',
  textAlign: 'justify',
  nameFontFamily: "'Alex Brush', cursive",
  selectedBlockId: null
};

// Fonction de formatage spécifique pour la police Alex Brush : NOM suivi du prénom, première lettre en majuscule et reste en minuscule
function formatAlexBrushName(nom, prenoms) {
  const cleanNom = (nom || '').trim();
  const cleanPrenoms = (prenoms || '').trim();
  const fullName = `${cleanNom} ${cleanPrenoms}`.trim();
  
  return fullName
    .toLowerCase()
    .split(' ')
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function renderCertificateView(internId) {
  const intern = STATE.interns.find(i => i.id === internId) || STATE.interns[0];
  if (!intern) return;

  STATE.activeIntern = intern;
  const container = document.getElementById('certificate-render-container');
  if (!container) return;

  const currentVerificationUrl = window.location.origin + window.location.pathname + '#sheet?code=' + encodeURIComponent(intern.code);
  const isFemale = intern.sexe === 'F';
  const prefixTitle = isFemale ? 'Madame' : 'Monsieur';
  const prefixInitial = isFemale ? 'Mme' : 'M.';
  const accordInteresse = isFemale ? 'l\'intéressée' : 'l\'intéressé';
  const periodText = getPeriodFr(intern.dateDebut, intern.dateFin);

  container.innerHTML = `
    <div class="certificate-container cert-editable-active" id="printable-certificate" onclick="handleCertContainerClick(event)">
      <!-- 4 Coins géométriques fidèles au modèle PDF -->
      <img src="assets/cert-corner.svg" class="cert-corner cert-corner-tl" alt="Coin">
      <img src="assets/cert-corner.svg" class="cert-corner cert-corner-tr" alt="Coin">
      <img src="assets/cert-corner.svg" class="cert-corner cert-corner-bl" alt="Coin">
      <img src="assets/cert-corner.svg" class="cert-corner cert-corner-br" alt="Coin">

      <!-- Bordure en pointillés intérieure -->
      <div class="cert-border-outer"></div>

      <!-- Corps du certificat avec blocs Word réorganisables -->
      <div class="cert-content" id="cert-content-blocks">
        
        <!-- Bloc 1 : En-tête Officiel Institutionnel Conforme à l'Image -->
        <div class="cert-block-item cert-official-header" id="block-cert-header" onclick="selectCertBlock(event, 'block-cert-header')">
          <div class="cert-block-controls no-print">
            <span class="cert-ctrl-btn" onclick="moveBlockUp('block-cert-header')" title="Monter"><i class="fas fa-arrow-up"></i></span>
            <span class="cert-ctrl-btn" onclick="moveBlockDown('block-cert-header')" title="Descendre"><i class="fas fa-arrow-down"></i></span>
            <span class="cert-ctrl-btn btn-delete" onclick="removeBlock('block-cert-header')" title="Supprimer cet en-tête"><i class="fas fa-trash"></i></span>
          </div>
          
          <img src="assets/logo.png" alt="Logo Sahel Water" class="cert-official-logo">
          <h2 class="cert-official-company" contenteditable="true">Sahel Water Sanitation and Environment</h2>
          <div class="cert-official-niu" contenteditable="true">NIU M041200043479F CNPS Nº 340-0111427-000-Q</div>
          
          <!-- Coordonnées en gris au-dessus de la ligne bleue -->
          <div class="cert-official-coords">
            <span contenteditable="true">BP: 253 Maroua</span>
            <span contenteditable="true">RC/MVR/23/M/404</span>
            <span><a href="mailto:hassanapatrice@yahoo.fr" id="cert-header-email" contenteditable="true">hassanapatrice@yahoo.fr</a></span>
            <span>Tel: <a href="tel:690034081" id="cert-header-tel" contenteditable="true">690034081</a></span>
          </div>

          <!-- Ligne de séparation officielle en couleur BLEUE -->
          <div class="cert-official-double-bar"></div>
        </div>

        <!-- Bloc 2 : Titre de l'Attestation -->
        <div class="cert-block-item w-full" id="block-cert-title" onclick="selectCertBlock(event, 'block-cert-title')">
          <div class="cert-block-controls no-print">
            <span class="cert-ctrl-btn" onclick="moveBlockUp('block-cert-title')" title="Monter"><i class="fas fa-arrow-up"></i></span>
            <span class="cert-ctrl-btn" onclick="moveBlockDown('block-cert-title')" title="Descendre"><i class="fas fa-arrow-down"></i></span>
            <span class="cert-ctrl-btn btn-delete" onclick="removeBlock('block-cert-title')" title="Supprimer ce titre"><i class="fas fa-trash"></i></span>
          </div>
          <h1 class="cert-title" id="cert-title-editable" contenteditable="true">
            ATTESTATION DE FIN DE STAGE
          </h1>
        </div>

        <!-- Bloc 3 : Introduction -->
        <div class="cert-block-item w-full" id="block-cert-intro" onclick="selectCertBlock(event, 'block-cert-intro')">
          <div class="cert-block-controls no-print">
            <span class="cert-ctrl-btn" onclick="moveBlockUp('block-cert-intro')" title="Monter"><i class="fas fa-arrow-up"></i></span>
            <span class="cert-ctrl-btn" onclick="moveBlockDown('block-cert-intro')" title="Descendre"><i class="fas fa-arrow-down"></i></span>
            <span class="cert-ctrl-btn btn-delete" onclick="removeBlock('block-cert-intro')" title="Supprimer"><i class="fas fa-trash"></i></span>
          </div>
          <p class="cert-body-text" id="cert-intro-text" style="font-size: ${STATE_CERT_FORMATTING.bodyFontSize}; line-height: ${STATE_CERT_FORMATTING.lineHeight}; text-align: ${STATE_CERT_FORMATTING.textAlign};" contenteditable="true">
            Je soussigné(e), Patrice HASSANA, agissant en qualité de Directeur Général au sein de la société <strong>SAHEL WATER SANITATION AND ENVIRONMENT</strong>, certifie par la présente que ${prefixTitle}
          </p>
        </div>

        <!-- Bloc 4 : Nom Calligraphique du Stagiaire -->
        <div class="cert-block-item w-full" id="block-cert-student" onclick="selectCertBlock(event, 'block-cert-student')">
          <div class="cert-block-controls no-print">
            <span class="cert-ctrl-btn" onclick="moveBlockUp('block-cert-student')" title="Monter"><i class="fas fa-arrow-up"></i></span>
            <span class="cert-ctrl-btn" onclick="moveBlockDown('block-cert-student')" title="Descendre"><i class="fas fa-arrow-down"></i></span>
            <span class="cert-ctrl-btn btn-delete" onclick="removeBlock('block-cert-student')" title="Supprimer"><i class="fas fa-trash"></i></span>
          </div>
          <div class="cert-student-name" id="cert-student-name-editable" style="font-size: ${STATE_CERT_FORMATTING.nameFontSize}; font-family: ${STATE_CERT_FORMATTING.nameFontFamily};" contenteditable="true">
            ${formatAlexBrushName(intern.nom, intern.prenoms)}
          </div>
        </div>

        <!-- Bloc 5 : Corps principal -->
        <div class="cert-block-item w-full" id="block-cert-main" onclick="selectCertBlock(event, 'block-cert-main')">
          <div class="cert-block-controls no-print">
            <span class="cert-ctrl-btn" onclick="moveBlockUp('block-cert-main')" title="Monter"><i class="fas fa-arrow-up"></i></span>
            <span class="cert-ctrl-btn" onclick="moveBlockDown('block-cert-main')" title="Descendre"><i class="fas fa-arrow-down"></i></span>
            <span class="cert-ctrl-btn btn-delete" onclick="removeBlock('block-cert-main')" title="Supprimer"><i class="fas fa-trash"></i></span>
          </div>
          <p class="cert-body-text" id="cert-main-text" style="font-size: ${STATE_CERT_FORMATTING.bodyFontSize}; line-height: ${STATE_CERT_FORMATTING.lineHeight}; text-align: ${STATE_CERT_FORMATTING.textAlign};" contenteditable="true">
            a effectué avec succès un stage académique au sein de notre établissement durant la période ${periodText}. Au cours de ce stage, ${prefixInitial} <strong>${intern.nom.toUpperCase()} ${intern.prenoms.toUpperCase()}</strong> a fait preuve de sérieux, de rigueur et d'un comportement exemplaire dans l'exécution des tâches qui lui ont été confiées.
          </p>
        </div>

        <!-- Bloc 6 : Formule de conclusion -->
        <div class="cert-block-item w-full" id="block-cert-conclusion" onclick="selectCertBlock(event, 'block-cert-conclusion')">
          <div class="cert-block-controls no-print">
            <span class="cert-ctrl-btn" onclick="moveBlockUp('block-cert-conclusion')" title="Monter"><i class="fas fa-arrow-up"></i></span>
            <span class="cert-ctrl-btn" onclick="moveBlockDown('block-cert-conclusion')" title="Descendre"><i class="fas fa-arrow-down"></i></span>
            <span class="cert-ctrl-btn btn-delete" onclick="removeBlock('block-cert-conclusion')" title="Supprimer"><i class="fas fa-trash"></i></span>
          </div>
          <p class="cert-body-text" id="cert-conclusion-text" style="margin-top: 4px; font-size: ${STATE_CERT_FORMATTING.bodyFontSize}; line-height: ${STATE_CERT_FORMATTING.lineHeight}; text-align: ${STATE_CERT_FORMATTING.textAlign};" contenteditable="true">
            Cette attestation est délivrée à ${accordInteresse} pour servir et valoir ce que de droit.
          </p>
        </div>

        <!-- Bloc 7 : Pied de page (QR Code à gauche, Médaille dorée au centre, Directeur à droite) -->
        <div class="cert-block-item cert-footer" id="block-cert-footer" onclick="selectCertBlock(event, 'block-cert-footer')">
          <!-- 1. QR Code à gauche -->
          <div class="cert-qr-wrap">
            <div id="cert-qrcode-box" class="cert-qr-box"></div>
          </div>

          <!-- 2. Médaille dorée exacte avec fusion parfaite et taille agrandie -->
          <div class="cert-center-seal">
            <img src="assets/gold-seal.png" id="cert-gold-seal-img" alt="Médaille dorée officielle" style="width: ${STATE_CERT_FORMATTING.sealSize}; height: ${STATE_CERT_FORMATTING.sealSize};">
          </div>

          <!-- 3. Bloc signature à droite -->
          <div class="cert-signature-box">
            <div class="cert-signature-inner">
              <div class="cert-signature-title" id="cert-signatory-title" contenteditable="true">
                Directeur Général
              </div>
              <div class="cert-signature-space"></div>
            </div>
          </div>
        </div>

      </div>
    </div>
  `;

  setTimeout(() => {
    const qrBox = document.getElementById('cert-qrcode-box');
    if (qrBox && window.QRCode) {
      qrBox.innerHTML = '';
      new QRCode(qrBox, {
        text: currentVerificationUrl,
        width: 95,
        height: 95,
        colorDark: '#002663',
        colorLight: '#ffffff',
        correctLevel: QRCode.CorrectLevel.H
      });
    }
  }, 50);
}

// --- FONCTIONS DU RUBAN WORD ---
function executeWordFormat(cmd, val = null) {
  document.execCommand(cmd, false, val);
}

function applyWordFontFamily(fontFamily) {
  STATE_CERT_FORMATTING.nameFontFamily = fontFamily;
  
  // Si une sélection existe, on l'applique au texte sélectionné
  const selection = window.getSelection();
  if (selection && selection.toString().length > 0) {
    document.execCommand('fontName', false, fontFamily);
  } else if (STATE_CERT_FORMATTING.selectedBlockId) {
    const block = document.getElementById(STATE_CERT_FORMATTING.selectedBlockId);
    if (block) block.style.fontFamily = fontFamily;
  } else {
    // Par défaut, applique au nom du stagiaire
    const studentName = document.getElementById('cert-student-name-editable');
    if (studentName) studentName.style.fontFamily = fontFamily;
  }
}

function applyWordFontSize(size) {
  STATE_CERT_FORMATTING.bodyFontSize = size;
  if (STATE_CERT_FORMATTING.selectedBlockId) {
    const block = document.getElementById(STATE_CERT_FORMATTING.selectedBlockId);
    if (block) block.style.fontSize = size;
  } else {
    document.querySelectorAll('#cert-intro-text, #cert-main-text, #cert-conclusion-text').forEach(el => {
      el.style.fontSize = size;
    });
  }
}

function stepWordFontSize(delta) {
  const currentBlock = STATE_CERT_FORMATTING.selectedBlockId ? document.getElementById(STATE_CERT_FORMATTING.selectedBlockId) : document.getElementById('cert-main-text');
  if (!currentBlock) return;
  const currentSize = parseFloat(window.getComputedStyle(currentBlock).fontSize) || 14;
  const newSize = Math.max(8, Math.min(72, currentSize + delta)) + 'px';
  currentBlock.style.fontSize = newSize;
  const select = document.getElementById('word-font-size');
  if (select) select.value = newSize;
}

function applyWordLineHeight(val) {
  STATE_CERT_FORMATTING.lineHeight = val;
  if (STATE_CERT_FORMATTING.selectedBlockId) {
    const block = document.getElementById(STATE_CERT_FORMATTING.selectedBlockId);
    if (block) block.style.lineHeight = val;
  } else {
    document.querySelectorAll('#cert-intro-text, #cert-main-text, #cert-conclusion-text').forEach(el => {
      el.style.lineHeight = val;
    });
  }
}

function applyMedalSize(sizePx) {
  STATE_CERT_FORMATTING.sealSize = sizePx + 'px';
  const img = document.getElementById('cert-gold-seal-img');
  if (img) {
    img.style.width = sizePx + 'px';
    img.style.height = sizePx + 'px';
  }
  const label = document.getElementById('label-medal-size');
  if (label) label.innerText = sizePx + 'px';
}

// --- GESTION DES BLOCS ET ZONES DE TEXTE (STYLE WORD) ---
function selectCertBlock(event, blockId) {
  event.stopPropagation();
  STATE_CERT_FORMATTING.selectedBlockId = blockId;
  document.querySelectorAll('.cert-block-item').forEach(b => b.classList.remove('is-selected'));
  const target = document.getElementById(blockId);
  if (target) target.classList.add('is-selected');
}

function handleCertContainerClick(event) {
  if (event.target.id === 'printable-certificate' || event.target.id === 'cert-content-blocks') {
    STATE_CERT_FORMATTING.selectedBlockId = null;
    document.querySelectorAll('.cert-block-item').forEach(b => b.classList.remove('is-selected'));
  }
}

function moveBlockUp(blockId) {
  const block = document.getElementById(blockId);
  if (!block || !block.previousElementSibling) return;
  block.parentNode.insertBefore(block, block.previousElementSibling);
  showToast('Zone déplacée vers le haut.', 'info');
}

function moveBlockDown(blockId) {
  const block = document.getElementById(blockId);
  if (!block || !block.nextElementSibling) return;
  block.parentNode.insertBefore(block.nextElementSibling, block);
  showToast('Zone déplacée vers le bas.', 'info');
}

function moveSelectedBlockUp() {
  if (STATE_CERT_FORMATTING.selectedBlockId) {
    moveBlockUp(STATE_CERT_FORMATTING.selectedBlockId);
  } else {
    showToast('Veuillez cliquer sur une zone de texte pour la sélectionner et la monter.', 'info');
  }
}

function moveSelectedBlockDown() {
  if (STATE_CERT_FORMATTING.selectedBlockId) {
    moveBlockDown(STATE_CERT_FORMATTING.selectedBlockId);
  } else {
    showToast('Veuillez cliquer sur une zone de texte pour la sélectionner et la descendre.', 'info');
  }
}

function adjustBlockWidth(deltaPercent) {
  const blockId = STATE_CERT_FORMATTING.selectedBlockId;
  const block = blockId ? document.getElementById(blockId) : document.getElementById('cert-main-text')?.parentElement;
  if (!block) {
    showToast('Cliquez sur une zone de texte pour l\'agrandir ou la réduire.', 'info');
    return;
  }

  const currentWidth = parseFloat(block.style.maxWidth) || 100;
  const newWidth = Math.max(40, Math.min(100, currentWidth + deltaPercent));
  block.style.maxWidth = newWidth + '%';
  block.style.width = newWidth + '%';
  showToast(`Largeur de la zone ajustée à ${newWidth}%.`, 'info');
}

function removeBlock(blockId) {
  const block = document.getElementById(blockId);
  if (!block) return;
  block.remove();
  showToast('Zone supprimée de l\'attestation.', 'info');
}

function deleteSelectedBlock() {
  if (STATE_CERT_FORMATTING.selectedBlockId) {
    removeBlock(STATE_CERT_FORMATTING.selectedBlockId);
    STATE_CERT_FORMATTING.selectedBlockId = null;
  } else {
    showToast('Veuillez d\'abord cliquer sur une zone de texte pour la sélectionner et la supprimer.', 'info');
  }
}

function addFloatingTextBox() {
  const content = document.getElementById('cert-content-blocks');
  if (!content) return;

  const id = 'custom-box-' + Date.now();
  const newBlock = document.createElement('div');
  newBlock.className = 'cert-block-item w-full my-2 animate-fade-in';
  newBlock.id = id;
  newBlock.style.maxWidth = '100%';
  newBlock.onclick = (e) => selectCertBlock(e, id);
  newBlock.innerHTML = `
    <div class="cert-block-controls no-print">
      <span class="cert-ctrl-btn" onclick="moveBlockUp('${id}')" title="Monter"><i class="fas fa-arrow-up"></i></span>
      <span class="cert-ctrl-btn" onclick="moveBlockDown('${id}')" title="Descendre"><i class="fas fa-arrow-down"></i></span>
      <span class="cert-ctrl-btn btn-delete" onclick="removeBlock('${id}')" title="Supprimer"><i class="fas fa-trash"></i></span>
    </div>
    <div class="cert-body-text" style="font-size: 14px; color: #1e293b; text-align: center;" contenteditable="true">
      [Nouvelle zone de texte : cliquez ici pour écrire...]
    </div>
  `;

  // Insérer juste avant le footer
  const footer = document.getElementById('block-cert-footer');
  if (footer) {
    content.insertBefore(newBlock, footer);
  } else {
    content.appendChild(newBlock);
  }
  
  selectCertBlock(new Event('click'), id);
  showToast('Nouvelle zone de texte insérée.', 'success');
}

function addDecorativeLine() {
  const content = document.getElementById('cert-content-blocks');
  if (!content) return;

  const id = 'custom-line-' + Date.now();
  const newBlock = document.createElement('div');
  newBlock.className = 'cert-block-item w-full my-3';
  newBlock.id = id;
  newBlock.onclick = (e) => selectCertBlock(e, id);
  newBlock.innerHTML = `
    <div class="cert-block-controls no-print">
      <span class="cert-ctrl-btn" onclick="moveBlockUp('${id}')" title="Monter"><i class="fas fa-arrow-up"></i></span>
      <span class="cert-ctrl-btn" onclick="moveBlockDown('${id}')" title="Descendre"><i class="fas fa-arrow-down"></i></span>
      <span class="cert-ctrl-btn btn-delete" onclick="removeBlock('${id}')" title="Supprimer"><i class="fas fa-trash"></i></span>
    </div>
    <hr style="border: 0; height: 1.5px; background: linear-gradient(90deg, transparent, #0055b8, transparent); margin: 0 auto; width: 80%;">
  `;

  const footer = document.getElementById('block-cert-footer');
  if (footer) {
    content.insertBefore(newBlock, footer);
  } else {
    content.appendChild(newBlock);
  }
  showToast('Ligne décorative insérée.', 'success');
}

function toggleCertificateEditMode() {
  STATE_CERT_FORMATTING.isEditing = !STATE_CERT_FORMATTING.isEditing;
  const certContainer = document.getElementById('printable-certificate');
  const btn = document.getElementById('btn-toggle-edit-cert');
  const btnText = document.getElementById('btn-edit-cert-text');
  const ribbon = document.getElementById('word-ribbon-container');

  if (certContainer) {
    if (STATE_CERT_FORMATTING.isEditing) {
      certContainer.classList.add('cert-editable-active');
      certContainer.querySelectorAll('[contenteditable]').forEach(el => el.setAttribute('contenteditable', 'true'));
      if (btn) {
        btn.classList.remove('bg-amber-50', 'text-amber-900', 'border-amber-300');
        btn.classList.add('bg-emerald-600', 'text-white', 'border-emerald-700');
      }
      if (btnText) btnText.innerText = 'Verrouiller / Terminer l\'Édition';
      if (ribbon) ribbon.classList.remove('hidden');
      showToast('Mode Word activé : mise en page et textes modifiables en direct.', 'info');
    } else {
      certContainer.classList.remove('cert-editable-active');
      document.querySelectorAll('.cert-block-item').forEach(b => b.classList.remove('is-selected'));
      certContainer.querySelectorAll('[contenteditable]').forEach(el => el.setAttribute('contenteditable', 'false'));
      if (btn) {
        btn.classList.remove('bg-emerald-600', 'text-white', 'border-emerald-700');
        btn.classList.add('bg-amber-50', 'text-amber-900', 'border-amber-300');
      }
      if (btnText) btnText.innerText = 'Activer l\'Édition (Style Word)';
      if (ribbon) ribbon.classList.add('hidden');
      showToast('Mise en page verrouillée pour l\'impression et le PDF.', 'success');
    }
  }
}

function toggleLayoutToolbar() {
  const ribbon = document.getElementById('word-ribbon-container');
  if (ribbon) {
    ribbon.classList.toggle('hidden');
  }
}

function resetCertificateFormatting() {
  STATE_CERT_FORMATTING = {
    isEditing: true,
    bodyFontSize: '14.5px',
    nameFontSize: '50px',
    sealSize: '115px',
    lineHeight: '1.65',
    textAlign: 'justify',
    nameFontFamily: "'Alex Brush', cursive",
    selectedBlockId: null
  };

  const sliderMedal = document.getElementById('slider-medal-size');
  if (sliderMedal) sliderMedal.value = 115;
  const labelMedal = document.getElementById('label-medal-size');
  if (labelMedal) labelMedal.innerText = '115px';

  renderCertificateView(STATE.activeIntern?.id);
  showToast('Attestation réinitialisée avec les textes et la mise en page d\'origine.', 'info');
}

// --- EXPORTS PDF & WORD ---
async function downloadCertificatePDF(internId) {
  const intern = STATE.interns.find(i => i.id === internId) || STATE.activeIntern;
  if (!intern) return;

  showToast('Génération du fichier PDF en cours...', 'info');

  const element = document.getElementById('printable-certificate');
  if (!element || typeof html2canvas === 'undefined' || typeof jspdf === 'undefined') {
    window.print();
    return;
  }

  try {
    const wasEditing = element.classList.contains('cert-editable-active');
    element.classList.remove('cert-editable-active');
    document.querySelectorAll('.cert-block-item').forEach(b => b.classList.remove('is-selected'));
    
    // Hide controls during capture
    const controls = element.querySelectorAll('.cert-block-controls');
    controls.forEach(c => c.style.display = 'none');

    const canvas = await html2canvas(element, { 
      scale: 3, 
      useCORS: true, 
      logging: false,
      backgroundColor: '#ffffff',
      width: element.offsetWidth,
      height: element.offsetHeight
    });
    
    // Restore controls
    controls.forEach(c => c.style.display = '');
    if (wasEditing) element.classList.add('cert-editable-active');

    const imgData = canvas.toDataURL('image/png');
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true });
    pdf.addImage(imgData, 'PNG', 0, 0, 297, 210, undefined, 'FAST');
    pdf.save(`Attestation_${intern.nom}_${intern.prenoms}.pdf`);
    showToast('Attestation PDF générée avec succès (Haute Définition).', 'success');
  } catch (e) {
    window.print();
  }
}

async function downloadSheetPDF(internId) {
  const intern = STATE.interns.find(i => i.id === internId) || STATE.activeIntern;
  if (!intern) return;

  showToast('Génération de la Fiche A4 PDF...', 'info');

  const element = document.getElementById('official-a4-sheet');
  if (!element || typeof html2canvas === 'undefined' || typeof jspdf === 'undefined') {
    window.print();
    return;
  }

  try {
    const canvas = await html2canvas(element, { scale: 2.5, useCORS: true, logging: false });
    const imgData = canvas.toDataURL('image/jpeg', 0.98);
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297);
    pdf.save(`Fiche_Verification_${intern.nom}.pdf`);
    showToast('Fiche A4 téléchargée.', 'success');
  } catch (e) {
    window.print();
  }
}

function exportWordDocx(internId) {
  const intern = STATE.interns.find(i => i.id === internId) || STATE.activeIntern;
  if (!intern) return;

  const content = `
    SAHEL WATER SANITATION AND ENVIRONMENT
    Maroua, Cameroun
    
    ATTESTATION DE FIN DE STAGE
    
    Je soussigné(e), [Nom et Prénom du Responsable], agissant en qualité de [Fonction, ex: Directeur Général] au sein de la société SAHEL WATER, SANITATION AND ENVIRONMENT, certifie par la présente que :
    
    ${intern.sexe === 'F' ? 'Madame' : 'Monsieur'} ${intern.nom.toUpperCase()} ${intern.prenoms}
    
    a effectué avec succès un stage académique au sein de notre établissement durant la période ${getPeriodFr(intern.dateDebut, intern.dateFin)}.
    
    Au cours de ce stage, ${intern.sexe === 'F' ? 'Mme' : 'M.'} ${intern.nom.toUpperCase()} ${intern.prenoms} a fait preuve de sérieux, de rigueur et d'un comportement exemplaire dans l'exécution des tâches qui lui ont été confiées.
    
    Cette attestation est délivrée à l'intéressé(e) pour servir et valoir ce que de droit.
    
    Directeur générale
  `;

  const blob = new Blob([content], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Attestation_${intern.nom}.doc`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Document Word généré.', 'success');
}

// --- VISIBILITÉ DU MOT DE PASSE ---
function togglePasswordVisibility(inputId, btnId) {
  const input = document.getElementById(inputId);
  const btn = document.getElementById(btnId);
  if (!input || !btn) return;

  if (input.type === 'password') {
    input.type = 'text';
    btn.innerHTML = '<i class="fas fa-eye-slash"></i> Masquer';
  } else {
    input.type = 'password';
    btn.innerHTML = '<i class="fas fa-eye"></i> Afficher';
  }
}

// --- ESPACE ADMINISTRATION ---
function handleAdminLogin(event) {
  event.preventDefault();
  const u = document.getElementById('login-username').value.trim();
  const p = document.getElementById('login-password').value.trim();

  if (u === 'admin' && (p === 'admin2026' || p === 'admin' || p === 'sahelwater')) {
    STATE.isAuthenticated = true;
    sessionStorage.setItem('sw_admin_auth', 'true');
    showToast('Connexion administrateur réussie.', 'success');
    navigate('admin');
  } else {
    showToast('Identifiant ou mot de passe incorrect.', 'error');
  }
}

function handleAdminLogout() {
  STATE.isAuthenticated = false;
  sessionStorage.removeItem('sw_admin_auth');
  showToast('Déconnexion effectuée.', 'info');
  navigate('home');
}

function switchAdminTab(tabName) {
  STATE.adminTab = tabName;
  document.querySelectorAll('.admin-tab-btn').forEach(btn => {
    if (btn.getAttribute('data-admin-tab') === tabName) {
      btn.classList.add('bg-blue-700', 'text-white');
      btn.classList.remove('bg-slate-100', 'text-slate-700');
    } else {
      btn.classList.remove('bg-blue-700', 'text-white');
      btn.classList.add('bg-slate-100', 'text-slate-700');
    }
  });

  document.querySelectorAll('.admin-tab-pane').forEach(p => p.classList.add('hidden'));
  document.getElementById(`admin-pane-${tabName}`)?.classList.remove('hidden');

  if (tabName === 'interns') renderInternsTable();
  if (tabName === 'stats') renderAnalyticsTab();
  if (tabName === 'settings') populateSettingsForm();
}

function renderAdminDashboard() {
  const total = STATE.interns.length;
  const completed = STATE.interns.filter(i => i.statut === 'Terminé').length;
  const active = STATE.interns.filter(i => i.statut === 'En cours').length;

  document.getElementById('admin-stat-total').innerText = total;
  document.getElementById('admin-stat-completed').innerText = completed;
  document.getElementById('admin-stat-active').innerText = active;
  document.getElementById('admin-stat-certs').innerText = completed;

  switchAdminTab(STATE.adminTab || 'interns');
}

function renderInternsTable() {
  const tbody = document.getElementById('interns-table-body');
  if (!tbody) return;

  const query = (document.getElementById('table-search-input')?.value || '').toLowerCase().trim();
  const status = document.getElementById('table-status-filter')?.value || 'all';

  const filtered = STATE.interns.filter(intern => {
    const matchText = (intern.nom + ' ' + intern.prenoms + ' ' + intern.universite + ' ' + intern.code + ' ' + intern.filiere).toLowerCase().includes(query);
    const matchStatus = status === 'all' || intern.statut === status;
    return matchText && matchStatus;
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="text-center py-8 text-slate-400">Aucun enregistrement trouvé</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(intern => `
    <tr class="hover:bg-slate-50 border-b border-slate-100 text-xs">
      <td class="px-4 py-3 font-bold text-slate-900">${intern.nom} ${intern.prenoms}</td>
      <td class="px-4 py-3 font-mono font-semibold text-blue-700">${intern.code}</td>
      <td class="px-4 py-3 text-slate-700">${intern.universite}</td>
      <td class="px-4 py-3 text-slate-600">${formatDateShort(intern.dateDebut)} - ${formatDateShort(intern.dateFin)}</td>
      <td class="px-4 py-3 font-semibold ${intern.statut === 'Terminé' ? 'text-emerald-700' : 'text-amber-700'}">${intern.statut}</td>
      <td class="px-4 py-3 text-right">
        <div class="flex items-center justify-end gap-1.5">
          <button onclick="navigate('sheet', { id: '${intern.id}' })" class="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded" title="Fiche A4">Fiche A4</button>
          <button onclick="navigate('certificate', { id: '${intern.id}' })" class="px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded" title="Attestation">Attestation</button>
          <button onclick="openEditInternModal('${intern.id}')" class="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded" title="Modifier">Modifier</button>
          <button onclick="confirmDeleteIntern('${intern.id}')" class="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded" title="Supprimer">Supprimer</button>
        </div>
      </td>
    </tr>
  `).join('');
}

// --- VUE STATISTIQUES AVEC DIAGRAMMES CIRCULAIRES & BARRES ---
function renderStatsView() {
  const container = document.getElementById('stats-render-container');
  if (!container) return;

  const total = STATE.interns.length;
  const completed = STATE.interns.filter(i => i.statut === 'Terminé').length;
  const active = STATE.interns.filter(i => i.statut === 'En cours').length;
  const males = STATE.interns.filter(i => i.sexe === 'M').length;
  const females = STATE.interns.filter(i => i.sexe === 'F').length;

  const pctCompleted = total > 0 ? Math.round((completed / total) * 100) : 0;
  const pctActive = total > 0 ? (100 - pctCompleted) : 0;
  const pctMales = total > 0 ? Math.round((males / total) * 100) : 0;
  const pctFemales = total > 0 ? (100 - pctMales) : 0;

  // Calcul des circonférences pour les diagrammes circulaires SVG Donut (rayon r=70 -> circonférence C=2*pi*70 ~= 439.82)
  const C = 439.82;
  const strokeCompleted = (pctCompleted / 100) * C;
  const strokeActive = C - strokeCompleted;
  const strokeMales = (pctMales / 100) * C;
  const strokeFemales = C - strokeMales;

  // Répartition par université
  const universities = {};
  STATE.interns.forEach(i => {
    universities[i.universite] = (universities[i.universite] || 0) + 1;
  });

  // Répartition par filière
  const filieres = {};
  STATE.interns.forEach(i => {
    filieres[i.filiere] = (filieres[i.filiere] || 0) + 1;
  });

  container.innerHTML = `
    <!-- Cartes récapitulatives -->
    <div class="grid grid-cols-1 sm:grid-cols-4 gap-4">
      <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div class="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Enregistrés</div>
        <div class="text-2xl font-black text-slate-900 mt-1">${total}</div>
        <div class="text-[11px] text-slate-500 mt-1">Stagiaires dans le registre</div>
      </div>
      <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div class="text-[11px] font-bold text-emerald-600 uppercase tracking-wider">Stages Terminés</div>
        <div class="text-2xl font-black text-emerald-600 mt-1">${completed}</div>
        <div class="text-[11px] text-slate-500 mt-1">${pctCompleted}% des effectifs</div>
      </div>
      <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div class="text-[11px] font-bold text-amber-600 uppercase tracking-wider">Stages en Cours</div>
        <div class="text-2xl font-black text-amber-600 mt-1">${active}</div>
        <div class="text-[11px] text-slate-500 mt-1">${pctActive}% des effectifs</div>
      </div>
      <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div class="text-[11px] font-bold text-[#0055b8] uppercase tracking-wider">Attestations Émises</div>
        <div class="text-2xl font-black text-[#0055b8] mt-1">${completed}</div>
        <div class="text-[11px] text-slate-500 mt-1">Certificats téléchargeables</div>
      </div>
    </div>

    <!-- DIAGRAMMES CIRCULAIRES (CAMEMBERTS / DONUT CHARTS) -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      
      <!-- Diagramme Circulaire 1 : Statut du Stage -->
      <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
        <div class="border-b border-slate-100 pb-3">
          <h3 class="text-sm font-bold text-slate-900 uppercase">Diagramme Circulaire : Statut des Stages</h3>
          <p class="text-[11px] text-slate-500">Proportion des stages clôturés et en cours de réalisation</p>
        </div>

        <div class="flex flex-col sm:flex-row items-center justify-around gap-6 py-2">
          <!-- Graphique SVG Donut -->
          <div class="relative w-44 h-44 flex items-center justify-center flex-shrink-0">
            <svg class="w-full h-full transform -rotate-90" viewBox="0 0 180 180">
              <circle cx="90" cy="90" r="70" stroke="#f1f5f9" stroke-width="22" fill="transparent" />
              <!-- Arc Stages Terminés (Vert Émeraude) -->
              <circle cx="90" cy="90" r="70" stroke="#10b981" stroke-width="22" fill="transparent"
                      stroke-dasharray="${strokeCompleted} ${C}" stroke-dashoffset="0" />
              <!-- Arc Stages en Cours (Ambre / Orange) -->
              <circle cx="90" cy="90" r="70" stroke="#f59e0b" stroke-width="22" fill="transparent"
                      stroke-dasharray="${strokeActive} ${C}" stroke-dashoffset="-${strokeCompleted}" />
            </svg>
            <div class="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
              <span class="text-xl font-extrabold text-slate-900">${total}</span>
              <span class="text-[10px] uppercase font-bold text-slate-400">Total</span>
            </div>
          </div>

          <!-- Légende explicative -->
          <div class="space-y-3 text-xs w-full max-w-[200px]">
            <div class="flex items-center justify-between p-2 rounded bg-slate-50 border border-slate-100">
              <div class="flex items-center gap-2">
                <span class="w-3.5 h-3.5 rounded-full bg-emerald-500 flex-shrink-0"></span>
                <span class="font-bold text-slate-700">Terminés</span>
              </div>
              <span class="font-mono font-bold text-emerald-700">${completed} (${pctCompleted}%)</span>
            </div>
            <div class="flex items-center justify-between p-2 rounded bg-slate-50 border border-slate-100">
              <div class="flex items-center gap-2">
                <span class="w-3.5 h-3.5 rounded-full bg-amber-500 flex-shrink-0"></span>
                <span class="font-bold text-slate-700">En cours</span>
              </div>
              <span class="font-mono font-bold text-amber-700">${active} (${pctActive}%)</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Diagramme Circulaire 2 : Répartition par Sexe -->
      <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
        <div class="border-b border-slate-100 pb-3">
          <h3 class="text-sm font-bold text-slate-900 uppercase">Diagramme Circulaire : Répartition par Genre</h3>
          <p class="text-[11px] text-slate-500">Parité et représentativité au sein de l'entreprise</p>
        </div>

        <div class="flex flex-col sm:flex-row items-center justify-around gap-6 py-2">
          <!-- Graphique SVG Donut -->
          <div class="relative w-44 h-44 flex items-center justify-center flex-shrink-0">
            <svg class="w-full h-full transform -rotate-90" viewBox="0 0 180 180">
              <circle cx="90" cy="90" r="70" stroke="#f1f5f9" stroke-width="22" fill="transparent" />
              <!-- Arc Hommes (Bleu Institutionnel) -->
              <circle cx="90" cy="90" r="70" stroke="#0055b8" stroke-width="22" fill="transparent"
                      stroke-dasharray="${strokeMales} ${C}" stroke-dashoffset="0" />
              <!-- Arc Femmes (Violet / Rose élégant) -->
              <circle cx="90" cy="90" r="70" stroke="#8b5cf6" stroke-width="22" fill="transparent"
                      stroke-dasharray="${strokeFemales} ${C}" stroke-dashoffset="-${strokeMales}" />
            </svg>
            <div class="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
              <span class="text-xl font-extrabold text-slate-900">${total}</span>
              <span class="text-[10px] uppercase font-bold text-slate-400">Total</span>
            </div>
          </div>

          <!-- Légende explicative -->
          <div class="space-y-3 text-xs w-full max-w-[200px]">
            <div class="flex items-center justify-between p-2 rounded bg-slate-50 border border-slate-100">
              <div class="flex items-center gap-2">
                <span class="w-3.5 h-3.5 rounded-full bg-[#0055b8] flex-shrink-0"></span>
                <span class="font-bold text-slate-700">Hommes</span>
              </div>
              <span class="font-mono font-bold text-[#0055b8]">${males} (${pctMales}%)</span>
            </div>
            <div class="flex items-center justify-between p-2 rounded bg-slate-50 border border-slate-100">
              <div class="flex items-center gap-2">
                <span class="w-3.5 h-3.5 rounded-full bg-purple-500 flex-shrink-0"></span>
                <span class="font-bold text-slate-700">Femmes</span>
              </div>
              <span class="font-mono font-bold text-purple-700">${females} (${pctFemales}%)</span>
            </div>
          </div>
        </div>
      </div>

    </div>

    <!-- DIAGRAMMES EN BARRES HORIZONTALES (ÉTABLISSEMENTS ET FILIÈRES) -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      
      <!-- Établissements -->
      <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
        <div class="border-b border-slate-100 pb-3">
          <h3 class="text-sm font-bold text-slate-900 uppercase">Répartition par Université ou Établissement</h3>
          <p class="text-[11px] text-slate-500">Origine académique des stagiaires enregistrés</p>
        </div>

        <div class="space-y-3 text-xs">
          ${Object.entries(universities).map(([univ, count]) => {
            const pct = Math.round((count / total) * 100);
            return `
              <div>
                <div class="flex justify-between font-bold mb-1 text-slate-800">
                  <span>${univ}</span>
                  <span class="font-mono text-[#0055b8]">${count} (${pct}%)</span>
                </div>
                <div class="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                  <div class="bg-[#0055b8] h-full rounded-full transition-all duration-500" style="width: ${pct}%"></div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <!-- Filières -->
      <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
        <div class="border-b border-slate-100 pb-3">
          <h3 class="text-sm font-bold text-slate-900 uppercase">Répartition par Filière de Spécialisation</h3>
          <p class="text-[11px] text-slate-500">Domaines techniques et scientifiques étudiés</p>
        </div>

        <div class="space-y-3 text-xs">
          ${Object.entries(filieres).map(([fil, count]) => {
            const pct = Math.round((count / total) * 100);
            return `
              <div>
                <div class="flex justify-between font-bold mb-1 text-slate-800">
                  <span>${fil}</span>
                  <span class="font-mono text-emerald-700">${count} (${pct}%)</span>
                </div>
                <div class="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                  <div class="bg-emerald-600 h-full rounded-full transition-all duration-500" style="width: ${pct}%"></div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

    </div>
  `;
}

// --- VUE DÉDIÉE : PARAMÈTRES DE L'ENTREPRISE (ONGLET DU MENU) ---
function renderSettingsView() {
  const nomEl = document.getElementById('setting-nom-dedicated');
  const dirEl = document.getElementById('setting-directeur-dedicated');
  const titEl = document.getElementById('setting-titre-dedicated');
  const vilEl = document.getElementById('setting-ville-dedicated');
  const emEl = document.getElementById('setting-email-dedicated');
  const telEl = document.getElementById('setting-telephone-dedicated');
  const webEl = document.getElementById('setting-siteweb-dedicated');

  if (nomEl) nomEl.value = STATE.settings.nom || '';
  if (dirEl) dirEl.value = STATE.settings.directeur || '';
  if (titEl) titEl.value = STATE.settings.titre || '';
  if (vilEl) vilEl.value = STATE.settings.ville || '';
  if (emEl) emEl.value = STATE.settings.email || '';
  if (telEl) telEl.value = STATE.settings.telephone || '';
  if (webEl) webEl.value = STATE.settings.siteWeb || '';
}

function saveCompanySettingsFromDedicatedView(event) {
  event.preventDefault();
  STATE.settings.nom = document.getElementById('setting-nom-dedicated').value.trim();
  STATE.settings.directeur = document.getElementById('setting-directeur-dedicated').value.trim();
  STATE.settings.titre = document.getElementById('setting-titre-dedicated').value.trim();
  STATE.settings.ville = document.getElementById('setting-ville-dedicated').value.trim();
  STATE.settings.email = document.getElementById('setting-email-dedicated').value.trim();
  STATE.settings.telephone = document.getElementById('setting-telephone-dedicated').value.trim();
  STATE.settings.siteWeb = document.getElementById('setting-siteweb-dedicated').value.trim();

  saveStorage();
  showToast('Paramètres de l\'entreprise enregistrés avec succès.', 'success');
}

function renderAnalyticsTab() {
  const container = document.getElementById('analytics-container');
  if (!container) return;
  renderStatsView();
}

function populateSettingsForm() {
  document.getElementById('setting-nom').value = STATE.settings.nom;
  document.getElementById('setting-directeur').value = STATE.settings.directeur;
  document.getElementById('setting-titre').value = STATE.settings.titre;
  document.getElementById('setting-ville').value = STATE.settings.ville;
  document.getElementById('setting-email').value = STATE.settings.email;
  document.getElementById('setting-telephone').value = STATE.settings.telephone;
  document.getElementById('setting-siteweb').value = STATE.settings.siteWeb;
}

function saveCompanySettings(event) {
  event.preventDefault();
  STATE.settings.nom = document.getElementById('setting-nom').value.trim();
  STATE.settings.directeur = document.getElementById('setting-directeur').value.trim();
  STATE.settings.titre = document.getElementById('setting-titre').value.trim();
  STATE.settings.ville = document.getElementById('setting-ville').value.trim();
  STATE.settings.email = document.getElementById('setting-email').value.trim();
  STATE.settings.telephone = document.getElementById('setting-telephone').value.trim();
  STATE.settings.siteWeb = document.getElementById('setting-siteweb').value.trim();
  saveStorage();
  showToast('Paramètres de l\'entreprise mis à jour.', 'success');
}

// --- CRUD MODALS ---
function openAddInternModal() {
  document.getElementById('intern-modal-title').innerText = 'Ajouter un Stagiaire';
  document.getElementById('intern-form').reset();
  document.getElementById('intern-id-hidden').value = '';
  document.getElementById('intern-code-display').innerText = generateCode();
  document.getElementById('intern-photo-preview').src = 'assets/logo.png';
  document.getElementById('intern-photo-data').value = '';
  document.getElementById('intern-modal').classList.remove('hidden');
}

function openEditInternModal(id) {
  const intern = STATE.interns.find(i => i.id === id);
  if (!intern) return;

  document.getElementById('intern-modal-title').innerText = 'Modifier le Stagiaire';
  document.getElementById('intern-id-hidden').value = intern.id;
  document.getElementById('intern-code-display').innerText = intern.code;
  document.getElementById('form-nom').value = intern.nom || '';
  document.getElementById('form-prenoms').value = intern.prenoms || '';
  document.getElementById('form-sexe').value = intern.sexe || 'M';
  document.getElementById('form-universite').value = intern.universite || '';
  document.getElementById('form-filiere').value = intern.filiere || '';
  document.getElementById('form-date-debut').value = intern.dateDebut || '';
  document.getElementById('form-date-fin').value = intern.dateFin || '';
  document.getElementById('form-date-naissance').value = intern.dateNaissance || '';
  document.getElementById('form-lieu-naissance').value = intern.lieuNaissance || '';
  document.getElementById('form-telephone').value = intern.telephone || '';
  document.getElementById('form-niveau').value = intern.niveauEtude || 'Licence 3';
  document.getElementById('form-theme').value = intern.theme || '';
  document.getElementById('form-statut').value = intern.statut || 'En cours';

  const preview = document.getElementById('intern-photo-preview');
  preview.src = intern.photo || 'assets/logo.png';
  document.getElementById('intern-photo-data').value = intern.photo || '';

  document.getElementById('intern-modal').classList.remove('hidden');
}

function closeInternModal() {
  document.getElementById('intern-modal').classList.add('hidden');
}

function handlePhotoUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    const base64 = e.target.result;
    document.getElementById('intern-photo-preview').src = base64;
    document.getElementById('intern-photo-data').value = base64;
  };
  reader.readAsDataURL(file);
}

function handleSaveIntern(event) {
  event.preventDefault();
  const idHidden = document.getElementById('intern-id-hidden').value;
  const isNew = !idHidden;
  const id = isNew ? String(Date.now()) : idHidden;
  const code = isNew ? generateCode() : (STATE.interns.find(i => i.id === id)?.code || generateCode());

  const internData = {
    id: id,
    code: code,
    nom: document.getElementById('form-nom').value.trim().toUpperCase(),
    prenoms: document.getElementById('form-prenoms').value.trim(),
    sexe: document.getElementById('form-sexe').value,
    universite: document.getElementById('form-universite').value.trim(),
    filiere: document.getElementById('form-filiere').value.trim(),
    dateDebut: document.getElementById('form-date-debut').value,
    dateFin: document.getElementById('form-date-fin').value,
    dateNaissance: document.getElementById('form-date-naissance').value,
    lieuNaissance: document.getElementById('form-lieu-naissance').value.trim(),
    telephone: document.getElementById('form-telephone').value.trim(),
    niveauEtude: document.getElementById('form-niveau').value.trim(),
    theme: document.getElementById('form-theme').value.trim(),
    statut: document.getElementById('form-statut').value,
    photo: document.getElementById('intern-photo-data').value || `https://ui-avatars.com/api/?name=${encodeURIComponent(document.getElementById('form-nom').value + '+' + document.getElementById('form-prenoms').value)}&background=0055b8&color=fff`,
    dateCreation: isNew ? new Date().toISOString() : (STATE.interns.find(i => i.id === id)?.dateCreation || new Date().toISOString()),
    dateEmission: document.getElementById('form-statut').value === 'Terminé' ? (document.getElementById('form-date-fin').value || new Date().toISOString().split('T')[0]) : ''
  };

  if (isNew) {
    STATE.interns.unshift(internData);
    syncInternToServer(internData);
    showToast(`Stagiaire enregistré avec succès (${code}).`, 'success');
  } else {
    const idx = STATE.interns.findIndex(i => i.id === id);
    if (idx !== -1) {
      STATE.interns[idx] = { ...STATE.interns[idx], ...internData };
      syncInternToServer(internData);
      showToast('Stagiaire mis à jour.', 'success');
    }
  }

  saveStorageLocal();
  closeInternModal();
  renderAdminDashboard();
}

function confirmDeleteIntern(id) {
  const intern = STATE.interns.find(i => i.id === id);
  if (!intern) return;

  if (confirm(`Confirmez-vous la suppression du dossier de ${intern.nom} ${intern.prenoms} (${intern.code}) ?`)) {
    STATE.interns = STATE.interns.filter(i => i.id !== id);
    deleteInternFromServer(id);
    renderAdminDashboard();
    showToast('Stagiaire supprimé.', 'info');
  }
}

function exportDataCSV() {
  const headers = ['Code', 'Nom', 'Prenoms', 'Genre', 'Universite', 'Filiere', 'Date_Debut', 'Date_Fin', 'Niveau', 'Telephone', 'Statut'];
  const rows = STATE.interns.map(i => [
    `"${i.code}"`, `"${i.nom}"`, `"${i.prenoms}"`, `"${i.sexe}"`, `"${i.universite}"`, `"${i.filiere}"`, `"${i.dateDebut}"`, `"${i.dateFin}"`, `"${i.niveauEtude}"`, `"${i.telephone}"`, `"${i.statut}"`
  ]);
  const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map(r => r.join(';'))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `SahelWater_Stagiaires_${new Date().toISOString().split('T')[0]}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function closeModals() {
  document.querySelectorAll('.app-modal').forEach(m => m.classList.add('hidden'));
}

// ==========================================================================
// --- MODULE DE PARTAGE DE LA PLATEFORME (WHATSAPP, FACEBOOK, URL, QR) ---
// ==========================================================================
function openShareModal() {
  const currentUrl = window.location.origin + window.location.pathname;
  const inputUrl = document.getElementById('share-platform-url');
  if (inputUrl) inputUrl.value = currentUrl;

  const qrBox = document.getElementById('share-qrcode-box');
  if (qrBox) {
    qrBox.innerHTML = '';
    if (window.QRCode) {
      new QRCode(qrBox, {
        text: currentUrl,
        width: 140,
        height: 140,
        colorDark: '#0f172a',
        colorLight: '#ffffff',
        correctLevel: QRCode.CorrectLevel.H
      });
    }
  }

  document.getElementById('share-modal')?.classList.remove('hidden');
}

function closeShareModal() {
  document.getElementById('share-modal')?.classList.add('hidden');
}

function shareViaWhatsApp() {
  const currentUrl = window.location.origin + window.location.pathname;
  const message = `💧 *Sahel Water Sanitation and Environment* - Plateforme Officielle de Gestion des Stagiaires & Vérification d'Attestations de Stage : ${currentUrl}`;
  window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`, '_blank');
}

function shareViaFacebook() {
  const currentUrl = window.location.origin + window.location.pathname;
  window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(currentUrl)}`, '_blank');
}

function copyShareUrl() {
  const currentUrl = window.location.origin + window.location.pathname;
  if (navigator.clipboard) {
    navigator.clipboard.writeText(currentUrl).then(() => {
      showToast('Lien copié dans le presse-papier avec succès !', 'success');
    }).catch(() => {
      fallbackCopyText(currentUrl);
    });
  } else {
    fallbackCopyText(currentUrl);
  }
}

function fallbackCopyText(text) {
  const input = document.getElementById('share-platform-url');
  if (input) {
    input.select();
    document.execCommand('copy');
    showToast('Lien copié dans le presse-papier !', 'success');
  }
}

function downloadShareQrCode() {
  const qrBox = document.getElementById('share-qrcode-box');
  const img = qrBox?.querySelector('img');
  const canvas = qrBox?.querySelector('canvas');

  let dataUrl = '';
  if (img && img.src) {
    dataUrl = img.src;
  } else if (canvas) {
    dataUrl = canvas.toDataURL('image/png');
  }

  if (dataUrl) {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `QRCode_SahelWater_Plateforme.png`;
    a.click();
    showToast('Image du Code QR téléchargée.', 'success');
  } else {
    showToast('Impossible de télécharger le Code QR.', 'error');
  }
}

// ==========================================================================
// --- MODULE D'INSTALLATION DE L'APPLICATION (PWA) ---
// ==========================================================================
let deferredPrompt = null;

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  const directBox = document.getElementById('pwa-direct-install-box');
  if (directBox) directBox.classList.remove('hidden');
});

function handleInstallPwa() {
  if (deferredPrompt) {
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then((choiceResult) => {
      if (choiceResult.outcome === 'accepted') {
        showToast('Application installée avec succès sur votre appareil.', 'success');
      }
      deferredPrompt = null;
    });
  } else {
    // Afficher le modal d'instructions d'installation
    document.getElementById('pwa-install-modal')?.classList.remove('hidden');
  }
}

function triggerPwaPrompt() {
  if (deferredPrompt) {
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then((choiceResult) => {
      if (choiceResult.outcome === 'accepted') {
        showToast('Application installée avec succès.', 'success');
      }
      deferredPrompt = null;
      closePwaInstallModal();
    });
  } else {
    showToast('Suivez les instructions manuelles pour installer l\'application sur votre navigateur.', 'info');
  }
}

function closePwaInstallModal() {
  document.getElementById('pwa-install-modal')?.classList.add('hidden');
}

// ==========================================================================
// --- MODULE D'IMPORTATION GROUPÉE EXCEL / TABLEUR ---
// ==========================================================================
let PARSED_EXCEL_DATA = [];

function openExcelImportModal() {
  PARSED_EXCEL_DATA = [];
  const fileInput = document.getElementById('excel-file-input');
  if (fileInput) fileInput.value = '';
  
  document.getElementById('excel-preview-container')?.classList.add('hidden');
  const confirmBtn = document.getElementById('excel-confirm-btn');
  if (confirmBtn) confirmBtn.disabled = true;

  document.getElementById('excel-import-modal')?.classList.remove('hidden');
}

function closeExcelImportModal() {
  document.getElementById('excel-import-modal')?.classList.add('hidden');
}

function downloadExcelTemplate() {
  const headers = [
    'Nom',
    'Prénoms',
    'Sexe (M/F)',
    'Date_Naissance (AAAA-MM-JJ)',
    'Lieu_Naissance',
    'Université_Établissement',
    'Filière',
    'Niveau_Étude',
    'Date_Début (AAAA-MM-JJ)',
    'Date_Fin (AAAA-MM-JJ)',
    'Téléphone',
    'Thème_du_Stage',
    'Statut (Terminé/En cours)'
  ];

  const sampleRows = [
    [
      'TAKOUA',
      'Naï Stéphane',
      'M',
      '2001-05-14',
      'Maroua',
      'Université de Maroua - Faculté des Sciences',
      'Génie de l\'Eau et Assainissement',
      'Master 1',
      '2026-06-01',
      '2026-08-31',
      '+237 699 001 122',
      'Optimisation des réseaux d\'adduction en eau potable et forages solaires en milieu sahélien',
      'Terminé'
    ],
    [
      'AMADOU',
      'Fadimatou',
      'F',
      '2002-09-20',
      'Garoua',
      'École Nationale Supérieure Polytechnique de Maroua',
      'Génie Civil et Hydraulique',
      'Licence 3',
      '2026-07-01',
      '2026-09-30',
      '+237 677 889 900',
      'Étude d\'impact environnemental et dimensionnement de stations d\'épuration autonome',
      'En cours'
    ]
  ];

  if (window.XLSX) {
    const ws = XLSX.utils.aoa_to_sheet([headers, ...sampleRows]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Stagiaires_SahelWater');
    XLSX.writeFile(wb, 'Modele_Importation_Stagiaires_SahelWater.xlsx');
    showToast('Modèle Excel téléchargé avec succès.', 'success');
  } else {
    // Fallback CSV avec encodage UTF-8 BOM
    const csvContent = '\uFEFF' + [headers.join(';'), ...sampleRows.map(r => r.map(c => `"${c}"`).join(';'))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Modele_Importation_Stagiaires_SahelWater.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Modèle de tableur téléchargé.', 'success');
  }
}

function handleExcelFileUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();

  if (file.name.endsWith('.csv') || !window.XLSX) {
    reader.onload = function(e) {
      const text = e.target.result;
      parseCsvData(text);
    };
    reader.readAsText(file, 'UTF-8');
  } else {
    reader.onload = function(e) {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const json = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        processImportedRows(json);
      } catch (err) {
        showToast('Erreur lors de la lecture du fichier Excel.', 'error');
      }
    };
    reader.readAsArrayBuffer(file);
  }
}

function parseCsvData(csvText) {
  const lines = csvText.split(/\r?\n/).filter(line => line.trim() !== '');
  const rows = lines.map(line => {
    // Découpage propre prenant en compte les guillemets et séparateurs virgule/point-virgule
    const sep = line.includes(';') ? ';' : ',';
    return line.split(sep).map(col => col.replace(/^"(.*)"$/, '$1').trim());
  });
  processImportedRows(rows);
}

function processImportedRows(rows) {
  if (!rows || rows.length < 2) {
    showToast('Le fichier ne contient aucune ligne de données exploitable.', 'error');
    return;
  }

  // La première ligne contient les en-têtes
  const dataRows = rows.slice(1);
  PARSED_EXCEL_DATA = [];

  dataRows.forEach((row, index) => {
    if (!row || row.length === 0 || !row[0]) return;

    // Normalisation des colonnes
    const nom = String(row[0] || '').trim().toUpperCase();
    const prenoms = String(row[1] || '').trim();
    const sexe = String(row[2] || 'M').trim().toUpperCase().startsWith('F') ? 'F' : 'M';
    const dateNaissance = String(row[3] || '2001-01-01').trim();
    const lieuNaissance = String(row[4] || 'Maroua').trim();
    const universite = String(row[5] || 'Université de Maroua').trim();
    const filiere = String(row[6] || 'Génie de l\'Eau').trim();
    const niveauEtude = String(row[7] || 'Master 1').trim();
    const dateDebut = String(row[8] || '2026-06-01').trim();
    const dateFin = String(row[9] || '2026-08-31').trim();
    const telephone = String(row[10] || '').trim();
    const theme = String(row[11] || 'Travaux pratiques d\'ingénierie').trim();
    const statut = String(row[12] || 'Terminé').trim().toLowerCase().includes('cours') ? 'En cours' : 'Terminé';

    if (nom) {
      PARSED_EXCEL_DATA.push({
        nom,
        prenoms,
        sexe,
        dateNaissance,
        lieuNaissance,
        universite,
        filiere,
        niveauEtude,
        dateDebut,
        dateFin,
        telephone,
        theme,
        statut
      });
    }
  });

  if (PARSED_EXCEL_DATA.length === 0) {
    showToast('Aucun stagiaire valide n\'a été détecté dans le fichier.', 'error');
    return;
  }

  // Affichage de la prévisualisation
  const countEl = document.getElementById('excel-count-preview');
  if (countEl) countEl.innerText = PARSED_EXCEL_DATA.length;

  const tbody = document.getElementById('excel-preview-tbody');
  if (tbody) {
    tbody.innerHTML = PARSED_EXCEL_DATA.map((item, idx) => `
      <tr class="border-b border-slate-100 hover:bg-slate-50">
        <td class="p-2 font-bold text-slate-900">${item.nom} ${item.prenoms}</td>
        <td class="p-2 font-semibold ${item.sexe === 'F' ? 'text-purple-600' : 'text-blue-600'}">${item.sexe}</td>
        <td class="p-2 text-slate-700">${item.universite}</td>
        <td class="p-2 text-slate-600">${item.filiere}</td>
        <td class="p-2 font-mono text-[10px]">${item.dateDebut} au ${item.dateFin}</td>
        <td class="p-2 font-semibold text-slate-800">${item.niveauEtude}</td>
        <td class="p-2 font-bold ${item.statut === 'Terminé' ? 'text-emerald-600' : 'text-amber-600'}">${item.statut}</td>
      </tr>
    `).join('');
  }

  document.getElementById('excel-preview-container')?.classList.remove('hidden');
  const confirmBtn = document.getElementById('excel-confirm-btn');
  if (confirmBtn) confirmBtn.disabled = false;

  showToast(`${PARSED_EXCEL_DATA.length} stagiaire(s) détecté(s) dans le fichier.`, 'info');
}

function confirmExcelImport() {
  if (!PARSED_EXCEL_DATA || PARSED_EXCEL_DATA.length === 0) return;

  const currentYear = new Date().getFullYear();
  let addedCount = 0;

  const newInternsList = [];
  PARSED_EXCEL_DATA.forEach((item, index) => {
    const id = String(Date.now() + index);
    const codeNum = String(STATE.interns.length + 1).padStart(4, '0');
    const code = `SW-${currentYear}-${codeNum}`;

    const newIntern = {
      id: id,
      code: code,
      nom: item.nom,
      prenoms: item.prenoms,
      sexe: item.sexe,
      universite: item.universite,
      filiere: item.filiere,
      dateDebut: item.dateDebut,
      dateFin: item.dateFin,
      dateNaissance: item.dateNaissance,
      lieuNaissance: item.lieuNaissance,
      telephone: item.telephone,
      niveauEtude: item.niveauEtude,
      theme: item.theme,
      statut: item.statut,
      photo: `https://ui-avatars.com/api/?name=${encodeURIComponent(item.nom + '+' + item.prenoms)}&background=0055b8&color=fff&size=200`,
      dateCreation: new Date().toISOString(),
      dateEmission: item.statut === 'Terminé' ? item.dateFin : ''
    };

    STATE.interns.push(newIntern);
    newInternsList.push(newIntern);
    addedCount++;
  });

  saveStorageLocal();
  importInternsToServer(newInternsList);
  closeExcelImportModal();
  renderAdminDashboard();
  showToast(`Succès : ${addedCount} stagiaires importés et enregistrés avec leurs codes officiels.`, 'success');
}

// --- INITIALISATION ---
window.addEventListener('DOMContentLoaded', () => {
  initStorage();

  const searchInput = document.getElementById('table-search-input');
  const statusFilter = document.getElementById('table-status-filter');

  if (searchInput) searchInput.addEventListener('input', renderInternsTable);
  if (statusFilter) statusFilter.addEventListener('change', renderInternsTable);

  // Enregistrement du Service Worker PWA si supporté
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  window.addEventListener('hashchange', handleHashChange);
  handleHashChange();
});

