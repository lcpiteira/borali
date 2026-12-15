(function () {
    'use strict';

    // === Firebase Config ===
    const FIREBASE_CONFIG = {
        apiKey: "AIzaSyB7vpMV8uhGA6qde51wq4qr4biivi2QWJI",
        authDomain: "boraali-87a41.firebaseapp.com",
        databaseURL: "https://boraali-87a41-default-rtdb.europe-west1.firebasedatabase.app",
        projectId: "boraali-87a41",
        storageBucket: "boraali-87a41.firebasestorage.app",
        messagingSenderId: "341111325815",
        appId: "1:341111325815:web:82bc34398134d13030b272"
    };

    // === Google Identity Services ===
    const GOOGLE_CLIENT_ID = '341111325815-es2sukq3130fe880bs7l7qd6cv282u31.apps.googleusercontent.com';

    // === Categories ===
    const CATEGORIES = [
        { key: 'frutas',     label: 'Frutas e Vegetais', short: 'Frutas e vegetais', emoji: '🥦' },
        { key: 'lacticinios', label: 'Lacticínios',      short: 'Lacticínios',       emoji: '🥛' },
        { key: 'padaria',    label: 'Padaria',           short: 'Padaria',           emoji: '🍞' },
        { key: 'carne',      label: 'Carne e Peixe',     short: 'Carne e peixe',     emoji: '🥩' },
        { key: 'mercearia',  label: 'Mercearia',         short: 'Mercearia',         emoji: '🥫' },
        { key: 'bebidas',    label: 'Bebidas',           short: 'Bebidas',           emoji: '🥤' },
        { key: 'higiene',    label: 'Higiene',           short: 'Higiene',           emoji: '🧴' },
        { key: 'limpeza',    label: 'Limpeza',           short: 'Limpeza',           emoji: '🧼' },
        { key: 'congelados', label: 'Congelados',        short: 'Congelados',        emoji: '🥶' },
        { key: 'outros',     label: 'Outros',            short: 'Outros',            emoji: '📦' }
    ];
    const CATEGORY_BY_KEY = CATEGORIES.reduce(function (acc, c) { acc[c.key] = c; return acc; }, {});
    const CATEGORY_ORDER = CATEGORIES.reduce(function (acc, c, i) { acc[c.key] = i; return acc; }, {});
    function getCategory(key) { return CATEGORY_BY_KEY[key] || CATEGORY_BY_KEY.outros; }

    // Ícones de linha (SVG 24x24) por categoria
    const CATEGORY_ICONS = {
        frutas: '<path d="M12 7c-2-2-6-1.5-6.5 2.5C5 14 8 20 12 20s7-6 6.5-10.5C18 5.5 14 5 12 7z"/><path d="M12 7c0-2 1-3.5 3-4"/>',
        lacticinios: '<path d="M8 3h8v3l2 3v12H6V9l2-3z"/><path d="M6 12h12"/>',
        padaria: '<path d="M5 11a4 4 0 014-4h6a4 4 0 012 7.5V19H7v-4.5A4 4 0 015 11z"/><path d="M10 11v4M14 11v4"/>',
        carne: '<path d="M3 12c3-4 8-5 12-3l4-3v12l-4-3c-4 2-9 1-12-3z"/><circle cx="8" cy="11" r="0.6"/>',
        mercearia: '<rect x="6" y="5" width="12" height="15" rx="2"/><path d="M6 9h12M6 16h12"/>',
        bebidas: '<path d="M9 3h6v4l2 3v10a1 1 0 01-1 1H8a1 1 0 01-1-1V10l2-3z"/><path d="M7 13h10"/>',
        higiene: '<path d="M9 9h6v11a1 1 0 01-1 1h-4a1 1 0 01-1-1z"/><path d="M12 9V5h4M10 5h2"/>',
        limpeza: '<path d="M8 10h6l1 10H7z"/><path d="M9 10V6h4l3 2M17 4l2-1M17.5 7.5h2"/>',
        congelados: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/>',
        outros: '<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/>'
    };
    const ICON_CHECK_SMALL = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>';
    const ICON_CHECK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>';

    // Palavras (sem acentos) para adivinhar a categoria de um artigo novo. A ordem conta.
    const CATEGORY_KEYWORDS = [
        { key: 'mercearia', words: ['batata frita', 'batatas fritas', 'manteiga de amendoim', 'leite de coco', 'tostas'] },
        { key: 'congelados', words: ['gelado', 'congelado', 'congelada', 'pizza', 'douradinho'] },
        { key: 'bebidas', words: ['agua', 'sumo', 'cerveja', 'vinho', 'refrigerante', 'cola', 'coca cola', 'gin', 'vodka', 'whisky', 'tonica', 'espumante', 'champanhe', 'gelo', 'ice tea', 'licor', 'sangria', 'bebida'] },
        { key: 'lacticinios', words: ['leite', 'iogurte', 'queijo', 'manteiga', 'natas', 'ovo', 'requeijao', 'kefir'] },
        { key: 'padaria', words: ['pao', 'paes', 'baguete', 'broa', 'croissant', 'bolo', 'tosta', 'torrada', 'papo seco', 'carcaca', 'travesseiro', 'pao de forma'] },
        { key: 'carne', words: ['frango', 'carne', 'porco', 'vaca', 'bife', 'hamburguer', 'salsicha', 'chourico', 'fiambre', 'presunto', 'bacon', 'peixe', 'sardinha', 'bacalhau', 'dourada', 'robalo', 'camarao', 'lula', 'polvo', 'peru', 'entrecosto', 'febra', 'picanha', 'costeleta', 'carapau', 'salmao'] },
        { key: 'frutas', words: ['banana', 'maca', 'pera', 'laranja', 'limao', 'limoes', 'tomate', 'alface', 'cebola', 'alho', 'batata', 'cenoura', 'pepino', 'pimento', 'fruta', 'morango', 'uva', 'melancia', 'melao', 'abacate', 'salada', 'courgette', 'espinafre', 'brocolo', 'couve', 'legume', 'kiwi', 'ananas', 'manga', 'pessego', 'cogumelo', 'cereja'] },
        { key: 'higiene', words: ['protetor', 'protetor solar', 'champo', 'gel de banho', 'sabonete', 'pasta de dentes', 'escova de dentes', 'desodorizante', 'papel higienico', 'lenco', 'penso', 'fralda', 'creme', 'after sun', 'repelente', 'cotonete', 'toalhita'] },
        { key: 'limpeza', words: ['detergente', 'lixivia', 'esponja', 'saco do lixo', 'sacos do lixo', 'guardanapo', 'rolo de cozinha', 'papel de cozinha', 'pano', 'amaciador', 'multiusos', 'pastilhas', 'limpa vidros', 'papel de aluminio', 'pelicula'] },
        { key: 'mercearia', words: ['arroz', 'massa', 'esparguete', 'feijao', 'grao', 'azeite', 'oleo', 'vinagre', 'sal', 'acucar', 'farinha', 'cafe', 'cha', 'cereais', 'atum', 'conserva', 'molho', 'ketchup', 'maionese', 'mostarda', 'bolacha', 'chocolate', 'batata frita', 'pipoca', 'mel', 'compota', 'tremoco', 'amendoim', 'snack', 'oregaos', 'tostas', 'nutella', 'manteiga de amendoim'] }
    ];

    // === State ===
    let db = null;
    let auth = null;
    let currentUser = null;
    let currentGroupId = null;
    let currentGroupName = null;
    let userGroups = {};
    let currentRun = null;
    let currentItems = {};
    let currentMembers = {};
    let listeners = [];
    let gisTokenClient = null;
    const GEMINI_MODEL = 'gemini-2.5-flash';
    // URL do proxy de preços (Cloudflare Worker em worker/). Vazio = comparador desligado.
    const PRICE_PROXY_URL = 'https://borali-precos.lcpiteira.workers.dev';
    const PRICE_STORES = [
        { key: 'continente', label: 'Continente', color: '#e2231a' },
        { key: 'pingodoce',  label: 'Pingo Doce', color: '#5a9a1f' },
        { key: 'auchan',     label: 'Auchan',     color: '#d6001c' },
        { key: 'lidl',       label: 'Lidl',       color: '#0050aa' }
    ];
    let geminiApiKey = null;

    // === DOM Elements ===
    const loadingScreen = document.getElementById('loadingScreen');
    const loginScreen = document.getElementById('loginScreen');
    const groupsScreen = document.getElementById('groupsScreen');
    const listScreen = document.getElementById('listScreen');
    const googleLoginBtn = document.getElementById('googleLogin');
    const logoutBtnGroups = document.getElementById('logoutBtnGroups');
    const userNameGroupsEl = document.getElementById('userNameGroups');
    const accountBtn = document.getElementById('accountBtn');
    const accountModal = document.getElementById('accountModal');
    const statsPendingValueEl = document.getElementById('statsPendingValue');
    const statsBalanceValueEl = document.getElementById('statsBalanceValue');
    const statsBalanceLabelEl = document.getElementById('statsBalanceLabel');
    const groupsListEl = document.getElementById('groupsList');
    const createGroupModal = document.getElementById('createGroupModal');
    const joinGroupModal = document.getElementById('joinGroupModal');
    const newGroupNameEl = document.getElementById('newGroupName');
    const createGroupBtn = document.getElementById('createGroupBtn');
    const joinCodeEl = document.getElementById('joinCode');
    const joinGroupBtn = document.getElementById('joinGroupBtn');
    const backToGroupsBtn = document.getElementById('backToGroups');
    const topBarTitleEl = document.getElementById('topBarTitle');
    const groupTitleEl = document.getElementById('groupTitle');
    const groupInfoBtn = document.getElementById('groupInfoBtn');
    const itemNameEl = document.getElementById('itemName');
    const addItemBtn = document.getElementById('addItemBtn');
    const pendingItemsEl = document.getElementById('pendingItems');
    const checkedItemsEl = document.getElementById('checkedItems');
    const checkedCountEl = document.getElementById('checkedCount');
    const checkedHeadEl = document.getElementById('checkedHead');
    const checkedToggleBtn = document.getElementById('checkedToggle');
    const clearCheckedBtn = document.getElementById('clearCheckedBtn');
    const listProgressEl = document.getElementById('listProgress');
    const listChipsEl = document.getElementById('listChips');

    // === Group home (painel) DOM ===
    const viewHomeEl = document.getElementById('viewHome');
    const homeAvatarsEl = document.getElementById('homeAvatars');
    const homeMembersTextEl = document.getElementById('homeMembersText');
    const homeRunBannerEl = document.getElementById('homeRunBanner');
    const statPendingEl = document.getElementById('statPending');
    const statBalanceEl = document.getElementById('statBalance');
    const homeItemsTitleEl = document.getElementById('homeItemsTitle');
    const homeItemsEl = document.getElementById('homeItems');
    const homeExpenseEl = document.getElementById('homeExpense');
    const homeTransfersEl = document.getElementById('homeTransfers');
    const homePeopleEl = document.getElementById('homePeople');
    const openDistributeBtn = document.getElementById('openDistributeBtn');
    const homeAddBtn = document.getElementById('homeAddBtn');
    let activeView = 'home'; // 'home' | 'list' | 'expenses'
    let listFilter = 'all'; // 'all' | 'mine' | chave de categoria
    let showChecked = false;
    const runBarEl = document.getElementById('runBar');
    const distributeModal = document.getElementById('distributeModal');
    const closeDistributeModalBtn = document.getElementById('closeDistributeModal');
    const shoppersListEl = document.getElementById('shoppersList');
    const assignmentsListEl = document.getElementById('assignmentsList');
    const startRunBtn = document.getElementById('startRunBtn');
    let distributeShoppers = []; // uids selected in distribute modal
    let distributeAssignments = {}; // cat -> uid
    const groupInfoModal = document.getElementById('groupInfoModal');
    const closeModalBtn = document.getElementById('closeModal');
    const editItemModal = document.getElementById('editItemModal');
    const closeEditModalBtn = document.getElementById('closeEditModal');
    const editItemNameEl = document.getElementById('editItemName');
    const editItemQtyEl = document.getElementById('editItemQty');
    const editItemUnitEl = document.getElementById('editItemUnit');
    const editItemCategoryEl = document.getElementById('editItemCategory');
    const saveEditBtn = document.getElementById('saveEditBtn');
    const deleteItemBtn = document.getElementById('deleteItemBtn');
    let editingItemId = null;
    const modalGroupNameEl = document.getElementById('modalGroupName');
    const groupCodeEl = document.getElementById('groupCode');
    const copyCodeBtn = document.getElementById('copyCodeBtn');
    const shareCodeBtn = document.getElementById('shareCodeBtn');
    const membersListEl = document.getElementById('membersList');
    const masterSectionEl = document.getElementById('masterSection');
    const leaveSectionEl = document.getElementById('leaveSection');
    const deleteGroupBtn = document.getElementById('deleteGroupBtn');
    const leaveGroupBtn = document.getElementById('leaveGroupBtn');
    const transferAdminModal = document.getElementById('transferAdminModal');
    const closeTransferAdminModalBtn = document.getElementById('closeTransferAdminModal');
    const transferCandidatesListEl = document.getElementById('transferCandidatesList');
    const confirmTransferBtn = document.getElementById('confirmTransferBtn');
    let transferSelectedUid = null;
    const toastEl = document.getElementById('toast');

    // === Expenses DOM ===
    const viewListEl = document.getElementById('viewList');
    const viewExpensesEl = document.getElementById('viewExpenses');
    const addExpenseBtn = document.getElementById('addExpenseBtn');
    const balanceSummaryEl = document.getElementById('balanceSummary');
    const peopleSectionEl = document.getElementById('peopleSection');
    const peopleBalancesEl = document.getElementById('peopleBalances');
    const expensesListEl = document.getElementById('expensesList');
    const expensesCountEl = document.getElementById('expensesCount');
    const expenseModal = document.getElementById('expenseModal');
    const expenseModalTitleEl = document.getElementById('expenseModalTitle');
    const closeExpenseModalBtn = document.getElementById('closeExpenseModal');
    const expenseDescriptionEl = document.getElementById('expenseDescription');
    const expenseAmountEl = document.getElementById('expenseAmount');
    const expenseCategoryEl = document.getElementById('expenseCategory');
    const expensePayerListEl = document.getElementById('expensePayerList');
    const expenseParticipantsListEl = document.getElementById('expenseParticipantsList');
    const expenseShareNoteEl = document.getElementById('expenseShareNote');
    const expenseSelectAllBtn = document.getElementById('expenseSelectAll');
    const saveExpenseBtn = document.getElementById('saveExpenseBtn');
    const deleteExpenseBtn = document.getElementById('deleteExpenseBtn');
    const settleModal = document.getElementById('settleModal');
    const closeSettleModalBtn = document.getElementById('closeSettleModal');
    const settleSummaryEl = document.getElementById('settleSummary');
    const settleAmountEl = document.getElementById('settleAmount');
    const confirmSettleBtn = document.getElementById('confirmSettleBtn');

    let currentExpenses = {};
    let currentSettlements = {};
    let expenseEditingId = null;
    let expensePayer = null; // uid
    let expenseParticipants = []; // uid[]
    let settleContext = null; // { fromUid, toUid, suggestedCents }

    // === AI DOM ===
    const aiFabEl = document.getElementById('aiFab');
    const aiDrawerEl = document.getElementById('aiDrawer');
    const aiDrawerCloseBtn = document.getElementById('aiDrawerClose');
    const aiMessagesEl = document.getElementById('aiMessages');
    const aiInputEl = document.getElementById('aiInput');
    const aiSendBtn = document.getElementById('aiSendBtn');

    // === Price Compare DOM ===
    const openPricesBtn = document.getElementById('openPricesBtn'); // faixa "Mais barato no …" na lista
    const priceStripTitleEl = document.getElementById('priceStripTitle');
    const priceStripSubEl = document.getElementById('priceStripSub');
    const viewPricesEl = document.getElementById('viewPrices');
    const pricesSubEl = document.getElementById('pricesSub');
    const priceSearchToggleBtn = document.getElementById('priceSearchToggle');
    const priceSearchRowEl = document.getElementById('priceSearchRow');
    const storesModal = document.getElementById('storesModal');
    const storeChipsEl = document.getElementById('storeChips');
    const priceSearchInputEl = document.getElementById('priceSearchInput');
    const priceSearchBtn = document.getElementById('priceSearchBtn');
    const pricesContentEl = document.getElementById('pricesContent');
    const sendListModal = document.getElementById('sendListModal');
    const sendListSubEl = document.getElementById('sendListSub');
    const sendPreviewEl = document.getElementById('sendPreview');
    const shareListBtn = document.getElementById('shareListBtn');
    const basketModal = document.getElementById('basketModal');
    const basketContentEl = document.getElementById('basketContent');
    let priceExpandedItem = null; // artigo aberto na lista de preços (telemóvel)
    let groupPriceStores = {}; // storeKey -> false quando desligada (omisso = ligada)
    let priceResultsCache = {}; // query normalizada -> { status, results }
    let priceSelections = {}; // itemId -> { storeKey: productId }
    let priceExpanded = null; // 'itemId|storeKey'
    let priceSearchQuery = null; // pesquisa livre ativa (null = comparar a lista)
    const copyListBtn = document.getElementById('copyListBtn');
    const sendToBasketBtn = document.getElementById('sendToBasketBtn');
    let continenteBasketAccess = null; // { uid, allowed } do utilizador verificado (null = por verificar)
    let basketDraft = {}; // itemId -> { checked, quantity }
    let basketSending = false;
    let basketResult = null; // resposta do último envio

    // === Init ===
    populateCategorySelects();
    initFirebase();
    bindEvents();

    function populateCategorySelects() {
        var html = CATEGORIES.map(function (c) {
            return '<option value="' + c.key + '">' + c.short + '</option>';
        }).join('');
        editItemCategoryEl.innerHTML = html;
        expenseCategoryEl.innerHTML = html;
    }

    // === Money helpers (store cents int, display EUR with comma) ===
    function parseAmountToCents(input) {
        if (!input) return NaN;
        var s = String(input).trim().replace(',', '.');
        if (!/^\d+(\.\d{1,2})?$/.test(s)) return NaN;
        var f = parseFloat(s);
        return Math.round(f * 100);
    }

    function formatCents(cents) {
        if (typeof cents !== 'number' || isNaN(cents)) return '0,00 €';
        var euros = Math.floor(Math.abs(cents) / 100);
        var rest = Math.abs(cents) % 100;
        var sign = cents < 0 ? '-' : '';
        return sign + euros + ',' + (rest < 10 ? '0' + rest : rest) + ' €';
    }

    function splitEqualCents(totalCents, n) {
        if (n <= 0) return [];
        var base = Math.floor(totalCents / n);
        var remainder = totalCents - base * n;
        var shares = [];
        for (var i = 0; i < n; i++) shares.push(base + (i < remainder ? 1 : 0));
        return shares;
    }

    function initFirebase() {
        firebase.initializeApp(FIREBASE_CONFIG);
        db = firebase.database();
        auth = firebase.auth();

        auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);

        // Defensive cleanup of legacy redirect flag from previous versions
        try { sessionStorage.removeItem('firebaseRedirectPending'); } catch (e) {}

        auth.onAuthStateChanged(function (user) {
            if (user) {
                currentUser = user;
                db.ref('config/geminiApiKey').once('value', function (snap) {
                    geminiApiKey = snap.val() || null;
                });
                saveUserProfile(user);
                showGroups();
            } else {
                currentUser = null;
                continenteBasketAccess = null;
                showScreen('login');
            }
        });

        initGoogleIdentityServices();
    }

    function initGoogleIdentityServices() {
        var attempts = 0;
        function tryInit() {
            if (typeof google === 'undefined' || !google.accounts || !google.accounts.oauth2) {
                if (++attempts > 50) {
                    console.warn('GIS failed to load after 5s');
                    return;
                }
                setTimeout(tryInit, 100);
                return;
            }
            gisTokenClient = google.accounts.oauth2.initTokenClient({
                client_id: GOOGLE_CLIENT_ID,
                scope: 'openid email profile',
                callback: handleGoogleTokenResponse,
                error_callback: function (err) {
                    console.error('GIS error:', err);
                    if (err && err.type !== 'popup_closed') {
                        showToast('Erro Google: ' + (err.message || err.type));
                    }
                }
            });
        }
        tryInit();
    }

    function triggerGoogleLogin() {
        if (!gisTokenClient) {
            showToast('A preparar Google, tenta de novo num instante');
            return;
        }
        gisTokenClient.requestAccessToken({ prompt: '' });
    }

    function handleGoogleTokenResponse(response) {
        if (!response || !response.access_token) {
            if (response && response.error) showToast('Erro: ' + response.error);
            return;
        }
        var credential = firebase.auth.GoogleAuthProvider.credential(null, response.access_token);
        showScreen('loading');
        auth.signInWithCredential(credential).catch(function (err) {
            console.error('signInWithCredential error:', err);
            showToast('Erro: ' + err.message);
            showScreen('login');
        });
    }

    function bindEvents() {
        googleLoginBtn.addEventListener('click', triggerGoogleLogin);
        document.getElementById('emailLoginBtn').addEventListener('click', handleEmailLogin);
        document.getElementById('emailRegisterBtn').addEventListener('click', handleEmailRegister);
        document.getElementById('forgotPasswordBtn').addEventListener('click', handleForgotPassword);
        document.getElementById('authPassword').addEventListener('keypress', function (e) {
            if (e.key === 'Enter') handleEmailLogin();
        });
        var openInSafariBtn = document.getElementById('openInSafariBtn');
        if (openInSafariBtn) {
            openInSafariBtn.addEventListener('click', function () {
                window.location.href = window.location.href;
            });
        }
        // Show in-app browser warning immediately on load if applicable
        if (isInAppBrowser()) {
            document.getElementById('inappWarning').style.display = '';
            googleLoginBtn.style.display = 'none';
        }
        logoutBtnGroups.addEventListener('click', function () {
            closeSheet(accountModal);
            handleLogout();
        });
        accountBtn.addEventListener('click', function () { openSheet(accountModal); });
        document.getElementById('openCreateBtn').addEventListener('click', function () {
            openSheet(createGroupModal, newGroupNameEl);
        });
        document.getElementById('openJoinBtn').addEventListener('click', function () {
            openSheet(joinGroupModal, joinCodeEl);
        });
        [createGroupModal, joinGroupModal, accountModal].forEach(function (modal) {
            modal.addEventListener('click', function (e) {
                if (e.target === modal || e.target.closest('[data-close]')) closeSheet(modal);
            });
        });
        createGroupBtn.addEventListener('click', handleCreateGroup);
        newGroupNameEl.addEventListener('keypress', function (e) {
            if (e.key === 'Enter') handleCreateGroup();
        });
        joinGroupBtn.addEventListener('click', handleJoinGroup);
        joinCodeEl.addEventListener('keypress', function (e) {
            if (e.key === 'Enter') handleJoinGroup();
        });
        backToGroupsBtn.addEventListener('click', function () {
            if (activeView === 'prices') {
                setView('list');
                return;
            }
            if (activeView !== 'home') {
                setView('home');
                return;
            }
            exitGroup();
        });
        document.getElementById('brandHomeBtn').addEventListener('click', exitGroup);
        document.getElementById('allGroupsLink').addEventListener('click', exitGroup);
        document.getElementById('listScreen').addEventListener('click', function (e) {
            var go = e.target.closest('[data-goto]');
            if (go) setView(go.getAttribute('data-goto'));
        });
        homeAddBtn.addEventListener('click', function () {
            setView('list');
            itemNameEl.focus();
        });
        openDistributeBtn.addEventListener('click', function () {
            if (currentRun) {
                if (confirm('Terminar a ida às compras para todos?')) handleEndRun();
            } else {
                openDistributeModal();
            }
        });
        listChipsEl.addEventListener('click', function (e) {
            var chip = e.target.closest('[data-filter]');
            if (!chip) return;
            listFilter = chip.getAttribute('data-filter');
            render();
        });
        checkedToggleBtn.addEventListener('click', function () {
            showChecked = !showChecked;
            render();
        });
        addItemBtn.addEventListener('click', function (e) {
            e.preventDefault();
            handleAddItem();
        });
        itemNameEl.addEventListener('keypress', function (e) {
            if (e.key === 'Enter') handleAddItem();
        });
        groupInfoBtn.addEventListener('click', showGroupInfo);
        closeModalBtn.addEventListener('click', hideGroupInfo);
        groupInfoModal.addEventListener('click', function (e) {
            if (e.target === groupInfoModal) hideGroupInfo();
        });
        copyCodeBtn.addEventListener('click', handleCopyCode);
        shareCodeBtn.addEventListener('click', handleShareCode);
        deleteGroupBtn.addEventListener('click', handleDeleteGroup);
        leaveGroupBtn.addEventListener('click', handleLeaveGroup);
        closeTransferAdminModalBtn.addEventListener('click', closeTransferAdminModal);
        transferAdminModal.addEventListener('click', function (e) {
            if (e.target === transferAdminModal) closeTransferAdminModal();
        });
        confirmTransferBtn.addEventListener('click', handleConfirmTransfer);
        clearCheckedBtn.addEventListener('click', handleClearChecked);
        closeEditModalBtn.addEventListener('click', closeEditModal);
        editItemModal.addEventListener('click', function (e) {
            if (e.target === editItemModal) closeEditModal();
        });
        saveEditBtn.addEventListener('click', handleSaveEdit);
        deleteItemBtn.addEventListener('click', function () {
            if (!editingItemId) return;
            deleteItem(editingItemId);
            closeEditModal();
        });
        editItemNameEl.addEventListener('keypress', function (e) {
            if (e.key === 'Enter') handleSaveEdit();
        });
        editItemQtyEl.addEventListener('keypress', function (e) {
            if (e.key === 'Enter') handleSaveEdit();
        });
        editItemUnitEl.addEventListener('keypress', function (e) {
            if (e.key === 'Enter') handleSaveEdit();
        });
        document.addEventListener('keydown', function (e) {
            if (e.key !== 'Escape') return;
            if (editItemModal.style.display !== 'none') closeEditModal();
            else if (distributeModal.style.display !== 'none') closeDistributeModal();
            else if (expenseModal.style.display !== 'none') closeExpenseModal();
            else if (settleModal.style.display !== 'none') closeSettleModal();
            else if (transferAdminModal.style.display !== 'none') closeTransferAdminModal();
            else if (groupInfoModal.style.display !== 'none') hideGroupInfo();
            else if (aiDrawerEl.style.display !== 'none') closeAiDrawer();
            else {
                [createGroupModal, joinGroupModal, accountModal, sendListModal, basketModal, storesModal].forEach(function (m) {
                    if (m.style.display !== 'none') closeSheet(m);
                });
            }
        });
        closeDistributeModalBtn.addEventListener('click', closeDistributeModal);
        distributeModal.addEventListener('click', function (e) {
            if (e.target === distributeModal) closeDistributeModal();
        });
        startRunBtn.addEventListener('click', handleStartRun);
        runBarEl.addEventListener('click', handleRunBarClick);
        homeRunBannerEl.addEventListener('click', handleRunBarClick);

        // Expenses events
        addExpenseBtn.addEventListener('click', function () { openExpenseModal(null); });
        closeExpenseModalBtn.addEventListener('click', closeExpenseModal);
        expenseModal.addEventListener('click', function (e) {
            if (e.target === expenseModal) closeExpenseModal();
        });
        saveExpenseBtn.addEventListener('click', handleSaveExpense);
        deleteExpenseBtn.addEventListener('click', handleDeleteExpense);
        expenseAmountEl.addEventListener('input', updateExpenseShareNote);
        expenseSelectAllBtn.addEventListener('click', function (e) {
            e.preventDefault();
            var memberUids = Object.keys(currentMembers);
            expenseParticipants = expenseParticipants.length === memberUids.length ? [] : memberUids.slice();
            renderExpenseParticipants();
            updateExpenseShareNote();
        });
        closeSettleModalBtn.addEventListener('click', closeSettleModal);
        settleModal.addEventListener('click', function (e) {
            if (e.target === settleModal) closeSettleModal();
        });
        confirmSettleBtn.addEventListener('click', handleConfirmSettle);

        // Price compare events
        openPricesBtn.addEventListener('click', openPricesView);
        priceSearchToggleBtn.addEventListener('click', function () {
            var open = !priceSearchRowEl.classList.contains('open');
            priceSearchRowEl.classList.toggle('open', open);
            priceSearchToggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
            if (open) priceSearchInputEl.focus();
            else if (priceSearchQuery !== null) closePriceSearch();
        });
        priceSearchBtn.addEventListener('click', handlePriceSearch);
        priceSearchInputEl.addEventListener('keypress', function (e) {
            if (e.key === 'Enter') handlePriceSearch();
        });
        storeChipsEl.addEventListener('click', function (e) {
            var btn = e.target.closest('[data-store]');
            if (btn) toggleGroupStore(btn.getAttribute('data-store'));
        });
        pricesContentEl.addEventListener('click', handlePricesContentClick);

        // Enviar lista / carrinho Continente
        document.getElementById('openSendListBtn').addEventListener('click', openSendList);
        document.getElementById('pricesSendBtn').addEventListener('click', openSendList);
        copyListBtn.addEventListener('click', handleCopyList);
        shareListBtn.addEventListener('click', handleShareList);
        sendToBasketBtn.addEventListener('click', openBasketReview);
        basketContentEl.addEventListener('click', handleBasketClick);
        basketContentEl.addEventListener('change', handleBasketDraftChange);
        [sendListModal, basketModal, storesModal].forEach(function (modal) {
            modal.addEventListener('click', function (e) {
                if (e.target === modal || e.target.closest('[data-close]')) closeSheet(modal);
            });
        });

        // AI events
        aiFabEl.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            openAiDrawer();
        });
        aiDrawerCloseBtn.addEventListener('click', closeAiDrawer);
        aiSendBtn.addEventListener('click', handleAiSend);
        aiInputEl.addEventListener('keypress', function (e) {
            if (e.key === 'Enter') handleAiSend();
        });
        document.addEventListener('click', function (e) {
            if (aiDrawerEl.style.display !== 'none' &&
                !aiDrawerEl.contains(e.target) &&
                e.target !== aiFabEl) {
                closeAiDrawer();
            }
        });
        document.querySelectorAll('.ai-quick-btn').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var prompt = btn.getAttribute('data-prompt');
                if (prompt) askGemini(prompt);
            });
        });
    }

    // === Auth ===
    function isInAppBrowser() {
        var ua = navigator.userAgent || '';
        return /FBAN|FBAV|Instagram|WhatsApp|MicroMessenger|Line\/|Twitter\/|Snapchat/i.test(ua);
    }

    function handleEmailLogin() {
        var email = document.getElementById('authEmail').value.trim();
        var password = document.getElementById('authPassword').value;
        if (!email || !password) {
            showToast('Preenche o email e a password');
            return;
        }
        showScreen('loading');
        auth.signInWithEmailAndPassword(email, password).catch(function (err) {
            showScreen('login');
            if (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
                showToast('Conta não encontrada. Cria uma conta primeiro.');
            } else if (err.code === 'auth/wrong-password') {
                showToast('Password incorrecta');
            } else if (err.code === 'auth/invalid-email') {
                showToast('Email inválido');
            } else if (err.code === 'auth/too-many-requests') {
                showToast('Demasiadas tentativas. Tenta mais tarde.');
            } else {
                showToast('Erro: ' + err.message);
            }
        });
    }

    function handleEmailRegister() {
        var name = document.getElementById('authName').value.trim();
        var email = document.getElementById('authEmail').value.trim();
        var password = document.getElementById('authPassword').value;
        if (!email || !password) {
            showToast('Preenche o email e a password');
            return;
        }
        if (password.length < 6) {
            showToast('A password tem de ter pelo menos 6 caracteres');
            return;
        }
        if (!name) {
            showToast('Preenche o nome para criar conta');
            return;
        }
        showScreen('loading');
        auth.createUserWithEmailAndPassword(email, password).then(function (result) {
            return result.user.updateProfile({ displayName: name });
        }).then(function () {
            // Profile updated, onAuthStateChanged will handle the rest
        }).catch(function (err) {
            showScreen('login');
            if (err.code === 'auth/email-already-in-use') {
                showToast('Este email já tem conta. Usa "Entrar".');
            } else if (err.code === 'auth/weak-password') {
                showToast('Password demasiado fraca (mín. 6 caracteres)');
            } else if (err.code === 'auth/invalid-email') {
                showToast('Email inválido');
            } else {
                showToast('Erro: ' + err.message);
            }
        });
    }

    function handleForgotPassword() {
        var email = document.getElementById('authEmail').value.trim();
        if (!email) {
            showToast('Escreve o teu email primeiro');
            return;
        }
        auth.sendPasswordResetEmail(email).then(function () {
            showToast('Email de recuperação enviado! Verifica a caixa de entrada.');
        }).catch(function (err) {
            if (err.code === 'auth/user-not-found') {
                showToast('Nenhuma conta com este email');
            } else if (err.code === 'auth/invalid-email') {
                showToast('Email inválido');
            } else {
                showToast('Erro: ' + err.message);
            }
        });
    }

    function handleLogout() {
        detachListeners();
        auth.signOut();
    }

    function saveUserProfile(user) {
        db.ref('users/' + user.uid).update({
            name: user.displayName || 'Utilizador',
            email: user.email || '',
            photoURL: user.photoURL || ''
        });
    }

    // === Navigation ===
    function showScreen(screen) {
        loadingScreen.style.display = 'none';
        loginScreen.style.display = 'none';
        groupsScreen.style.display = 'none';
        listScreen.style.display = 'none';

        switch (screen) {
            case 'loading': loadingScreen.style.display = ''; break;
            case 'login': loginScreen.style.display = ''; break;
            case 'groups': groupsScreen.style.display = ''; break;
            case 'list': listScreen.style.display = ''; break;
        }
    }

    // === Groups Screen ===
    var groupsRef = null;
    var groupsRenderToken = 0;

    function showGroups() {
        showScreen('groups');
        var first = (currentUser.displayName || '').trim().split(/\s+/)[0];
        userNameGroupsEl.textContent = first || 'olá';
        renderAccount();
        loadUserGroups();

        // Auto-fill code from URL param (e.g. ?code=ABC123)
        var params = new URLSearchParams(window.location.search);
        var codeParam = params.get('code');
        if (codeParam) {
            joinCodeEl.value = codeParam.toUpperCase();
            window.history.replaceState({}, '', window.location.pathname);
            openSheet(joinGroupModal, joinCodeEl);
        }
    }

    function renderAccount() {
        var name = currentUser.displayName || 'Utilizador';
        accountBtn.innerHTML = currentUser.photoURL
            ? '<img src="' + escapeHtml(currentUser.photoURL) + '" alt="">'
            : escapeHtml(initials(name));
        document.getElementById('accountName').textContent = name;
        document.getElementById('accountEmail').textContent = currentUser.email || '';
    }

    function loadUserGroups() {
        if (groupsRef) groupsRef.off();
        groupsRef = db.ref('users/' + currentUser.uid + '/groups');
        groupsRef.on('value', function (snap) {
            userGroups = snap.val() || {};
            renderGroups();
        });
    }

    function renderGroups() {
        var ids = Object.keys(userGroups);
        var token = ++groupsRenderToken;
        if (ids.length === 0) {
            groupsListEl.innerHTML = '<div class="groups-empty"><h3>Ainda não tens grupos</h3>' +
                '<p>Cria um grupo para as próximas férias ou entra num com o código que te enviaram.</p></div>';
            groupsListEl.appendChild(newGroupCard());
            updateGroupStats([]);
            return;
        }

        var results = {};
        var loaded = 0;
        ids.forEach(function (gid) {
            db.ref('groups/' + gid).once('value', function (snap) {
                loaded++;
                var g = snap.val();
                if (!g) {
                    // Group was deleted, clean up
                    db.ref('users/' + currentUser.uid + '/groups/' + gid).remove();
                } else {
                    results[gid] = g;
                }
                if (loaded === ids.length && token === groupsRenderToken) finalizeGroupsRender(results);
            });
        });
    }

    function summarizeGroup(g) {
        var items = g.items || {};
        var total = 0, pending = 0;
        Object.keys(items).forEach(function (id) {
            total++;
            if (!items[id].checked) pending++;
        });
        var balances = computeBalancesFrom(g.members || {}, g.expenses || {}, g.settlements || {});
        return { total: total, pending: pending, balance: balances[currentUser.uid] || 0 };
    }

    function finalizeGroupsRender(results) {
        var gids = Object.keys(results).sort(function (a, b) {
            return (results[b].createdAt || 0) - (results[a].createdAt || 0);
        });
        var summaries = [];
        groupsListEl.innerHTML = '';
        gids.forEach(function (gid, idx) {
            var g = results[gid];
            var sum = summarizeGroup(g);
            summaries.push(sum);
            var pct = sum.total ? Math.round((sum.total - sum.pending) / sum.total * 100) : 0;
            var itemsText = sum.pending
                ? sum.pending + ' por comprar'
                : (sum.total ? 'Tudo comprado' : 'Lista vazia');

            var card = document.createElement('button');
            card.className = 'group-card tone-' + (idx % 4);
            card.innerHTML =
                '<div class="group-card-top">' + avatarsHtml(g.members || {}, 4) +
                (g.master === currentUser.uid ? '<span class="group-badge">Admin</span>' : '') + '</div>' +
                '<span class="group-name">' + escapeHtml(g.name) + '</span>' +
                '<div class="group-card-foot">' +
                    '<div class="progress"><div class="progress-fill" style="width:' + pct + '%"></div></div>' +
                    '<div class="group-card-meta"><span>' + itemsText + '</span><strong>' + balancePhrase(sum.balance) + '</strong></div>' +
                '</div>';
            card.addEventListener('click', function () {
                openGroup(gid, g);
            });
            groupsListEl.appendChild(card);
        });
        groupsListEl.appendChild(newGroupCard());
        updateGroupStats(summaries);
    }

    // Só aparece no desktop (no telemóvel há o botão fixo em baixo)
    function newGroupCard() {
        var btn = document.createElement('button');
        btn.className = 'group-card group-card-new';
        btn.textContent = '+ Novo grupo';
        btn.addEventListener('click', function () { openSheet(createGroupModal, newGroupNameEl); });
        return btn;
    }

    function updateGroupStats(summaries) {
        var pending = 0, balance = 0;
        summaries.forEach(function (s) { pending += s.pending; balance += s.balance; });
        statsPendingValueEl.textContent = pending;
        statsBalanceValueEl.textContent = formatSignedCents(balance);
        statsBalanceValueEl.className = 'stat-value' + (balance < 0 ? ' negative' : (balance > 0 ? ' positive' : ''));
        statsBalanceLabelEl.textContent = balance < 0 ? 'deves no total' : (balance > 0 ? 'tens a receber' : 'o teu saldo');
    }

    function balancePhrase(cents) {
        if (cents < 0) return 'Deves ' + formatCents(-cents);
        if (cents > 0) return 'Recebes ' + formatCents(cents);
        return 'Contas certas';
    }

    function openSheet(modal, focusEl) {
        modal.style.display = 'flex';
        if (focusEl) setTimeout(function () { focusEl.focus(); }, 60);
    }

    function closeSheet(modal) {
        modal.style.display = 'none';
    }

    function handleCreateGroup() {
        var name = newGroupNameEl.value.trim();
        if (!name) {
            showToast('Dá um nome ao grupo');
            return;
        }

        var code = generateCode();
        var groupRef = db.ref('groups').push();
        var gid = groupRef.key;

        var groupData = {
            name: name,
            code: code,
            master: currentUser.uid,
            createdAt: firebase.database.ServerValue.TIMESTAMP,
            members: {}
        };
        groupData.members[currentUser.uid] = {
            name: currentUser.displayName || 'Utilizador',
            email: currentUser.email || '',
            photoURL: currentUser.photoURL || '',
            joinedAt: firebase.database.ServerValue.TIMESTAMP
        };

        var updates = {};
        updates['groups/' + gid] = groupData;
        updates['users/' + currentUser.uid + '/groups/' + gid] = true;
        updates['codes/' + code] = gid;

        db.ref().update(updates).then(function () {
            newGroupNameEl.value = '';
            closeSheet(createGroupModal);
            showToast('Grupo "' + name + '" criado. Código: ' + code);
        }).catch(function (err) {
            showToast('Erro: ' + err.message);
        });
    }

    function handleJoinGroup() {
        var code = joinCodeEl.value.trim().toUpperCase();
        if (!code || code.length < 4) {
            showToast('Introduz um código válido');
            return;
        }

        db.ref('codes/' + code).once('value', function (snap) {
            var gid = snap.val();
            if (!gid) {
                showToast('Código inválido');
                return;
            }

            // Try to join directly — if already a member, the write is harmless (idempotent)
            var updates = {};
            updates['groups/' + gid + '/members/' + currentUser.uid] = {
                name: currentUser.displayName || 'Utilizador',
                email: currentUser.email || '',
                photoURL: currentUser.photoURL || '',
                joinedAt: firebase.database.ServerValue.TIMESTAMP
            };
            updates['users/' + currentUser.uid + '/groups/' + gid] = true;

            db.ref().update(updates).then(function () {
                joinCodeEl.value = '';
                closeSheet(joinGroupModal);
                showToast('Entraste no grupo');
            }).catch(function (err) {
                showToast('Erro: ' + err.message);
            });
        });
    }

    function generateCode() {
        var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        var code = '';
        for (var i = 0; i < 6; i++) {
            code += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return code;
    }

    // === Shopping List Screen ===
    function openGroup(gid, groupData) {
        currentGroupId = gid;
        currentGroupName = groupData.name;
        currentItems = {};
        currentRun = null;
        currentMembers = {};
        currentExpenses = {};
        currentSettlements = {};
        groupPriceStores = {};
        priceResultsCache = {};
        priceSelections = {};
        priceExpandedItem = null;
        listFilter = 'all';
        showChecked = false;
        groupTitleEl.textContent = groupData.name;
        setView('home');
        showScreen('list');
        attachGroupListeners(gid);
    }

    function attachGroupListeners(gid) {
        detachListeners();
        attachListener(db.ref('groups/' + gid + '/items'), function (snap) {
            currentItems = snap.val() || {};
            render();
            maybeAutoEndRun();
        });
        attachListener(db.ref('groups/' + gid + '/shoppingRun'), function (snap) {
            var prevRun = currentRun;
            currentRun = snap.val() || null;
            if (!prevRun && currentRun) listFilter = userIsShopper() ? 'mine' : 'all';
            if (prevRun && !currentRun && listFilter === 'mine') listFilter = 'all';
            render();
            maybeAutoEndRun();
        });
        attachListener(db.ref('groups/' + gid + '/members'), function (snap) {
            currentMembers = snap.val() || {};
            render();
            renderExpensesView();
        });
        attachListener(db.ref('groups/' + gid + '/expenses'), function (snap) {
            currentExpenses = snap.val() || {};
            renderExpensesView();
        });
        attachListener(db.ref('groups/' + gid + '/settlements'), function (snap) {
            currentSettlements = snap.val() || {};
            renderExpensesView();
        });
        attachListener(db.ref('groups/' + gid + '/settings/priceStores'), function (snap) {
            groupPriceStores = snap.val() || {};
            renderStoreChips();
            renderPriceStrip();
            if (activeView === 'prices') renderPrices();
        });
    }

    function exitGroup() {
        detachListeners();
        currentGroupId = null;
        currentGroupName = null;
        closeAiDrawer();
        showGroups();
    }

    function setView(view) {
        if (['home', 'list', 'expenses', 'prices'].indexOf(view) === -1) return;
        activeView = view;
        var tabView = view === 'prices' ? 'list' : view;
        document.querySelectorAll('.view-tab').forEach(function (tab) {
            var on = tab.getAttribute('data-goto') === tabView;
            tab.classList.toggle('active', on);
            if (on) tab.setAttribute('aria-current', 'page'); else tab.removeAttribute('aria-current');
        });
        viewHomeEl.style.display = view === 'home' ? '' : 'none';
        viewListEl.style.display = view === 'list' ? '' : 'none';
        viewExpensesEl.style.display = view === 'expenses' ? '' : 'none';
        viewPricesEl.style.display = view === 'prices' ? '' : 'none';
        topBarTitleEl.textContent = view === 'home' ? '' : (currentGroupName || '');
        if (view !== 'list') closeAiDrawer();
        window.scrollTo(0, 0);
    }

    function attachListener(ref, cb) {
        var listener = ref.on('value', cb);
        listeners.push({ ref: ref, event: 'value', fn: listener });
    }

    function detachListeners() {
        listeners.forEach(function (l) {
            l.ref.off(l.event, l.fn);
        });
        listeners = [];
    }

    function getItemAssignee(item) {
        if (!currentRun || !currentRun.assignments) return null;
        var catKey = getCategory(item.category).key;
        return currentRun.assignments[catKey] || null;
    }

    function getMemberName(uid) {
        var m = currentMembers[uid];
        return m ? m.name : 'Alguém';
    }

    function userIsShopper() {
        if (!currentRun || !currentRun.assignments) return false;
        var keys = Object.keys(currentRun.assignments);
        for (var i = 0; i < keys.length; i++) {
            if (currentRun.assignments[keys[i]] === currentUser.uid) return true;
        }
        return false;
    }

    function render() {
        var pending = [];
        var checked = [];

        Object.keys(currentItems).forEach(function (id) {
            var item = currentItems[id];
            item._id = id;
            if (item.checked) {
                checked.push(item);
            } else {
                pending.push(item);
            }
        });

        // Pendentes agrupados pela ordem das categorias (corredores), depois por nome
        pending.sort(function (a, b) {
            var ca = CATEGORY_ORDER[getCategory(a.category).key];
            var cb = CATEGORY_ORDER[getCategory(b.category).key];
            if (ca !== cb) return ca - cb;
            return String(a.name || '').localeCompare(String(b.name || ''), 'pt');
        });
        checked.sort(function (a, b) { return (b.checkedAt || 0) - (a.checkedAt || 0); });

        renderRunBar(pending);
        renderHome();

        // Filtros (chips)
        var catCounts = {};
        pending.forEach(function (it) {
            var k = getCategory(it.category).key;
            catCounts[k] = (catCounts[k] || 0) + 1;
        });
        var mineCount = pending.filter(function (it) { return getItemAssignee(it) === currentUser.uid; }).length;
        if (listFilter === 'mine' && !currentRun) listFilter = 'all';
        if (listFilter !== 'all' && listFilter !== 'mine' && !catCounts[listFilter]) listFilter = 'all';

        var chips = [{ key: 'all', label: 'Tudo', count: pending.length }];
        if (currentRun) chips.push({ key: 'mine', label: 'A minha parte', count: mineCount });
        CATEGORIES.forEach(function (c) {
            if (catCounts[c.key]) chips.push({ key: c.key, label: c.short, count: catCounts[c.key] });
        });
        listChipsEl.style.display = pending.length ? '' : 'none';
        listChipsEl.innerHTML = chips.map(function (c) {
            return '<button class="chip' + (listFilter === c.key ? ' active' : '') + '" data-filter="' + c.key + '">' +
                escapeHtml(c.label) + ' <span class="chip-count">' + c.count + '</span></button>';
        }).join('');

        var pendingFiltered = pending.filter(function (it) {
            if (listFilter === 'all') return true;
            if (listFilter === 'mine') return getItemAssignee(it) === currentUser.uid;
            return getCategory(it.category).key === listFilter;
        });

        // Progresso
        var total = pending.length + checked.length;
        if (total) {
            var pct = Math.round(checked.length / total * 100);
            listProgressEl.style.display = '';
            listProgressEl.innerHTML = '<div class="progress"><div class="progress-fill" style="width:' + pct + '%"></div></div>' +
                '<span>' + checked.length + ' de ' + total + ' comprados</span>';
        } else {
            listProgressEl.style.display = 'none';
            listProgressEl.innerHTML = '';
        }

        pendingItemsEl.innerHTML = '';
        if (pendingFiltered.length === 0) {
            var emptyTitle, emptyText;
            if (listFilter === 'mine') {
                emptyTitle = 'Já tens tudo';
                emptyText = 'Não falta nada da tua parte.';
            } else if (checked.length) {
                emptyTitle = 'Está tudo comprado';
                emptyText = 'Se faltar alguma coisa, escreve-a em baixo.';
            } else {
                emptyTitle = 'A lista está vazia';
                emptyText = 'Escreve em baixo o que é preciso, por exemplo "2 kg arroz", ou pede sugestões ao assistente.';
            }
            pendingItemsEl.innerHTML = '<div class="empty-state"><strong>' + emptyTitle + '</strong><p>' + escapeHtml(emptyText) + '</p></div>';
        }
        pendingFiltered.forEach(function (item) {
            pendingItemsEl.appendChild(createItemCard(item, false));
        });

        checkedHeadEl.style.display = checked.length ? '' : 'none';
        checkedCountEl.textContent = checked.length;
        checkedToggleBtn.setAttribute('aria-expanded', showChecked ? 'true' : 'false');
        clearCheckedBtn.style.display = showChecked && checked.length > 0 ? '' : 'none';
        checkedItemsEl.style.display = showChecked && checked.length ? '' : 'none';
        renderPriceStrip();
        if (pricesVisible() && priceSearchQuery === null) {
            renderPrices();
            loadListPrices();
        }

        checkedItemsEl.innerHTML = '';
        if (showChecked) {
            checked.forEach(function (item) {
                checkedItemsEl.appendChild(createItemCard(item, true));
            });
        }
    }

    function createItemCard(item, isChecked) {
        var card = document.createElement('div');
        var cat = getCategory(item.category);
        var assigneeUid = getItemAssignee(item);
        var isMine = !isChecked && currentRun && assigneeUid === currentUser.uid;
        var isOthers = !isChecked && currentRun && assigneeUid && assigneeUid !== currentUser.uid;

        card.className = 'item-card' + (isChecked ? ' checked' : '') + (isOthers ? ' not-mine' : '') + (isMine ? ' mine' : '');

        var qtyText = item.quantity ? item.quantity + (item.unit ? ' ' + item.unit : '') : '';
        var who;
        if (isChecked) {
            who = 'comprado por ' + (shortName(item.checkedByName) || 'alguém');
        } else if (isMine) {
            who = 'é contigo';
        } else if (isOthers) {
            who = 'compra: ' + shortName(getMemberName(assigneeUid));
        } else {
            who = shortName(item.addedByName) || 'Alguém';
        }
        var metaText = qtyText ? qtyText + ' · ' + who : who;
        if (item.continenteSentAt && !isChecked) metaText += ' · no carrinho Continente';

        card.innerHTML =
            '<button class="item-main" title="Editar">' + categoryIcon(cat.key) +
                '<span class="item-details">' +
                    '<span class="item-name">' + escapeHtml(item.name) + '</span>' +
                    '<span class="item-meta' + (isMine ? ' mine-note' : '') + '">' + escapeHtml(metaText) + '</span>' +
                '</span>' +
            '</button>' +
            '<button class="item-check' + (isChecked ? ' is-checked' : '') + '" aria-label="' +
                escapeHtml((isChecked ? 'Desmarcar ' : 'Marcar como comprado: ') + item.name) + '">' +
                '<span class="ring">' + (isChecked ? ICON_CHECK : '') + '</span>' +
            '</button>';

        card.querySelector('.item-check').addEventListener('click', function () {
            toggleItemCheck(item._id, !isChecked);
        });

        card.querySelector('.item-main').addEventListener('click', function () {
            openEditModal(item);
        });

        return card;
    }

    function categoryIcon(key) {
        return '<span class="item-icon cat-' + key + '" aria-hidden="true">' +
            '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
            (CATEGORY_ICONS[key] || CATEGORY_ICONS.outros) + '</svg></span>';
    }

    // "2 kg arroz" -> { quantity: 2, unit: 'kg', name: 'arroz' }
    function parseItemInput(text) {
        var m = text.match(/^(\d{1,4})\s*(kg|g|gr|l|lt|ml|cl|un|unid|pacotes?|pct|latas?|garrafas?|caixas?|sacos?|d[uú]zias?|embalagens?|frascos?|rolos?)?\.?\s+(.+)$/i);
        if (!m) return { name: text, quantity: 1, unit: '' };
        var unit = (m[2] || '').toLowerCase();
        if (unit === 'l' || unit === 'lt') unit = 'L';
        return { name: m[3].trim(), quantity: Math.max(1, parseInt(m[1], 10)), unit: unit };
    }

    function guessCategory(name) {
        var text = ' ' + normalizeSearchText(name) + ' ';
        for (var i = 0; i < CATEGORY_KEYWORDS.length; i++) {
            var group = CATEGORY_KEYWORDS[i];
            for (var j = 0; j < group.words.length; j++) {
                var re = new RegExp(' ' + group.words[j] + '(s|es)? ');
                if (re.test(text)) return group.key;
            }
        }
        return 'outros';
    }

    function handleAddItem() {
        var raw = itemNameEl.value.trim();
        if (!raw) {
            showToast('Escreve o nome do artigo');
            itemNameEl.focus();
            return;
        }

        var parsed = parseItemInput(raw);
        var name = parsed.name.charAt(0).toUpperCase() + parsed.name.slice(1);
        var category = guessCategory(name);

        var itemData = {
            name: name,
            quantity: parsed.quantity,
            unit: parsed.unit,
            category: category,
            addedBy: currentUser.uid,
            addedByName: currentUser.displayName || 'Utilizador',
            addedAt: firebase.database.ServerValue.TIMESTAMP,
            checked: false,
            checkedBy: null,
            checkedAt: null
        };

        db.ref('groups/' + currentGroupId + '/items').push(itemData).then(function () {
            itemNameEl.value = '';
            if (listFilter !== 'all' && listFilter !== 'mine' && listFilter !== category) listFilter = 'all';
            itemNameEl.focus();
            showToast(name + ' · ' + getCategory(category).short);
        }).catch(function (err) {
            showToast('Erro: ' + err.message);
        });
    }

    function toggleItemCheck(itemId, checked) {
        var updates = {
            checked: checked,
            checkedBy: checked ? currentUser.uid : null,
            checkedByName: checked ? (currentUser.displayName || 'Utilizador') : null,
            checkedAt: checked ? firebase.database.ServerValue.TIMESTAMP : null
        };
        db.ref('groups/' + currentGroupId + '/items/' + itemId).update(updates);
    }

    function deleteItem(itemId) {
        db.ref('groups/' + currentGroupId + '/items/' + itemId).remove();
    }

    function openEditModal(item) {
        editingItemId = item._id;
        editItemNameEl.value = item.name || '';
        editItemQtyEl.value = item.quantity || 1;
        editItemUnitEl.value = item.unit || '';
        editItemCategoryEl.value = getCategory(item.category).key;
        editItemModal.style.display = 'flex';
        setTimeout(function () { editItemNameEl.focus(); editItemNameEl.select(); }, 50);
    }

    function closeEditModal() {
        editItemModal.style.display = 'none';
        editingItemId = null;
    }

    function handleSaveEdit() {
        if (!editingItemId || !currentGroupId) return;

        var name = editItemNameEl.value.trim();
        if (!name) {
            showToast('Escreve o nome do artigo');
            editItemNameEl.focus();
            return;
        }

        var qty = Math.max(1, parseInt(editItemQtyEl.value) || 1);
        var unit = editItemUnitEl.value.trim() || '';
        var itemId = editingItemId;
        var ref = db.ref('groups/' + currentGroupId + '/items/' + itemId);

        ref.once('value').then(function (snap) {
            if (!snap.exists()) {
                showToast('Este artigo já não existe');
                closeEditModal();
                return;
            }
            return ref.update({
                name: name,
                quantity: qty,
                unit: unit,
                category: editItemCategoryEl.value || 'outros',
                editedBy: currentUser.uid,
                editedByName: currentUser.displayName || 'Utilizador',
                editedAt: firebase.database.ServerValue.TIMESTAMP
            }).then(function () {
                closeEditModal();
            });
        }).catch(function (err) {
            showToast('Erro: ' + err.message);
        });
    }

    function handleClearChecked() {
        if (!confirm('Limpar todos os itens comprados?')) return;
        db.ref('groups/' + currentGroupId + '/items').once('value', function (snap) {
            var items = snap.val() || {};
            var updates = {};
            Object.keys(items).forEach(function (id) {
                if (items[id].checked) {
                    updates[id] = null;
                }
            });
            if (Object.keys(updates).length > 0) {
                db.ref('groups/' + currentGroupId + '/items').update(updates);
                showToast('Comprados limpos');
            }
        });
    }

    // === Shopping Run ===
    function renderRunBar(pendingItems) {
        openDistributeBtn.textContent = currentRun ? 'Terminar compras' : 'Dividir compras';
        if (!currentRun) {
            runBarEl.innerHTML = '';
            homeRunBannerEl.innerHTML = '';
            return;
        }
        var mineCount = pendingItems.filter(function (it) { return getItemAssignee(it) === currentUser.uid; }).length;
        var who = shortName(currentRun.startedByName) || 'Alguém';
        var detail = userIsShopper()
            ? (mineCount ? mineCount + ' para ti' : 'a tua parte está feita')
            : 'iniciadas por ' + who;
        var html = '<div class="run-banner">' +
            '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h2l2.4 11h10.2L20 8H6.2"/><circle cx="9" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/></svg>' +
            '<span><strong>Compras em curso</strong> · ' + escapeHtml(detail) + '</span>' +
            '<button class="btn-link" data-action="end-run">Terminar</button>' +
            '</div>';
        runBarEl.innerHTML = html;
        homeRunBannerEl.innerHTML = html;
    }

    function handleRunBarClick(e) {
        var el = e.target.closest('[data-action]');
        if (!el) return;
        var action = el.getAttribute('data-action');
        if (action === 'open-distribute') openDistributeModal();
        else if (action === 'end-run') {
            if (confirm('Terminar a ida às compras para todos?')) handleEndRun();
        }
    }

    function openDistributeModal() {
        // Default shoppers: current user only
        distributeShoppers = [currentUser.uid];
        distributeAssignments = {};
        autoDistribute();
        renderDistributeModal();
        distributeModal.style.display = 'flex';
    }

    function closeDistributeModal() {
        distributeModal.style.display = 'none';
    }

    function autoDistribute() {
        // Categories with pending items
        var pendingItems = Object.keys(currentItems)
            .map(function (id) { return currentItems[id]; })
            .filter(function (it) { return !it.checked; });
        var cats = {};
        pendingItems.forEach(function (it) {
            var k = getCategory(it.category).key;
            cats[k] = true;
        });
        var catKeys = CATEGORIES.map(function (c) { return c.key; }).filter(function (k) { return cats[k]; });
        distributeAssignments = {};
        if (distributeShoppers.length === 0 || catKeys.length === 0) return;
        catKeys.forEach(function (k, i) {
            distributeAssignments[k] = distributeShoppers[i % distributeShoppers.length];
        });
    }

    function renderDistributeModal() {
        // Quem vai às compras (membros do grupo)
        var memberHtml = Object.keys(currentMembers).map(function (uid) {
            var m = currentMembers[uid];
            var checked = distributeShoppers.indexOf(uid) !== -1;
            var name = uid === currentUser.uid ? 'Tu' : (shortName(m.name) || 'Utilizador');
            return '<label class="shopper-row' + (checked ? ' checked' : '') + '">' +
                '<input type="checkbox" data-uid="' + uid + '" ' + (checked ? 'checked' : '') + '>' +
                '<span>' + escapeHtml(name) + '</span>' +
                '</label>';
        }).join('');
        shoppersListEl.innerHTML = memberHtml || '<p class="info-note">Sem membros no grupo.</p>';

        shoppersListEl.querySelectorAll('input[type=checkbox]').forEach(function (cb) {
            cb.addEventListener('change', function () {
                var uid = cb.getAttribute('data-uid');
                if (cb.checked) {
                    if (distributeShoppers.indexOf(uid) === -1) distributeShoppers.push(uid);
                } else {
                    distributeShoppers = distributeShoppers.filter(function (u) { return u !== uid; });
                }
                autoDistribute();
                renderDistributeModal();
            });
        });

        // Categorias com artigos por comprar
        var catCounts = {};
        Object.keys(currentItems).forEach(function (id) {
            var it = currentItems[id];
            if (it.checked) return;
            var k = getCategory(it.category).key;
            catCounts[k] = (catCounts[k] || 0) + 1;
        });

        if (Object.keys(catCounts).length === 0) {
            assignmentsListEl.innerHTML = '<div class="empty-state"><strong>Não há nada por comprar</strong><p>Adiciona artigos à lista antes de dividir as compras.</p></div>';
            startRunBtn.disabled = true;
            return;
        }
        if (distributeShoppers.length === 0) {
            assignmentsListEl.innerHTML = '<p class="info-note">Escolhe pelo menos uma pessoa.</p>';
            startRunBtn.disabled = true;
            return;
        }
        startRunBtn.disabled = false;

        assignmentsListEl.innerHTML = distributeShoppers.map(function (uid, i) {
            var name = uid === currentUser.uid ? 'Tu' : (shortName(getMemberName(uid)) || 'Utilizador');
            var cats = CATEGORIES.filter(function (c) { return catCounts[c.key] && distributeAssignments[c.key] === uid; });
            var count = cats.reduce(function (acc, c) { return acc + catCounts[c.key]; }, 0);
            var chips = cats.map(function (c) {
                return '<button class="assignment-chip" data-cat="' + c.key + '">' + escapeHtml(c.short) + ' · ' + catCounts[c.key] + '</button>';
            }).join('');
            return '<div class="assign-card tone-' + (i % 4) + '">' +
                '<div class="assign-card-head"><strong>' + escapeHtml(name) + '</strong>' +
                '<span>' + count + (count === 1 ? ' artigo' : ' artigos') + '</span></div>' +
                (chips ? '<div class="assign-chips">' + chips + '</div>' : '<p class="assign-empty">Nada atribuído</p>') +
                '</div>';
        }).join('');

        assignmentsListEl.querySelectorAll('.assignment-chip').forEach(function (btn) {
            btn.addEventListener('click', function () {
                if (distributeShoppers.length < 2) return;
                var cat = btn.getAttribute('data-cat');
                var current = distributeAssignments[cat];
                var idx = distributeShoppers.indexOf(current);
                var next = distributeShoppers[(idx + 1) % distributeShoppers.length];
                distributeAssignments[cat] = next;
                renderDistributeModal();
            });
        });
    }

    function handleStartRun() {
        if (distributeShoppers.length === 0) {
            showToast('Escolhe pelo menos uma pessoa');
            return;
        }
        if (Object.keys(distributeAssignments).length === 0) {
            showToast('Sem categorias para distribuir');
            return;
        }
        var run = {
            startedAt: firebase.database.ServerValue.TIMESTAMP,
            startedBy: currentUser.uid,
            startedByName: currentUser.displayName || 'Utilizador',
            assignments: distributeAssignments
        };
        db.ref('groups/' + currentGroupId + '/shoppingRun').set(run).then(function () {
            closeDistributeModal();
            listFilter = userIsShopper() ? 'mine' : 'all';
            setView('list');
            showToast('Bora às compras!');
        }).catch(function (err) {
            showToast('Erro: ' + err.message);
        });
    }

    function handleEndRun() {
        db.ref('groups/' + currentGroupId + '/shoppingRun').remove();
    }

    function maybeAutoEndRun() {
        if (!currentRun) return;
        var pendingForRun = Object.keys(currentItems)
            .map(function (id) { return currentItems[id]; })
            .filter(function (it) { return !it.checked && getItemAssignee(it); });
        if (pendingForRun.length === 0) {
            db.ref('groups/' + currentGroupId + '/shoppingRun').remove();
            showToast('Compras concluídas');
        }
    }

    // === Expenses ===
    function renderExpensesView() {
        renderBalanceSummary();
        renderPeopleBalances();
        renderExpenseList();
        renderHome();
    }

    function activeExpenses() {
        return Object.keys(currentExpenses)
            .map(function (id) { var e = currentExpenses[id]; e._id = id; return e; })
            .filter(function (e) { return !e.deleted; });
    }

    function activeSettlements() {
        return Object.keys(currentSettlements)
            .map(function (id) { var s = currentSettlements[id]; s._id = id; return s; })
            .filter(function (s) { return !s.deleted; });
    }

    function computeBalances() {
        return computeBalancesFrom(currentMembers, currentExpenses, currentSettlements);
    }

    // balances[uid] = cents (positive = group owes user, negative = user owes group)
    function computeBalancesFrom(members, expenses, settlements) {
        var bal = {};
        Object.keys(members || {}).forEach(function (uid) { bal[uid] = 0; });
        Object.keys(expenses || {}).forEach(function (id) {
            var e = expenses[id];
            if (!e || e.deleted) return;
            var participants = e.participants || [];
            if (participants.length === 0 || !e.paidBy || typeof e.amountCents !== 'number') return;
            var shares = splitEqualCents(e.amountCents, participants.length);
            // payer is credited the full amount, then debited their share if they participated
            if (bal[e.paidBy] === undefined) bal[e.paidBy] = 0;
            bal[e.paidBy] += e.amountCents;
            participants.forEach(function (uid, i) {
                if (bal[uid] === undefined) bal[uid] = 0;
                bal[uid] -= shares[i];
            });
        });
        Object.keys(settlements || {}).forEach(function (id) {
            var s = settlements[id];
            if (!s || s.deleted || typeof s.amountCents !== 'number') return;
            if (bal[s.fromUid] === undefined) bal[s.fromUid] = 0;
            if (bal[s.toUid] === undefined) bal[s.toUid] = 0;
            // fromUid pays toUid → from increases (paid off debt), to decreases (received payment)
            bal[s.fromUid] += s.amountCents;
            bal[s.toUid]   -= s.amountCents;
        });
        return bal;
    }

    function simplifyDebts(balances) {
        // Greedy matcher: largest creditor paired with largest debtor.
        var creditors = [];
        var debtors = [];
        Object.keys(balances).forEach(function (uid) {
            var v = balances[uid];
            if (v > 0) creditors.push({ uid: uid, amt: v });
            else if (v < 0) debtors.push({ uid: uid, amt: -v });
        });
        creditors.sort(function (a, b) { return b.amt - a.amt; });
        debtors.sort(function (a, b) { return b.amt - a.amt; });
        var transfers = [];
        var i = 0, j = 0;
        while (i < debtors.length && j < creditors.length) {
            var pay = Math.min(debtors[i].amt, creditors[j].amt);
            if (pay > 0) transfers.push({ fromUid: debtors[i].uid, toUid: creditors[j].uid, amountCents: pay });
            debtors[i].amt -= pay;
            creditors[j].amt -= pay;
            if (debtors[i].amt === 0) i++;
            if (creditors[j].amt === 0) j++;
        }
        return transfers;
    }

    function myTransfers() {
        return simplifyDebts(computeBalances()).filter(function (t) {
            return t.fromUid === currentUser.uid || t.toUid === currentUser.uid;
        });
    }

    function settleButtonAttrs(t) {
        return ' data-from="' + t.fromUid + '" data-to="' + t.toUid + '" data-cents="' + t.amountCents + '"';
    }

    function renderBalanceSummary() {
        var hasAny = activeExpenses().length > 0 || activeSettlements().length > 0;

        if (!hasAny) {
            balanceSummaryEl.innerHTML = '<div class="empty-state" style="margin-top:14px"><strong>Ainda não há despesas</strong>' +
                '<p>Regista o que cada um paga e a app faz as contas de quem deve a quem.</p></div>';
            return;
        }

        var transfers = myTransfers();
        var html;
        if (!transfers.length) {
            html = '<div class="balance-hero zero">' +
                '<div class="balance-label">O teu saldo</div>' +
                '<div class="balance-value">Contas certas</div>' +
                '</div>';
        } else {
            var t = transfers[0];
            var iOwe = t.fromUid === currentUser.uid;
            var other = shortName(getMemberName(iOwe ? t.toUid : t.fromUid));
            html = '<div class="balance-hero' + (iOwe ? '' : ' owed') + '">' +
                '<div class="balance-label">' + (iOwe ? 'Deves a ' + escapeHtml(other) : escapeHtml(other) + ' deve-te') + '</div>' +
                '<div class="balance-value">' + formatCents(t.amountCents) + '</div>' +
                '<button class="btn-on-hero btn-settle"' + settleButtonAttrs(t) + '>' + (iOwe ? 'Já paguei' : 'Recebi') + '</button>' +
                '</div>';
            var rest = transfers.slice(1).map(function (tr) {
                var owe = tr.fromUid === currentUser.uid;
                var name = escapeHtml(shortName(getMemberName(owe ? tr.toUid : tr.fromUid)));
                return '<div class="balance-line">' +
                    '<span>' + (owe ? 'Deves <strong>' + formatCents(tr.amountCents) + '</strong> a ' + name
                                    : name + ' deve-te <strong>' + formatCents(tr.amountCents) + '</strong>') + '</span>' +
                    '<button class="btn-link btn-settle"' + settleButtonAttrs(tr) + '>' + (owe ? 'Já paguei' : 'Recebi') + '</button>' +
                    '</div>';
            }).join('');
            if (rest) html += '<div class="balance-transfers">' + rest + '</div>';
        }
        balanceSummaryEl.innerHTML = html;

        balanceSummaryEl.querySelectorAll('.btn-settle').forEach(function (btn) {
            btn.addEventListener('click', function () {
                openSettleModal({
                    fromUid: btn.getAttribute('data-from'),
                    toUid: btn.getAttribute('data-to'),
                    suggestedCents: parseInt(btn.getAttribute('data-cents'), 10) || 0
                });
            });
        });
    }

    function renderPeopleBalances() {
        var hasAny = activeExpenses().length > 0 || activeSettlements().length > 0;
        peopleSectionEl.style.display = hasAny ? '' : 'none';
        if (!hasAny) return;
        peopleBalancesEl.innerHTML = peopleHtml();
    }

    function peopleHtml() {
        var balances = computeBalances();
        var uids = Object.keys(currentMembers);
        return uids.map(function (uid, i) {
            var v = balances[uid] || 0;
            var isMe = uid === currentUser.uid;
            var name = isMe ? 'Tu' : ((getMemberName(uid) || '').split(/\s+/)[0] || 'Alguém');
            var cls = v > 0 ? 'positive' : (v < 0 ? 'negative' : 'zero');
            return '<div class="person-tile">' + avatarHtml(uid, currentMembers[uid], i) +
                '<span class="person-name">' + escapeHtml(name) + '</span>' +
                '<span class="person-amount ' + cls + '">' + formatSignedCents(v).replace(' €', '') + '</span>' +
                '</div>';
        }).join('');
    }

    function renderExpenseList() {
        var list = activeExpenses().sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
        expensesCountEl.textContent = list.length ? formatCents(list.reduce(function (acc, e) { return acc + (e.amountCents || 0); }, 0)) : '';
        expensesListEl.innerHTML = '';
        list.forEach(function (e) {
            expensesListEl.appendChild(createExpenseCard(e));
        });
    }

    function createExpenseCard(e) {
        var card = document.createElement('button');
        card.className = 'expense-card';
        var participants = e.participants || [];
        var youParticipate = participants.indexOf(currentUser.uid) !== -1;
        var youPaid = e.paidBy === currentUser.uid;
        var shares = splitEqualCents(e.amountCents || 0, participants.length || 1);
        var yourShare = 0;
        if (youParticipate) {
            var idx = participants.indexOf(currentUser.uid);
            yourShare = shares[idx];
        }
        var youDelta = (youPaid ? (e.amountCents || 0) : 0) - yourShare;

        var deltaHtml;
        if (youDelta > 0) deltaHtml = '<span class="expense-delta positive">recebes ' + formatCents(youDelta) + '</span>';
        else if (youDelta < 0) deltaHtml = '<span class="expense-delta negative">a tua parte ' + formatCents(-youDelta) + '</span>';
        else deltaHtml = '<span class="expense-delta zero">não entras</span>';

        var payerName = youPaid ? 'Tu pagaste' : (shortName(getMemberName(e.paidBy)) || 'Alguém') + ' pagou';
        var participantsHtml = participants.map(function (uid) { return shortName(getMemberName(uid)); }).join(', ');

        card.innerHTML =
            '<div class="expense-details">' +
                '<div class="expense-desc">' + escapeHtml(e.description || '(sem descrição)') + '</div>' +
                '<div class="expense-meta">' + escapeHtml(payerName) + (e.createdAt ? ' · ' + dayLabel(e.createdAt) : '') +
                    ' · ' + participants.length + (participants.length === 1 ? ' pessoa' : ' pessoas') +
                '</div>' +
            '</div>' +
            '<div class="expense-side"><span class="expense-amount">' + formatCents(e.amountCents || 0) + '</span>' + deltaHtml + '</div>';

        card.title = 'Dividido entre: ' + participantsHtml;
        card.addEventListener('click', function () { openExpenseModal(e); });
        return card;
    }

    // === Group home (painel) ===
    function renderHome() {
        if (!currentGroupId || !currentUser) return;
        var uids = Object.keys(currentMembers);
        homeAvatarsEl.innerHTML = avatarsHtml(currentMembers, 5, true);
        homeMembersTextEl.textContent = uids.length + (uids.length === 1 ? ' pessoa' : ' pessoas');

        // Por comprar
        var pending = [];
        var total = 0;
        Object.keys(currentItems).forEach(function (id) {
            var it = currentItems[id];
            it._id = id;
            total++;
            if (!it.checked) pending.push(it);
        });
        pending.sort(function (a, b) {
            var ca = CATEGORY_ORDER[getCategory(a.category).key];
            var cb = CATEGORY_ORDER[getCategory(b.category).key];
            if (ca !== cb) return ca - cb;
            return String(a.name || '').localeCompare(String(b.name || ''), 'pt');
        });
        var pct = total ? Math.round((total - pending.length) / total * 100) : 0;
        statPendingEl.innerHTML =
            '<span class="stat-tile-label">Por comprar</span>' +
            '<span class="stat-tile-value">' + pending.length + '</span>' +
            '<div class="progress"><div class="progress-fill" style="width:' + pct + '%"></div></div>';

        // Saldo
        var hasExpenses = activeExpenses().length > 0 || activeSettlements().length > 0;
        var transfers = hasExpenses ? myTransfers() : [];
        var myBalance = hasExpenses ? (computeBalances()[currentUser.uid] || 0) : 0;
        var label, value, foot, tone;
        if (!hasExpenses) {
            tone = 'plain'; label = 'Despesas'; value = '0,00 €'; foot = 'Registar a primeira →';
        } else if (myBalance < 0) {
            tone = 'coral';
            label = transfers.length === 1 ? 'Deves a ' + escapeHtml(shortName(getMemberName(transfers[0].toUid))) : 'Deves no total';
            value = formatCents(-myBalance); foot = 'Acertar →';
        } else if (myBalance > 0) {
            tone = 'plain';
            label = 'Tens a receber'; value = '<span class="positive">' + formatCents(myBalance) + '</span>'; foot = 'Ver quem deve →';
        } else {
            tone = 'plain'; label = 'O teu saldo'; value = 'Em dia'; foot = 'Ver despesas →';
        }
        statBalanceEl.className = 'stat-tile ' + tone;
        statBalanceEl.innerHTML =
            '<span class="stat-tile-label">' + label + '</span>' +
            '<span class="stat-tile-value">' + value + '</span>' +
            '<span class="stat-tile-foot">' + foot + '</span>';

        // Artigos em destaque
        var mine = currentRun && userIsShopper();
        var shown = mine
            ? pending.filter(function (it) { return getItemAssignee(it) === currentUser.uid; })
            : pending;
        homeItemsTitleEl.textContent = mine ? 'A tua parte' : 'Por comprar';
        homeItemsEl.innerHTML = '';
        if (!shown.length) {
            homeItemsEl.innerHTML = '<div class="empty-state"><strong>' + (mine ? 'A tua parte está feita' : (total ? 'Está tudo comprado' : 'A lista está vazia')) + '</strong>' +
                '<p>' + (mine ? 'Boa! Já podes terminar as compras.' : 'Usa "+ Adicionar" para pôr o que falta.') + '</p></div>';
        }
        shown.slice(0, 4).forEach(function (it) {
            homeItemsEl.appendChild(createItemCard(it, false));
        });

        // Quem deve a quem e saldo de cada um (colunas do desktop)
        homeTransfersEl.innerHTML = transfers.map(function (t) {
            var owe = t.fromUid === currentUser.uid;
            var name = escapeHtml(shortName(getMemberName(owe ? t.toUid : t.fromUid)));
            return '<div class="balance-line">' +
                '<span>' + (owe ? 'Deves <strong>' + formatCents(t.amountCents) + '</strong> a ' + name
                                : name + ' deve-te <strong>' + formatCents(t.amountCents) + '</strong>') + '</span>' +
                '<button class="btn-link btn-settle"' + settleButtonAttrs(t) + '>' + (owe ? 'Já paguei' : 'Recebi') + '</button>' +
                '</div>';
        }).join('');
        homeTransfersEl.querySelectorAll('.btn-settle').forEach(function (btn) {
            btn.addEventListener('click', function () {
                openSettleModal({
                    fromUid: btn.getAttribute('data-from'),
                    toUid: btn.getAttribute('data-to'),
                    suggestedCents: parseInt(btn.getAttribute('data-cents'), 10) || 0
                });
            });
        });
        homePeopleEl.innerHTML = hasExpenses ? peopleHtml() : '';

        // Despesas recentes (no telemóvel só se vê a primeira)
        var recent = activeExpenses().sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); }).slice(0, 3);
        homeExpenseEl.innerHTML = '';
        if (recent.length) {
            recent.forEach(function (e) { homeExpenseEl.appendChild(createExpenseCard(e)); });
        } else {
            homeExpenseEl.innerHTML = '<div class="empty-state"><strong>Ainda não há despesas</strong><p>Quando alguém pagar algo para o grupo, regista-o em Despesas.</p></div>';
        }
    }

    // === People helpers ===
    function initials(name) {
        var parts = String(name || '').trim().split(/\s+/).filter(Boolean);
        if (!parts.length) return '?';
        var first = parts[0].charAt(0);
        var last = parts.length > 1 ? parts[parts.length - 1].charAt(0) : '';
        return (first + last).toUpperCase();
    }

    function avatarHtml(uid, member, index) {
        var m = member || {};
        var isMe = currentUser && uid === currentUser.uid;
        var tone = isMe ? 'tone-me' : 'tone-' + (index % 4);
        var inner = m.photoURL
            ? '<img src="' + escapeHtml(m.photoURL) + '" alt="">'
            : escapeHtml(isMe ? 'Tu' : initials(m.name).charAt(0));
        return '<span class="avatar ' + tone + '" title="' + escapeHtml(m.name || '') + '">' + inner + '</span>';
    }

    function avatarsHtml(members, max, meLast) {
        var uids = Object.keys(members || {});
        if (meLast && currentUser) {
            uids = uids.filter(function (u) { return u !== currentUser.uid; });
            if (members[currentUser.uid]) uids.push(currentUser.uid);
        }
        var shown = uids.length > max ? uids.slice(0, max - 1) : uids;
        var html = shown.map(function (uid, i) { return avatarHtml(uid, members[uid], i); }).join('');
        if (uids.length > shown.length) html += '<span class="avatar tone-more">+' + (uids.length - shown.length) + '</span>';
        return '<div class="avatars">' + html + '</div>';
    }

    function formatSignedCents(cents) {
        if (cents < 0) return '−' + formatCents(-cents);
        if (cents > 0) return '+' + formatCents(cents);
        return formatCents(0);
    }

    function dayLabel(ts) {
        var d = new Date(ts);
        var today = new Date();
        var startToday = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
        if (ts >= startToday) return 'hoje';
        if (ts >= startToday - 864e5) return 'ontem';
        return d.getDate() + '/' + (d.getMonth() + 1);
    }

    function openExpenseModal(existingExpense) {
        expenseEditingId = existingExpense ? existingExpense._id : null;
        expenseModalTitleEl.textContent = existingExpense ? 'Editar despesa' : 'Nova despesa';
        deleteExpenseBtn.style.display = existingExpense ? '' : 'none';

        if (existingExpense) {
            expenseDescriptionEl.value = existingExpense.description || '';
            expenseAmountEl.value = (Math.abs(existingExpense.amountCents) / 100).toFixed(2).replace('.', ',');
            expenseCategoryEl.value = getCategory(existingExpense.category).key;
            expensePayer = existingExpense.paidBy || currentUser.uid;
            expenseParticipants = (existingExpense.participants || []).slice();
        } else {
            expenseDescriptionEl.value = '';
            expenseAmountEl.value = '';
            expenseCategoryEl.value = 'outros';
            expensePayer = currentUser.uid;
            expenseParticipants = Object.keys(currentMembers); // default: split with everyone
        }
        renderExpensePayer();
        renderExpenseParticipants();
        updateExpenseShareNote();
        expenseModal.style.display = 'flex';
        setTimeout(function () { expenseDescriptionEl.focus(); }, 50);
    }

    function closeExpenseModal() {
        expenseModal.style.display = 'none';
        expenseEditingId = null;
    }

    function renderExpensePayer() {
        var memberUids = Object.keys(currentMembers);
        expensePayerListEl.innerHTML = memberUids.map(function (uid) {
            var name = shortName(getMemberName(uid)) || 'Utilizador';
            var checked = expensePayer === uid;
            return '<label class="payer-chip ' + (checked ? 'checked' : '') + '">' +
                '<input type="radio" name="payer" value="' + uid + '" ' + (checked ? 'checked' : '') + '>' +
                '<span>' + escapeHtml(name) + '</span>' +
                '</label>';
        }).join('');
        expensePayerListEl.querySelectorAll('input[type=radio]').forEach(function (r) {
            r.addEventListener('change', function () {
                expensePayer = r.value;
                renderExpensePayer();
            });
        });
    }

    function renderExpenseParticipants() {
        var memberUids = Object.keys(currentMembers);
        expenseParticipantsListEl.innerHTML = memberUids.map(function (uid) {
            var name = shortName(getMemberName(uid)) || 'Utilizador';
            var checked = expenseParticipants.indexOf(uid) !== -1;
            return '<label class="participant-chip ' + (checked ? 'checked' : '') + '">' +
                '<input type="checkbox" value="' + uid + '" ' + (checked ? 'checked' : '') + '>' +
                '<span>' + escapeHtml(name) + '</span>' +
                '</label>';
        }).join('');
        expenseParticipantsListEl.querySelectorAll('input[type=checkbox]').forEach(function (cb) {
            cb.addEventListener('change', function () {
                var uid = cb.value;
                if (cb.checked) {
                    if (expenseParticipants.indexOf(uid) === -1) expenseParticipants.push(uid);
                } else {
                    expenseParticipants = expenseParticipants.filter(function (u) { return u !== uid; });
                }
                renderExpenseParticipants();
                updateExpenseShareNote();
            });
        });
    }

    function updateExpenseShareNote() {
        var cents = parseAmountToCents(expenseAmountEl.value);
        if (isNaN(cents) || cents <= 0 || expenseParticipants.length === 0) {
            expenseShareNoteEl.textContent = '';
            return;
        }
        var shares = splitEqualCents(cents, expenseParticipants.length);
        var min = Math.min.apply(null, shares);
        var max = Math.max.apply(null, shares);
        if (min === max) {
            expenseShareNoteEl.textContent = 'Cada um paga ' + formatCents(min);
        } else {
            expenseShareNoteEl.textContent = 'Cada um paga ' + formatCents(min) + ' (alguns ' + formatCents(max) + ' pelo resto)';
        }
    }

    function handleSaveExpense() {
        var description = expenseDescriptionEl.value.trim();
        if (!description) { showToast('Escreve uma descrição'); expenseDescriptionEl.focus(); return; }
        var cents = parseAmountToCents(expenseAmountEl.value);
        if (isNaN(cents) || cents <= 0) { showToast('Valor inválido'); expenseAmountEl.focus(); return; }
        if (!expensePayer) { showToast('Escolhe quem pagou'); return; }
        if (expenseParticipants.length === 0) { showToast('Escolhe pelo menos uma pessoa para dividir'); return; }

        var data = {
            description: description,
            amountCents: cents,
            category: expenseCategoryEl.value || 'outros',
            paidBy: expensePayer,
            paidByName: getMemberName(expensePayer),
            participants: expenseParticipants.slice(),
            createdBy: currentUser.uid,
            createdByName: currentUser.displayName || 'Utilizador'
        };

        if (expenseEditingId) {
            // Warn if any settlement exists for the pair — simplistic warning
            var hasSettlements = activeSettlements().length > 0;
            if (hasSettlements && !confirm('Já há liquidações no grupo. Alterar esta despesa vai mexer nos saldos. Continuar?')) return;
            data.editedAt = firebase.database.ServerValue.TIMESTAMP;
            data.editedBy = currentUser.uid;
            db.ref('groups/' + currentGroupId + '/expenses/' + expenseEditingId).update(data)
                .then(closeExpenseModal)
                .catch(function (err) { showToast('Erro: ' + err.message); });
        } else {
            data.createdAt = firebase.database.ServerValue.TIMESTAMP;
            data.deleted = false;
            db.ref('groups/' + currentGroupId + '/expenses').push(data)
                .then(closeExpenseModal)
                .catch(function (err) { showToast('Erro: ' + err.message); });
        }
    }

    function handleDeleteExpense() {
        if (!expenseEditingId) return;
        var hasSettlements = activeSettlements().length > 0;
        var msg = hasSettlements
            ? 'Já há liquidações no grupo. Apagar esta despesa vai mexer nos saldos. Continuar?'
            : 'Apagar esta despesa?';
        if (!confirm(msg)) return;
        db.ref('groups/' + currentGroupId + '/expenses/' + expenseEditingId).update({
            deleted: true,
            deletedAt: firebase.database.ServerValue.TIMESTAMP,
            deletedBy: currentUser.uid
        }).then(closeExpenseModal)
          .catch(function (err) { showToast('Erro: ' + err.message); });
    }

    function openSettleModal(ctx) {
        settleContext = ctx;
        var fromName = shortName(getMemberName(ctx.fromUid)) || 'Alguém';
        var toName = shortName(getMemberName(ctx.toUid)) || 'Alguém';
        settleSummaryEl.innerHTML = '<strong>' + escapeHtml(fromName) + '</strong> → <strong>' + escapeHtml(toName) + '</strong>';
        settleAmountEl.value = (ctx.suggestedCents / 100).toFixed(2).replace('.', ',');
        settleModal.style.display = 'flex';
        setTimeout(function () { settleAmountEl.focus(); settleAmountEl.select(); }, 50);
    }

    function closeSettleModal() {
        settleModal.style.display = 'none';
        settleContext = null;
    }

    function handleConfirmSettle() {
        if (!settleContext) return;
        var cents = parseAmountToCents(settleAmountEl.value);
        if (isNaN(cents) || cents <= 0) { showToast('Valor inválido'); return; }
        db.ref('groups/' + currentGroupId + '/settlements').push({
            fromUid: settleContext.fromUid,
            fromName: getMemberName(settleContext.fromUid),
            toUid: settleContext.toUid,
            toName: getMemberName(settleContext.toUid),
            amountCents: cents,
            createdAt: firebase.database.ServerValue.TIMESTAMP,
            createdBy: currentUser.uid,
            deleted: false
        }).then(function () {
            closeSettleModal();
            showToast('Pagamento registado');
        }).catch(function (err) { showToast('Erro: ' + err.message); });
    }

    // === Price Compare ===
    function getPriceProxyUrl() {
        return (window.BORALI_PRICE_PROXY_URL || PRICE_PROXY_URL || '').replace(/\/+$/, '');
    }

    function isStoreEnabled(key) {
        return groupPriceStores[key] !== false;
    }

    function enabledPriceStores() {
        return PRICE_STORES.filter(function (s) { return isStoreEnabled(s.key); });
    }

    function getPriceStore(key) {
        for (var i = 0; i < PRICE_STORES.length; i++) {
            if (PRICE_STORES[i].key === key) return PRICE_STORES[i];
        }
        return { key: key, label: key, color: '#888' };
    }

    function toggleGroupStore(key) {
        if (!currentGroupId) return;
        db.ref('groups/' + currentGroupId + '/settings/priceStores/' + key).set(!isStoreEnabled(key)).catch(function (err) {
            showToast('Erro: ' + err.message);
        });
    }

    function normalizeSearchText(str) {
        return String(str || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
            .replace(/[^a-z0-9]+/g, ' ').trim();
    }

    var PRICE_STOPWORDS = ['de', 'da', 'do', 'das', 'dos', 'para', 'com', 'sem', 'em', 'e', 'a', 'o', 'ao', 'na', 'no'];

    function searchStem(word) {
        return word.length > 4 ? word.replace(/(es|s)$/, '') : word;
    }

    // Nível de correspondência de um produto face à pesquisa: 0 = não corresponde; 1 = corresponde;
    // 2 = corresponde e o nome começa pela palavra principal (ex.: "Azeite …" e não "Atum em Azeite").
    function productMatchScore(product, query) {
        var words = normalizeSearchText(query).split(' ').filter(function (w) {
            return w && PRICE_STOPWORDS.indexOf(w) === -1;
        });
        if (!words.length) return 1;
        var name = normalizeSearchText(product.name);
        var brand = normalizeSearchText(product.brand);
        if (brand && name.indexOf(brand + ' ') === 0) name = name.slice(brand.length + 1);
        var padded = ' ' + name + ' ' + brand + ' ';
        var main = searchStem(words[0]);
        if (padded.indexOf(' ' + main) === -1) return 0;
        var hits = words.filter(function (w) { return padded.indexOf(' ' + searchStem(w)) !== -1; }).length;
        if (hits / words.length < 0.5) return 0;
        return name.indexOf(main) === 0 ? 2 : 1;
    }

    // Produtos que correspondem, só do melhor nível de correspondência, por ordem do site.
    function matchingProducts(entry, storeKey, query) {
        var r = entry && entry.results && entry.results[storeKey];
        if (!r || !r.ok || !r.products) return [];
        var scored = r.products.map(function (p) { return { p: p, s: productMatchScore(p, query) }; })
            .filter(function (x) { return x.s > 0; });
        var best = scored.reduce(function (m, x) { return Math.max(m, x.s); }, 0);
        return scored.filter(function (x) { return x.s === best; }).map(function (x) { return x.p; });
    }

    function fetchPrices(query) {
        var key = normalizeSearchText(query);
        var cached = priceResultsCache[key];
        if (cached && cached.status !== 'error') return cached.promise || Promise.resolve(cached);
        var entry = { status: 'loading', results: null };
        priceResultsCache[key] = entry;
        var url = getPriceProxyUrl() + '/search?limit=10&stores=' +
            PRICE_STORES.map(function (s) { return s.key; }).join(',') + '&q=' + encodeURIComponent(query);
        entry.promise = fetch(url).then(function (res) {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.json();
        }).then(function (data) {
            entry.status = 'done';
            entry.results = data.results || {};
            return entry;
        }).catch(function () {
            entry.status = 'error';
            return entry;
        });
        return entry.promise;
    }

    function getPriceEntry(query) {
        return priceResultsCache[normalizeSearchText(query)] || null;
    }

    function pendingItemsForPrices() {
        return Object.keys(currentItems).map(function (id) {
            var it = currentItems[id];
            it._id = id;
            return it;
        }).filter(function (it) { return !it.checked; }).sort(function (a, b) {
            return (a.name || '').localeCompare(b.name || '', 'pt');
        });
    }

    // Produto escolhido para um artigo numa loja: o que o utilizador tocou ou, por defeito, o mais barato.
    function selectedOffer(item, storeKey) {
        var matches = matchingProducts(getPriceEntry(item.name), storeKey, item.name);
        if (!matches.length) return null;
        var chosenId = priceSelections[item._id] && priceSelections[item._id][storeKey];
        for (var i = 0; chosenId && i < matches.length; i++) {
            if (matches[i].id === chosenId) return matches[i];
        }
        return matches.reduce(function (best, p) { return p.priceCents < best.priceCents ? p : best; }, matches[0]);
    }

    function itemMultiplier(item) {
        return Math.max(1, parseInt(item.quantity, 10) || 1);
    }

    // Vista "Preços" (substitui a antiga folha do comparador)
    function openPricesView() {
        priceSearchQuery = null;
        priceExpanded = null;
        priceExpandedItem = null;
        priceSearchInputEl.value = '';
        priceSearchRowEl.classList.remove('open');
        priceSearchToggleBtn.setAttribute('aria-expanded', 'false');
        setView('prices');
        renderPrices();
        if (getPriceProxyUrl()) loadListPrices();
    }

    function pricesVisible() {
        return activeView === 'prices' && listScreen.style.display !== 'none';
    }

    function basketVisible() {
        return basketModal.style.display !== 'none';
    }

    // Pede os preços de cada artigo (3 de cada vez) e volta a desenhar à medida que chegam.
    function loadListPrices() {
        var queue = pendingItemsForPrices().map(function (it) { return it.name; }).filter(function (name, i, arr) {
            return name && arr.indexOf(name) === i && !getPriceEntry(name);
        });
        var running = 0;
        function redraw() {
            renderPriceStrip();
            if (pricesVisible() && priceSearchQuery === null) renderPrices();
            if (basketVisible()) renderBasket();
        }
        function next() {
            if (!pricesVisible() && !basketVisible()) return;
            while (running < 3 && queue.length) {
                running++;
                fetchPrices(queue.shift()).then(function () {
                    running--;
                    redraw();
                    next();
                });
            }
        }
        next();
        if (queue.length || running) redraw();
    }

    function handlePriceSearch() {
        var q = priceSearchInputEl.value.trim();
        if (q.length < 2) {
            showToast('Escreve pelo menos 2 letras');
            return;
        }
        if (!getPriceProxyUrl()) return;
        priceSearchQuery = q;
        renderPrices();
        fetchPrices(q).then(function () {
            if (priceSearchQuery === q) renderPrices();
        });
    }

    function closePriceSearch() {
        priceSearchQuery = null;
        priceSearchInputEl.value = '';
        priceSearchRowEl.classList.remove('open');
        priceSearchToggleBtn.setAttribute('aria-expanded', 'false');
        renderPrices();
        loadListPrices();
    }

    function handlePricesContentClick(e) {
        var el = e.target.closest('[data-action]');
        if (!el) return;
        var action = el.getAttribute('data-action');
        if (action === 'back-to-list') {
            closePriceSearch();
        } else if (action === 'open-stores') {
            renderStoreChips();
            openSheet(storesModal);
        } else if (action === 'toggle-item') {
            var id = el.getAttribute('data-item');
            priceExpandedItem = priceExpandedItem === id ? null : id;
            priceExpanded = null;
            renderPrices();
        } else if (action === 'toggle-offers') {
            var key = el.getAttribute('data-item') + '|' + el.getAttribute('data-store');
            priceExpanded = priceExpanded === key ? null : key;
            renderPrices();
        } else if (action === 'choose-offer') {
            var itemId = el.getAttribute('data-item');
            if (!priceSelections[itemId]) priceSelections[itemId] = {};
            priceSelections[itemId][el.getAttribute('data-store')] = el.getAttribute('data-product');
            priceExpanded = null;
            renderPrices();
        } else if (action === 'retry') {
            Object.keys(priceResultsCache).forEach(function (k) {
                if (priceResultsCache[k].status === 'error') delete priceResultsCache[k];
            });
            if (priceSearchQuery) handlePriceSearch(); else loadListPrices();
        }
    }

    function renderStoreChips() {
        storeChipsEl.innerHTML = PRICE_STORES.map(function (s) {
            var on = isStoreEnabled(s.key);
            return '<button type="button" class="store-chip' + (on ? ' active' : '') + '" data-store="' + s.key + '" style="--store-color:' + s.color + '" aria-pressed="' + on + '">' +
                (on ? ICON_CHECK_SMALL : '') + escapeHtml(s.label) + '</button>';
        }).join('');
    }

    function renderPrices() {
        var items = pendingItemsForPrices();
        pricesSubEl.textContent = items.length
            ? 'Estimativa para ' + (items.length === 1 ? 'o artigo' : 'os ' + items.length + ' artigos') + ' por comprar'
            : 'Não há artigos por comprar';
        if (!getPriceProxyUrl()) {
            pricesContentEl.innerHTML = '<div class="empty-state"><strong>O comparador ainda não está ligado</strong><p>Falta publicar o proxy de preços (ver README).</p></div>';
            return;
        }
        if (!enabledPriceStores().length) {
            pricesContentEl.innerHTML = '<div class="empty-state"><strong>Nenhum supermercado escolhido</strong>' +
                '<p>Escolham pelo menos um supermercado para comparar.</p>' +
                '<button type="button" class="btn btn-outline" data-action="open-stores" style="margin-top:12px">Escolher supermercados</button></div>';
            return;
        }
        pricesContentEl.innerHTML = priceSearchQuery === null ? renderListComparison(items) : renderPriceSearch(priceSearchQuery);
    }

    function renderOfferRow(p, storeKey, extraClass, attrs) {
        var store = getPriceStore(storeKey);
        var details = [p.brand && normalizeSearchText(p.name).indexOf(normalizeSearchText(p.brand)) === -1 ? p.brand : '', p.size, p.unitPrice]
            .filter(Boolean).join(' · ');
        return '<div class="price-offer' + (extraClass || '') + '"' + (attrs || '') + '>' +
            '<span class="store-tag" style="--store-color:' + store.color + '">' + escapeHtml(store.label) + '</span>' +
            '<span class="offer-info"><span class="offer-name">' + escapeHtml(p.name) + '</span>' +
            (details ? '<span class="offer-details">' + escapeHtml(details) + '</span>' : '') + '</span>' +
            '<span class="offer-price">' + formatCents(p.priceCents) + '</span>' +
            '</div>';
    }

    // Totais por loja para os artigos por comprar (o mais barato que corresponde × quantidade).
    function computePriceTotals(items) {
        var stores = enabledPriceStores();
        var totals = {};
        var loading = 0, failed = 0;
        stores.forEach(function (s) { totals[s.key] = { cents: 0, found: 0, failed: 0 }; });
        var rows = items.map(function (item) {
            var entry = getPriceEntry(item.name);
            var mult = itemMultiplier(item);
            var row = { item: item, mult: mult, status: entry ? entry.status : 'loading', offers: {} };
            if (!entry || entry.status === 'loading') { loading++; row.status = 'loading'; return row; }
            if (entry.status === 'error') { failed++; return row; }
            stores.forEach(function (s) {
                var storeResult = entry.results[s.key];
                if (!storeResult || !storeResult.ok) totals[s.key].failed++;
                var offer = selectedOffer(item, s.key);
                if (!offer) return;
                totals[s.key].cents += offer.priceCents * mult;
                totals[s.key].found++;
                row.offers[s.key] = offer;
            });
            return row;
        });
        var maxFound = 0;
        stores.forEach(function (s) { maxFound = Math.max(maxFound, totals[s.key].found); });
        var ranked = stores.slice().sort(function (a, b) {
            var ta = totals[a.key], tb = totals[b.key];
            if (tb.found !== ta.found) return tb.found - ta.found;
            return ta.cents - tb.cents;
        });
        // Comparação justa: só lojas com todos os artigos que a melhor encontrou
        var comparable = ranked.filter(function (s) { return totals[s.key].found === maxFound && maxFound > 0; });
        return { stores: stores, totals: totals, rows: rows, loading: loading, failed: failed, maxFound: maxFound, ranked: ranked, comparable: comparable };
    }

    function cheapestStoreFor(row) {
        var best = null;
        Object.keys(row.offers).forEach(function (k) {
            if (!best || row.offers[k].priceCents < row.offers[best].priceCents) best = k;
        });
        return best;
    }

    function storeTag(storeKey) {
        var store = getPriceStore(storeKey);
        return '<span class="store-tag" style="--store-color:' + store.color + '">' + escapeHtml(store.label) + '</span>';
    }

    function renderListComparison(items) {
        if (!items.length) {
            return '<div class="empty-state"><strong>Não há nada por comprar</strong><p>Usa a lupa para ver o preço de um produto.</p></div>';
        }
        var c = computePriceTotals(items);
        var best = c.comparable[0];
        var worst = c.comparable[c.comparable.length - 1];

        // Destaque
        var hero;
        if (c.loading) {
            hero = '<div class="prices-hero is-loading"><div class="prices-hero-label">A comparar preços…</div>' +
                '<div class="prices-hero-value">' + (items.length - c.loading) + ' de ' + items.length + '</div>' +
                '<div class="prices-hero-note">artigos procurados</div></div>';
        } else if (best) {
            var saving = worst && worst.key !== best.key ? c.totals[worst.key].cents - c.totals[best.key].cents : 0;
            hero = '<div class="prices-hero"><div class="prices-hero-label">Mais barato no ' + escapeHtml(best.label) + '</div>' +
                '<div class="prices-hero-value">' + formatCents(c.totals[best.key].cents) + '</div>' +
                '<div class="prices-hero-note">' + (saving > 0 ? 'Poupas ' + formatCents(saving) + ' face ao ' + escapeHtml(worst.label) : 'Preço igual nos supermercados comparados') +
                (c.maxFound < items.length ? ' · ' + c.maxFound + ' de ' + items.length + ' artigos encontrados' : '') + '</div></div>';
        } else {
            hero = '<div class="prices-hero is-empty"><div class="prices-hero-label">Sem preços</div>' +
                '<div class="prices-hero-note">Não encontrámos estes artigos nos supermercados escolhidos.</div></div>';
        }

        // Ordem dos supermercados
        var maxCents = 0;
        c.ranked.forEach(function (s) { maxCents = Math.max(maxCents, c.totals[s.key].cents); });
        var rank = '<div class="price-rank">' + c.ranked.map(function (s) {
            var t = c.totals[s.key];
            var isBest = best && s.key === best.key && !c.loading;
            var pct = maxCents ? Math.max(6, Math.round(t.cents / maxCents * 100)) : 0;
            var value = t.found ? formatCents(t.cents) : (t.failed ? 'sem resposta' : '—');
            var partial = t.found && t.found < items.length ? '<span class="rank-partial">' + t.found + '/' + items.length + '</span>' : '';
            return '<div class="rank-row' + (isBest ? ' best' : '') + '">' +
                '<span class="rank-store">' + escapeHtml(s.label) + partial + '</span>' +
                '<span class="rank-bar"><span style="width:' + (t.found ? pct : 0) + '%"></span></span>' +
                '<span class="rank-value">' + value + '</span></div>';
        }).join('') + '</div>';
        var storesLine = '<div class="stores-line"><span>' + c.stores.length + (c.stores.length === 1 ? ' supermercado' : ' supermercados') + ' do grupo</span>' +
            '<button type="button" class="btn-link" data-action="open-stores">Mudar</button></div>';
        var retry = c.failed ? '<button type="button" class="btn-link" data-action="retry">Tentar outra vez os que falharam</button>' : '';

        // Por artigo: linhas (telemóvel) e tabela (computador)
        var rowsHtml = c.rows.map(function (row) {
            var item = row.item;
            var qty = row.mult > 1 ? '×' + row.mult : (item.unit ? item.quantity + ' ' + item.unit : '');
            var nameHtml = '<span class="price-row-name">' + escapeHtml(item.name) + '</span>';
            if (row.status === 'loading') {
                return '<div class="price-row"><div class="price-row-head is-static">' + nameHtml + '<span class="price-row-note">a procurar…</span></div></div>';
            }
            if (row.status === 'error') {
                return '<div class="price-row"><div class="price-row-head is-static">' + nameHtml + '<span class="price-row-note">sem resposta</span></div></div>';
            }
            var bestKey = cheapestStoreFor(row);
            if (!bestKey) {
                return '<div class="price-row"><div class="price-row-head is-static">' + nameHtml + '<span class="price-row-note">não encontrado</span></div></div>';
            }
            var open = priceExpandedItem === item._id;
            var bestOffer = row.offers[bestKey];
            var head = '<button type="button" class="price-row-head" data-action="toggle-item" data-item="' + item._id + '" aria-expanded="' + open + '">' +
                '<span class="price-row-main">' + nameHtml + '<span class="price-row-sub">' + escapeHtml([qty, bestOffer.name].filter(Boolean).join(' · ')) + '</span></span>' +
                storeTag(bestKey) + '<span class="price-row-price">' + formatCents(bestOffer.priceCents * row.mult) + '</span>' +
                '<svg class="price-row-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>';
            var body = '';
            if (open) {
                body = '<div class="price-row-body"><div class="price-cells">' + c.stores.map(function (s) {
                    var offer = row.offers[s.key];
                    if (!offer) return '<span class="price-cell is-missing"><span>' + escapeHtml(s.label) + '</span><strong>—</strong></span>';
                    var key = item._id + '|' + s.key;
                    return '<button type="button" class="price-cell' + (s.key === bestKey ? ' best' : '') + (priceExpanded === key ? ' active' : '') + '" data-action="toggle-offers" data-item="' + item._id + '" data-store="' + s.key + '">' +
                        '<span>' + escapeHtml(s.label) + '</span><strong>' + formatCents(offer.priceCents * row.mult) + '</strong></button>';
                }).join('') + '</div>' + renderOfferOptions(row) + '</div>';
            }
            return '<div class="price-row' + (open ? ' open' : '') + '">' + head + body + '</div>';
        }).join('');

        var table = '<table class="price-table"><thead><tr><th scope="col">Artigo</th>' + c.stores.map(function (s) {
            return '<th scope="col"' + (best && s.key === best.key && !c.loading ? ' class="best"' : '') + '>' + escapeHtml(s.label) + '</th>';
        }).join('') + '</tr></thead><tbody>' + c.rows.map(function (row) {
            var item = row.item;
            var qty = row.mult > 1 ? '×' + row.mult : (item.unit ? item.quantity + ' ' + item.unit : '');
            var bestKey = cheapestStoreFor(row);
            var cells = c.stores.map(function (s) {
                if (row.status === 'loading') return '<td class="muted">…</td>';
                var offer = row.offers[s.key];
                if (!offer) return '<td class="muted">—</td>';
                var key = item._id + '|' + s.key;
                return '<td><button type="button" class="table-price' + (s.key === bestKey ? ' best' : '') + (priceExpanded === key ? ' active' : '') + '" data-action="toggle-offers" data-item="' + item._id + '" data-store="' + s.key + '" title="' + escapeHtml(offer.name) + '">' +
                    formatCents(offer.priceCents * row.mult) + '</button></td>';
            }).join('');
            var html = '<tr><th scope="row"><span class="table-item">' + escapeHtml(item.name) + '</span>' + (qty ? ' <span class="muted">' + escapeHtml(qty) + '</span>' : '') + '</th>' + cells + '</tr>';
            var options = renderOfferOptions(row);
            if (options) html += '<tr class="table-options"><td colspan="' + (c.stores.length + 1) + '">' + options + '</td></tr>';
            return html;
        }).join('') + '<tr class="table-total"><th scope="row">Total</th>' + c.stores.map(function (s) {
            var t = c.totals[s.key];
            return '<td' + (best && s.key === best.key && !c.loading ? ' class="best"' : '') + '>' + (t.found ? formatCents(t.cents) : '—') + '</td>';
        }).join('') + '</tr></tbody></table>';

        return '<div class="prices-layout">' +
            '<aside class="prices-aside">' + hero + rank + storesLine + retry + '</aside>' +
            '<section class="prices-main">' +
                '<div class="section-row prices-items-head"><h2>Por artigo</h2><span class="muted">toca para ver as lojas</span></div>' +
                '<div class="price-rows">' + rowsHtml + '</div>' +
                '<div class="price-table-wrap">' + table + '</div>' +
                '<p class="info-note">Estimativa: o produto mais barato que corresponde a cada artigo × quantidade. Toca num preço para escolher outro produto.</p>' +
            '</section></div>';
    }

    // Produtos alternativos de uma loja para um artigo (aberto com "toggle-offers")
    function renderOfferOptions(row) {
        if (!priceExpanded) return '';
        var parts = priceExpanded.split('|');
        if (parts[0] !== row.item._id) return '';
        var storeKey = parts[1];
        var chosen = row.offers[storeKey];
        var matches = matchingProducts(getPriceEntry(row.item.name), storeKey, row.item.name);
        if (!matches.length) return '';
        return '<div class="price-options"><p class="price-options-title">Escolher produto no ' + escapeHtml(getPriceStore(storeKey).label) + '</p>' + matches.map(function (p) {
            return renderOfferRow(p, storeKey, ' option is-button' + (chosen && p.id === chosen.id ? ' chosen' : ''),
                ' data-action="choose-offer" data-item="' + row.item._id + '" data-store="' + storeKey + '" data-product="' + escapeHtml(p.id) + '"');
        }).join('') + '</div>';
    }

    function renderPriceSearch(query) {
        var back = '<button type="button" class="btn-link price-back" data-action="back-to-list">← Voltar à comparação da lista</button>';
        var entry = getPriceEntry(query);
        if (!entry || entry.status === 'loading') {
            return back + '<div class="price-loading">A procurar «' + escapeHtml(query) + '»…</div>';
        }
        if (entry.status === 'error') {
            return back + '<div class="price-missing">Não foi possível obter preços. <button type="button" class="btn-link" data-action="retry">Tentar outra vez</button></div>';
        }
        var all = [];
        enabledPriceStores().forEach(function (s) {
            var r = entry.results[s.key];
            if (!r || !r.ok) return;
            r.products.filter(function (p) { return productMatchScore(p, query) > 0; }).slice(0, 5).forEach(function (p) {
                all.push({ store: s.key, product: p });
            });
        });
        if (!all.length) return back + '<div class="price-missing">Sem resultados para «' + escapeHtml(query) + '».</div>';
        all.sort(function (a, b) { return a.product.priceCents - b.product.priceCents; });
        var failedStores = enabledPriceStores().filter(function (s) {
            return entry.results[s.key] && !entry.results[s.key].ok;
        }).map(function (s) { return s.label; });
        return back +
            (failedStores.length ? '<p class="info-note">Sem resposta de: ' + escapeHtml(failedStores.join(', ')) + '</p>' : '') +
            '<div class="price-items"><div class="price-item">' + all.map(function (o, i) {
                var row = renderOfferRow(o.product, o.store, i === 0 ? ' best' : '');
                return o.product.url
                    ? '<a class="price-offer-link" href="' + escapeHtml(o.product.url) + '" target="_blank" rel="noopener">' + row + '</a>'
                    : row;
            }).join('') + '</div></div>';
    }

    // Faixa de resumo na lista: só usa preços já procurados (não faz pedidos sozinha).
    function renderPriceStrip() {
        var items = pendingItemsForPrices();
        if (!getPriceProxyUrl() || !items.length || !enabledPriceStores().length) {
            openPricesBtn.style.display = 'none';
            return;
        }
        openPricesBtn.style.display = '';
        var c = computePriceTotals(items);
        var best = c.comparable[0];
        var worst = c.comparable[c.comparable.length - 1];
        if (!c.loading && best) {
            priceStripTitleEl.textContent = 'Mais barato no ' + best.label + ' · ≈ ' + formatCents(c.totals[best.key].cents);
            var saving = worst && worst.key !== best.key ? c.totals[worst.key].cents - c.totals[best.key].cents : 0;
            priceStripSubEl.textContent = saving > 0 ? 'Poupas ' + formatCents(saving) + ' face ao ' + worst.label : 'Vê o preço de cada artigo';
        } else {
            priceStripTitleEl.textContent = 'Comparar preços';
            priceStripSubEl.textContent = 'Vê em que supermercado a lista fica mais barata';
        }
    }

    // === Enviar lista (copiar para assistente, partilhar, carrinho Continente) ===
    function listLines() {
        return pendingItemsForPrices().map(function (it) {
            var qty = it.quantity ? it.quantity + (it.unit ? ' ' + it.unit : '') : '';
            return '- ' + it.name + (qty ? ' (' + qty + ')' : '');
        });
    }

    function listHeader() {
        return 'Lista de compras' + (currentGroupName ? ' – ' + currentGroupName : '') + ':';
    }

    function openSendList() {
        var lines = listLines();
        if (!lines.length) {
            showToast('Não há artigos por comprar');
            return;
        }
        sendListSubEl.textContent = lines.length + (lines.length === 1 ? ' artigo' : ' artigos') + ' por comprar. Escolhe como a queres levar.';
        var shown = lines.slice(0, 4);
        sendPreviewEl.innerHTML = escapeHtml([listHeader()].concat(shown).join('\n')) +
            (lines.length > shown.length ? '\n<span class="muted">+ ' + (lines.length - shown.length) + ' artigos…</span>' : '');
        checkContinenteBasketAccess();
        openSheet(sendListModal);
    }

    function handleCopyList() {
        var lines = listLines();
        if (!lines.length) {
            showToast('Não há artigos por comprar');
            return;
        }
        var text = listHeader() + '\n' + lines.join('\n') + '\n\nAdiciona estes artigos ao meu carrinho do Continente.';
        copyToClipboard(text);
        closeSheet(sendListModal);
        showToast('Lista copiada. Cola-a no Claude ou no ChatGPT com o Continente ligado.');
    }

    function handleShareList() {
        var lines = listLines();
        if (!lines.length) return;
        var text = listHeader() + '\n' + lines.join('\n');
        if (navigator.share) {
            navigator.share({ text: text }).then(function () {
                closeSheet(sendListModal);
            }).catch(function () {});
        } else {
            copyToClipboard(text);
            closeSheet(sendListModal);
            showToast('Lista copiada. Cola-a onde quiseres.');
        }
    }

    // Pergunta ao proxy se o utilizador atual pode enviar para o carrinho (só o dono do login Continente).
    function applyContinenteBasketAccess(access) {
        var noteEl = document.getElementById('sendToBasketNote');
        var needsLogin = !!(access && access.owner && access.state && access.state !== 'ok');
        sendToBasketBtn.style.display = access && (access.allowed || needsLogin) ? '' : 'none';
        if (noteEl) {
            noteEl.textContent = needsLogin
                ? 'Ligação ao Continente expirada. Toca para ver como voltar a ligar.'
                : 'Revês os produtos e vão direto para o teu carrinho';
        }
    }

    function checkContinenteBasketAccess(force) {
        sendToBasketBtn.style.display = 'none';
        if (!getPriceProxyUrl() || !currentUser || !currentUser.getIdToken) return Promise.resolve(null);
        var uid = currentUser.uid;
        if (!force && continenteBasketAccess && continenteBasketAccess.uid === uid) {
            applyContinenteBasketAccess(continenteBasketAccess);
            return Promise.resolve(continenteBasketAccess);
        }
        return currentUser.getIdToken().then(function (idToken) {
            return fetch(getPriceProxyUrl() + '/continente/status', { headers: { 'Authorization': 'Bearer ' + idToken } });
        }).then(function (res) {
            return res.ok ? res.json() : null;
        }).then(function (data) {
            var owner = !!(data && data.owner);
            // Worker antigo não envia "state": cai no comportamento anterior.
            var state = data && data.state ? data.state : (data && data.basket ? 'ok' : 'not_configured');
            var access = { uid: uid, owner: owner, state: state, allowed: owner && state === 'ok' };
            continenteBasketAccess = access;
            // Só mostra se ainda for o mesmo utilizador (pode ter mudado de conta entretanto).
            if (currentUser && currentUser.uid === uid) applyContinenteBasketAccess(access);
            return access;
        }).catch(function () {
            sendToBasketBtn.style.display = 'none';
            return null;
        });
    }

    function friendlyBasketError(code, message) {
        if (code === 'upstream') return 'O Continente não respondeu como esperado. Tenta de novo daqui a pouco. A tua lista não foi alterada.';
        if (/abort|timeout/i.test(message || '')) return 'O Continente demorou demasiado a responder. Tenta de novo daqui a pouco.';
        if (/^HTTP 5\d\d/.test(message || '') || /MCP HTTP/.test(message || '')) return 'O Continente está indisponível neste momento. Tenta de novo daqui a pouco.';
        if (/^HTTP 403/.test(message || '')) return 'Só o dono da ligação ao Continente pode enviar para o carrinho.';
        return 'Não foi possível enviar para o carrinho. Tenta de novo daqui a pouco. A tua lista não foi alterada.';
    }

    function renderBasketReconnect(code) {
        var title = code === 'not_configured' ? 'O Continente ainda não está ligado' : 'A ligação ao Continente expirou';
        var cmd = 'node scripts/continente-login.mjs';
        return '<div class="basket-reconnect">' +
            '<div class="basket-reconnect-head"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/></svg><strong>' + title + '</strong></div>' +
            '<p>Para voltar a ligar:</p>' +
            '<ol>' +
            '<li>No teu computador, abre o terminal na pasta <code>worker</code> do projeto.</li>' +
            '<li>Corre <code>' + escapeHtml(cmd) + '</code>.</li>' +
            '<li>Entra com a tua conta Continente quando a página abrir.</li>' +
            '<li>Volta aqui e toca em "Já voltei a ligar".</li>' +
            '</ol>' +
            '<p class="basket-reconnect-note">A tua lista e as tuas seleções mantêm-se.</p>' +
            '<div class="basket-reconnect-actions">' +
            '<button type="button" class="btn btn-secondary" data-action="basket-copy-cmd">Copiar comando</button>' +
            '<button type="button" class="btn btn-primary" data-action="basket-retry">Já voltei a ligar</button>' +
            '</div></div>';
    }

    // Quantidade sugerida: em unidades contáveis usa a da lista; em peso/volume sugere 1 embalagem.
    function suggestedBasketQty(item) {
        var unit = String(item.unit || '').trim();
        if (/^(k?g|kgs?|gr|gramas?|quilos?|l|lt|lts|litros?|ml|cl|dl)$/i.test(unit)) return 1;
        return Math.min(99, itemMultiplier(item));
    }

    function openBasketReview() {
        closeSheet(sendListModal);
        basketResult = null;
        basketDraft = {};
        pendingItemsForPrices().forEach(function (it) {
            basketDraft[it._id] = { checked: !it.continenteSentAt, quantity: suggestedBasketQty(it) };
        });
        openSheet(basketModal);
        renderBasket();
        loadListPrices();
    }

    function handleBasketDraftChange(e) {
        var el = e.target;
        var itemId = el.getAttribute('data-basket-item');
        if (!itemId || !basketDraft[itemId]) return;
        if (el.type === 'checkbox') basketDraft[itemId].checked = el.checked;
        renderBasket();
    }

    function handleBasketClick(e) {
        var el = e.target.closest('[data-action]');
        if (!el) return;
        var action = el.getAttribute('data-action');
        if (action === 'basket-send') {
            handleSendToBasket();
        } else if (action === 'basket-close') {
            closeSheet(basketModal);
        } else if (action === 'basket-copy-cmd') {
            copyToClipboard('node scripts/continente-login.mjs');
            showToast('Comando copiado.');
        } else if (action === 'basket-retry') {
            retryBasketAfterReconnect(el);
        } else if (action === 'basket-dec' || action === 'basket-inc') {
            var draft = basketDraft[el.getAttribute('data-basket-item')];
            if (!draft) return;
            draft.quantity = Math.min(99, Math.max(1, draft.quantity + (action === 'basket-inc' ? 1 : -1)));
            renderBasket();
        }
    }

    // Depois de reconectar: volta a verificar a ligação e, se estiver ok, regressa à revisão com o rascunho intacto.
    function retryBasketAfterReconnect(btn) {
        if (btn) btn.disabled = true;
        checkContinenteBasketAccess(true).then(function (access) {
            if (access && access.state === 'ok') {
                basketResult = null;
                if (basketVisible()) renderBasket();
            } else {
                if (btn) btn.disabled = false;
                showToast('A ligação ao Continente ainda não está ativa.');
            }
        });
    }

    function basketSelection() {
        return pendingItemsForPrices().map(function (item) {
            var draft = basketDraft[item._id];
            var offer = selectedOffer(item, 'continente');
            return draft && draft.checked && offer ? { item: item, offer: offer, quantity: draft.quantity } : null;
        }).filter(Boolean);
    }

    function renderBasket() {
        basketContentEl.innerHTML = basketResult ? renderBasketResult() : renderBasketReview();
    }

    function renderBasketReview() {
        var items = pendingItemsForPrices();
        if (!items.length) return '<div class="empty-state"><strong>Não há nada por comprar</strong></div>';
        var loading = 0;
        var missing = [];
        var rows = items.map(function (item) {
            var entry = getPriceEntry(item.name);
            var draft = basketDraft[item._id] || { checked: false, quantity: 1 };
            var qtyText = item.quantity ? item.quantity + (item.unit ? ' ' + item.unit : '') : '';
            if (!entry || entry.status === 'loading') {
                loading++;
                return '<div class="basket-row is-loading"><span class="basket-info"><span class="basket-name">' + escapeHtml(item.name) + '</span>' +
                    '<span class="basket-meta">A procurar no Continente…</span></span></div>';
            }
            var offer = selectedOffer(item, 'continente');
            if (!offer) {
                missing.push(item.name);
                return '';
            }
            var meta = (qtyText ? 'Pediram ' + qtyText + ' · ' : '') + formatCents(offer.priceCents) + ' cada';
            if (item.continenteSentAt) meta = 'Já está no carrinho · ' + meta;
            return '<div class="basket-row' + (draft.checked ? '' : ' is-off') + '">' +
                '<input type="checkbox" class="basket-check" data-basket-item="' + item._id + '"' + (draft.checked ? ' checked' : '') + ' aria-label="Enviar ' + escapeHtml(offer.name) + '">' +
                '<span class="basket-info"><span class="basket-name">' + escapeHtml(offer.name) + '</span><span class="basket-meta">' + escapeHtml(meta) + '</span></span>' +
                '<span class="stepper' + (draft.checked ? '' : ' is-disabled') + '">' +
                    '<button type="button" data-action="basket-dec" data-basket-item="' + item._id + '" aria-label="Menos uma embalagem"' + (draft.checked && draft.quantity > 1 ? '' : ' disabled') + '>−</button>' +
                    '<span aria-live="polite">' + draft.quantity + '</span>' +
                    '<button type="button" data-action="basket-inc" data-basket-item="' + item._id + '" aria-label="Mais uma embalagem"' + (draft.checked && draft.quantity < 99 ? '' : ' disabled') + '>+</button>' +
                '</span></div>';
        }).join('');
        var missingHtml = missing.length
            ? '<div class="basket-missing">Sem produto no Continente (fica de fora): <strong>' + escapeHtml(missing.join(', ')) + '</strong></div>'
            : '';
        var selection = basketSelection();
        var totalCents = selection.reduce(function (sum, s) { return sum + s.offer.priceCents * s.quantity; }, 0);
        var footer = '<div class="basket-footer">' +
            '<div class="basket-total"><span>' + selection.length + (selection.length === 1 ? ' produto' : ' produtos') + '</span><strong>≈ ' + formatCents(totalCents) + '</strong></div>' +
            '<button type="button" class="btn btn-primary btn-full btn-lg" data-action="basket-send"' + (selection.length && !loading && !basketSending ? '' : ' disabled') + '>' +
            (basketSending ? 'A enviar…' : (loading ? 'A procurar produtos…' : 'Adicionar ao carrinho')) + '</button>' +
            '<p class="info-note">As quantidades são embalagens do Continente (ex.: 6 L de leite num pack de 6 = 1). Cada envio soma ao que já lá está.</p>' +
            '</div>';
        return '<div class="basket-list">' + rows + missingHtml + '</div>' + footer;
    }

    function renderBasketResult() {
        var r = basketResult;
        var close = '<div class="basket-footer"><button type="button" class="btn btn-dark btn-full" data-action="basket-close">Fechar</button></div>';
        if (r.code === 'auth_expired' || r.code === 'not_configured') {
            return renderBasketReconnect(r.code) + close;
        }
        if (r.error) {
            return '<div class="price-missing">' + escapeHtml(r.error) + '</div>' + close;
        }
        var okCount = r.lines.filter(function (l) { return l.ok; }).length;
        var html = '<div class="basket-result-summary' + (okCount === r.lines.length ? '' : ' partial') + '">' +
            okCount + ' de ' + r.lines.length + ' produtos adicionados ao carrinho Continente.</div>';
        html += '<div class="basket-list">' + r.lines.map(function (l) {
            return '<div class="basket-result-line' + (l.ok ? '' : ' failed') + '">' +
                '<span class="basket-result-mark" aria-hidden="true">' + (l.ok ? ICON_CHECK_SMALL : '×') + '</span>' +
                '<span class="basket-info"><span class="basket-name">' + escapeHtml(l.name) + ' ×' + l.quantity + '</span>' +
                (l.ok ? '' : '<span class="basket-meta">' + escapeHtml(l.summary || 'falhou') + '</span>') + '</span></div>';
        }).join('') + '</div>';
        if (r.basket && typeof r.basket.totalCents === 'number') {
            html += '<p class="info-note">Total do carrinho agora: <strong>' + formatCents(r.basket.totalCents) + '</strong>' +
                (r.basket.minOrderCents && r.basket.totalCents < r.basket.minOrderCents ? ' (mínimo de encomenda: ' + formatCents(r.basket.minOrderCents) + ')' : '') + '</p>';
        }
        html += '<p class="info-note">Abre a app ou o site do Continente para rever o carrinho e finalizar a encomenda.</p>';
        return html + close;
    }

    function handleSendToBasket() {
        var selection = basketSelection();
        if (!selection.length || basketSending) return;
        basketSending = true;
        renderBasket();
        currentUser.getIdToken().then(function (idToken) {
            return fetch(getPriceProxyUrl() + '/continente/basket', {
                method: 'POST',
                headers: { 'Authorization': 'Bearer ' + idToken, 'Content-Type': 'application/json' },
                body: JSON.stringify({ items: selection.map(function (s) { return { sku: s.offer.id, quantity: s.quantity }; }) })
            });
        }).then(function (res) {
            return res.json().then(function (data) {
                if (!res.ok) {
                    var httpErr = new Error(data && data.error ? data.error : 'HTTP ' + res.status);
                    httpErr.code = data && data.code;
                    httpErr.status = res.status;
                    throw httpErr;
                }
                return data;
            });
        }).then(function (data) {
            var bySku = {};
            (data.results || []).forEach(function (r) { bySku[r.sku] = r; });
            var updates = {};
            var lines = selection.map(function (s) {
                var r = bySku[s.offer.id] || { ok: false, summary: 'sem resposta' };
                if (r.ok) {
                    updates[s.item._id + '/continenteSentAt'] = firebase.database.ServerValue.TIMESTAMP;
                    updates[s.item._id + '/continenteSentQty'] = s.quantity;
                }
                return { name: s.offer.name, quantity: s.quantity, ok: r.ok, summary: r.summary };
            });
            basketResult = { lines: lines, basket: data.basket || null };
            if (Object.keys(updates).length) db.ref('groups/' + currentGroupId + '/items').update(updates);
        }).catch(function (err) {
            if (err && (err.code === 'auth_expired' || err.code === 'not_configured')) {
                basketResult = { error: err.message, code: err.code };
            } else {
                basketResult = { error: friendlyBasketError(err && err.code, (err && err.status ? 'HTTP ' + err.status : '') + ' ' + ((err && err.message) || '')) };
            }
        }).then(function () {
            basketSending = false;
            if (basketVisible()) renderBasket();
        });
    }

    // === Group Info Modal ===
    function showGroupInfo() {
        groupInfoModal.style.display = '';
        db.ref('groups/' + currentGroupId).once('value', function (snap) {
            var g = snap.val();
            if (!g) return;

            modalGroupNameEl.textContent = g.name;
            groupCodeEl.textContent = g.code;

            var isMaster = g.master === currentUser.uid;
            masterSectionEl.style.display = isMaster ? '' : 'none';
            leaveSectionEl.style.display = '';

            membersListEl.innerHTML = '';
            if (g.members) {
                Object.keys(g.members).forEach(function (uid) {
                    var m = g.members[uid];
                    var isOwner = uid === g.master;
                    var div = document.createElement('div');
                    div.className = 'member-item';
                    div.innerHTML =
                        (m.photoURL
                            ? '<img class="member-avatar" src="' + escapeHtml(m.photoURL) + '" alt="">'
                            : '<div class="member-avatar-placeholder">' + (m.name ? m.name.charAt(0).toUpperCase() : '?') + '</div>') +
                        '<div class="member-info">' +
                        '<div class="member-name">' + escapeHtml(shortName(m.name) || 'Utilizador') + '</div>' +
                        '<div class="member-role">' + (isOwner ? 'Administrador' : 'Membro') + '</div>' +
                        '</div>';
                    membersListEl.appendChild(div);
                });
            }
        });
    }

    function hideGroupInfo() {
        groupInfoModal.style.display = 'none';
    }

    function handleCopyCode() {
        var code = groupCodeEl.textContent;
        copyToClipboard(code);
        showToast('Código copiado: ' + code);
    }

    function handleShareCode() {
        var code = groupCodeEl.textContent;
        var groupName = modalGroupNameEl.textContent;
        var link = 'https://lcpiteira.github.io/borali/?code=' + code;
        var messages = [
            '🛒 Bora às compras! Junta-te ao grupo "' + groupName + '" no BoraAli!\n\n👉 ' + link + '\n\nSe não trouxeres o que está na lista, dormes no carro. 🚗',
            '🏖️ Férias a chegar e a lista de compras não se faz sozinha!\n\nEntra no grupo "' + groupName + '":\n👉 ' + link + '\n\nQuem não adicionar nada, fica a comer tostas com ar. 🍞💨',
            '📢 ALERTA DE COMPRAS!\n\nO grupo "' + groupName + '" precisa de ti!\n👉 ' + link + '\n\nNão sejas o amigo que aparece só com gelo e guardanapos. 🧊',
            '🛒 Atenção equipa!\n\nA lista de compras para "' + groupName + '" está a precisar do teu talento:\n👉 ' + link + '\n\nRegra: quem não mete na lista, não come. Simples. 😤🍽️'
        ];
        var msg = messages[Math.floor(Math.random() * messages.length)];

        if (navigator.share) {
            navigator.share({ text: msg }).catch(function () {
                copyToClipboard(msg);
                showToast('Mensagem copiada. Cola e envia.');
            });
        } else {
            copyToClipboard(msg);
            showToast('Mensagem copiada. Cola e envia.');
        }
    }

    function copyToClipboard(text) {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(text);
        } else {
            var ta = document.createElement('textarea');
            ta.value = text;
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
        }
    }

    function handleDeleteGroup() {
        if (!confirm('Tens a certeza que queres eliminar este grupo? Esta ação é irreversível.')) return;

        db.ref('groups/' + currentGroupId).once('value', function (snap) {
            var g = snap.val();
            if (!g || g.master !== currentUser.uid) {
                showToast('Apenas o admin pode eliminar o grupo');
                return;
            }

            var updates = {};
            updates['groups/' + currentGroupId] = null;
            updates['codes/' + g.code] = null;

            // Remove group from all members
            if (g.members) {
                Object.keys(g.members).forEach(function (uid) {
                    updates['users/' + uid + '/groups/' + currentGroupId] = null;
                });
            }

            db.ref().update(updates).then(function () {
                hideGroupInfo();
                detachListeners();
                currentGroupId = null;
                showGroups();
                showToast('Grupo eliminado');
            });
        });
    }

    function handleLeaveGroup() {
        var gid = currentGroupId;
        db.ref('groups/' + gid).once('value', function (snap) {
            var g = snap.val();
            if (!g) return;
            var isMaster = g.master === currentUser.uid;
            var members = g.members || {};
            var otherUids = Object.keys(members).filter(function (uid) { return uid !== currentUser.uid; });

            if (isMaster && otherUids.length === 0) {
                if (!confirm('És o único membro do grupo. Sair vai apagar o grupo e tudo o que está dentro. Continuar?')) return;
                deleteGroupAndExit();
                return;
            }
            if (isMaster) {
                openTransferAdminModal(otherUids, members);
                return;
            }
            if (!confirm('Tens a certeza que queres sair deste grupo?')) return;
            doLeaveGroup(null);
        });
    }

    function openTransferAdminModal(otherUids, members) {
        transferSelectedUid = otherUids[0] || null;
        transferCandidatesListEl.innerHTML = otherUids.map(function (uid) {
            var m = members[uid] || {};
            var name = shortName(m.name) || 'Utilizador';
            var checked = uid === transferSelectedUid;
            return '<label class="payer-chip ' + (checked ? 'checked' : '') + '">' +
                '<input type="radio" name="transferCandidate" value="' + uid + '" ' + (checked ? 'checked' : '') + '>' +
                '<span>' + escapeHtml(name) + '</span>' +
                '</label>';
        }).join('');
        transferCandidatesListEl.querySelectorAll('input[type=radio]').forEach(function (r) {
            r.addEventListener('change', function () {
                transferSelectedUid = r.value;
                transferCandidatesListEl.querySelectorAll('.payer-chip').forEach(function (chip) {
                    var inp = chip.querySelector('input');
                    chip.classList.toggle('checked', inp.value === transferSelectedUid);
                });
            });
        });
        transferAdminModal.style.display = 'flex';
    }

    function closeTransferAdminModal() {
        transferAdminModal.style.display = 'none';
        transferSelectedUid = null;
    }

    function handleConfirmTransfer() {
        if (!transferSelectedUid) { showToast('Escolhe um administrador'); return; }
        doLeaveGroup(transferSelectedUid);
    }

    function doLeaveGroup(newMasterUid) {
        var gid = currentGroupId;
        var updates = {};
        if (newMasterUid) {
            updates['groups/' + gid + '/master'] = newMasterUid;
        }
        updates['groups/' + gid + '/members/' + currentUser.uid] = null;
        updates['users/' + currentUser.uid + '/groups/' + gid] = null;

        db.ref().update(updates).then(function () {
            closeTransferAdminModal();
            hideGroupInfo();
            detachListeners();
            currentGroupId = null;
            currentGroupName = null;
            showGroups();
            showToast('Saíste do grupo');
        }).catch(function (err) {
            showToast('Erro: ' + err.message);
        });
    }

    function deleteGroupAndExit() {
        var gid = currentGroupId;
        db.ref('groups/' + gid).once('value', function (snap) {
            var g = snap.val();
            if (!g) return;
            var updates = {};
            updates['groups/' + gid] = null;
            if (g.members) {
                Object.keys(g.members).forEach(function (uid) {
                    updates['users/' + uid + '/groups/' + gid] = null;
                });
            }
            db.ref().update(updates).then(function () {
                hideGroupInfo();
                detachListeners();
                currentGroupId = null;
                currentGroupName = null;
                    showGroups();
                showToast('Grupo apagado');
            }).catch(function (err) { showToast('Erro: ' + err.message); });
        });
    }

    // === Utilities ===
    function showToast(msg) {
        toastEl.textContent = msg;
        toastEl.classList.add('show');
        setTimeout(function () {
            toastEl.classList.remove('show');
        }, 3000);
    }

    function escapeHtml(str) {
        var div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    function shortName(name) {
        if (!name) return '';
        var parts = name.trim().split(/\s+/);
        if (parts.length === 1) return parts[0];
        var last = parts[parts.length - 1];
        return parts[0] + ' ' + last.charAt(0).toUpperCase() + '.';
    }

    function timeAgo(timestamp) {
        var now = Date.now();
        var diff = now - timestamp;
        var mins = Math.floor(diff / 60000);
        if (mins < 1) return 'agora';
        if (mins < 60) return mins + ' min';
        var hours = Math.floor(mins / 60);
        if (hours < 24) return hours + 'h';
        var days = Math.floor(hours / 24);
        return days + 'd';
    }

    // === AI Chat (Gemini) ===
    function openAiDrawer() {
        aiDrawerEl.style.display = 'flex';
        aiInputEl.focus();
    }

    function closeAiDrawer() {
        aiDrawerEl.style.display = 'none';
    }

    function handleAiSend() {
        var text = aiInputEl.value.trim();
        if (!text) return;
        aiInputEl.value = '';
        askGemini(text);
    }

    function buildShoppingContext() {
        var lines = [];
        lines.push('Grupo: ' + (currentGroupName || 'Sem nome'));
        lines.push('Data: ' + new Date().toLocaleDateString('pt-PT'));

        var pending = [], checked = [];
        Object.keys(currentItems).forEach(function (id) {
            var it = currentItems[id];
            var desc = '[id:' + id + '] ' + it.name +
                       (it.quantity ? ' (' + it.quantity + (it.unit ? ' ' + it.unit : '') + ')' : '') +
                       ' [categoria: ' + (it.category || 'outros') + ']' +
                       ' — adicionado por ' + (it.addedByName || 'alguém');
            if (it.checked) checked.push(desc); else pending.push(desc);
        });

        lines.push('Por comprar (' + pending.length + '): ' + (pending.length ? pending.join('; ') : 'nenhum'));
        lines.push('Já comprado (' + checked.length + '): ' + (checked.length ? checked.join('; ') : 'nenhum'));

        var memberNames = Object.values(currentMembers).map(function (m) { return m.name || 'Alguém'; });
        lines.push('Membros do grupo: ' + (memberNames.length ? memberNames.join(', ') : 'só tu'));
        lines.push('Categorias disponíveis: ' + CATEGORIES.map(function(c){ return c.key; }).join(', '));
        return lines.join('\n');
    }

    var GEMINI_TOOLS = [{
        functionDeclarations: [
            {
                name: 'addItemToList',
                description: 'Adiciona um ou mais artigos à lista de compras do grupo.',
                parameters: {
                    type: 'OBJECT',
                    properties: {
                        items: {
                            type: 'ARRAY',
                            description: 'Lista de artigos a adicionar',
                            items: {
                                type: 'OBJECT',
                                properties: {
                                    name:     { type: 'STRING',  description: 'Nome do artigo' },
                                    quantity: { type: 'NUMBER',  description: 'Quantidade (número)' },
                                    unit:     { type: 'STRING',  description: 'Unidade (ex: un, kg, L, pacote)' },
                                    category: { type: 'STRING',  description: 'Categoria: frutas, lacticinios, padaria, carne, mercearia, bebidas, higiene, limpeza, congelados, outros' }
                                },
                                required: ['name']
                            }
                        }
                    },
                    required: ['items']
                }
            },
            {
                name: 'getListSummary',
                description: 'Obtém um resumo actualizado da lista de compras, incluindo os IDs dos itens.',
                parameters: { type: 'OBJECT', properties: {} }
            },
            {
                name: 'updateItemCategories',
                description: 'Actualiza a categoria de um ou mais artigos existentes na lista. Usa os IDs que aparecem no contexto da lista.',
                parameters: {
                    type: 'OBJECT',
                    properties: {
                        updates: {
                            type: 'ARRAY',
                            description: 'Lista de actualizações a fazer',
                            items: {
                                type: 'OBJECT',
                                properties: {
                                    itemId:   { type: 'STRING', description: 'ID do artigo (ex: -Ou23xUw...)' },
                                    category: { type: 'STRING', description: 'Nova categoria: frutas, lacticinios, padaria, carne, mercearia, bebidas, higiene, limpeza, congelados, outros' }
                                },
                                required: ['itemId', 'category']
                            }
                        }
                    },
                    required: ['updates']
                }
            }
        ]
    }];

    function executeAiTool(name, args) {
        if (name === 'addItemToList') {
            var items = args.items || [];
            var added = [];
            items.forEach(function (it) {
                if (!it.name) return;
                var itemData = {
                    name: it.name,
                    quantity: it.quantity || 1,
                    unit: it.unit || '',
                    category: it.category || 'outros',
                    addedBy: currentUser.uid,
                    addedByName: currentUser.displayName || 'IA',
                    addedAt: firebase.database.ServerValue.TIMESTAMP,
                    checked: false,
                    checkedBy: null,
                    checkedAt: null
                };
                db.ref('groups/' + currentGroupId + '/items').push(itemData);
                added.push(it.name);
            });
            return { success: true, added: added, count: added.length };
        }
        if (name === 'getListSummary') {
            return { summary: buildShoppingContext() };
        }
        if (name === 'updateItemCategories') {
            var updates = args.updates || [];
            var updated = [], failed = [];
            updates.forEach(function (u) {
                if (!u.itemId || !u.category) return;
                var validKeys = CATEGORIES.map(function(c){ return c.key; });
                var cat = validKeys.indexOf(u.category) >= 0 ? u.category : 'outros';
                if (currentItems[u.itemId]) {
                    db.ref('groups/' + currentGroupId + '/items/' + u.itemId).update({ category: cat });
                    updated.push((currentItems[u.itemId].name || u.itemId) + ' → ' + cat);
                } else {
                    failed.push(u.itemId);
                }
            });
            return { success: true, updated: updated, failed: failed };
        }
        return { error: 'Ferramenta desconhecida: ' + name };
    }

    function addAiMessage(text, type) {
        // Remove loading bubble if present
        var loading = aiMessagesEl.querySelector('.loading');
        if (loading) loading.remove();

        var bubble = document.createElement('div');
        bubble.className = 'ai-bubble ' + type;
        bubble.textContent = text;
        aiMessagesEl.appendChild(bubble);
        aiMessagesEl.scrollTop = aiMessagesEl.scrollHeight;
        return bubble;
    }

    function addLoadingBubble() {
        var bubble = document.createElement('div');
        bubble.className = 'ai-bubble bot loading';
        aiMessagesEl.appendChild(bubble);
        aiMessagesEl.scrollTop = aiMessagesEl.scrollHeight;
    }

    function askGemini(userPrompt) {
        if (!geminiApiKey) {
            addAiMessage('⚠️ API key do Gemini não configurada. Vai ao Firebase Console → Realtime Database e adiciona o nó: config/geminiApiKey com a tua chave do Google AI Studio.', 'error');
            return;
        }

        addAiMessage(userPrompt, 'user');
        addLoadingBubble();
        aiSendBtn.disabled = true;
        aiInputEl.disabled = true;

        var context = buildShoppingContext();
        var systemPrompt =
            'És o assistente de compras do BoraAli, uma app cooperativa de listas de compras para férias. ' +
            'Respondes em português de Portugal (PT-PT). Sê conciso, prático e bem-disposto. ' +
            'Não uses markdown. Usa frases curtas e directas. ' +
            'Tens três ferramentas: ' +
            '1) addItemToList — adiciona novos artigos à lista; ' +
            '2) updateItemCategories — actualiza a categoria de artigos existentes (usa os IDs do contexto); ' +
            '3) getListSummary — consulta o estado actual da lista com os IDs dos itens. ' +
            'Quando o utilizador pedir para categorizar, usa PRIMEIRO getListSummary para ver os IDs e depois updateItemCategories para actualizar. ' +
            'Quando o utilizador pedir sugestões, adiciona os artigos directamente com addItemToList. ' +
            'Após cada acção, confirma o que fizeste de forma breve e divertida. ' +
            'Data de hoje: ' + new Date().toLocaleDateString('pt-PT');

        var fullPrompt = 'Contexto da lista:\n' + context + '\n\nPedido: ' + userPrompt;
        var conversationContents = [{ role: 'user', parts: [{ text: fullPrompt }] }];
        var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + GEMINI_MODEL + ':generateContent?key=' + geminiApiKey;

        function geminiRequest(contents) {
            return fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    system_instruction: { parts: [{ text: systemPrompt }] },
                    contents: contents,
                    tools: GEMINI_TOOLS,
                    generationConfig: { temperature: 0.7, maxOutputTokens: 1024 }
                })
            }).then(function (res) {
                return res.json().then(function (data) {
                    if (!res.ok) throw new Error(data.error && data.error.message ? data.error.message : 'Erro ' + res.status);
                    return data;
                });
            });
        }

        function processResponse(data) {
            var candidate = data.candidates && data.candidates[0];
            if (!candidate || !candidate.content || !candidate.content.parts) {
                throw new Error('Resposta vazia do Gemini');
            }
            var parts = candidate.content.parts;
            var functionCalls = parts.filter(function (p) { return p.functionCall; });
            conversationContents.push({ role: 'model', parts: parts });

            if (functionCalls.length > 0) {
                var toolResults = functionCalls.map(function (p) {
                    var result = executeAiTool(p.functionCall.name, p.functionCall.args || {});
                    return { functionResponse: { name: p.functionCall.name, response: result } };
                });
                conversationContents.push({ role: 'user', parts: toolResults });
                return geminiRequest(conversationContents).then(processResponse);
            }

            var text = parts.filter(function (p) { return p.text; }).map(function (p) { return p.text; }).join('\n').trim();
            if (!text) {
                // AI só fez tool calls sem texto final — pedir confirmação
                return 'Feito! ✅';
            }
            return text;
        }

        geminiRequest(conversationContents)
            .then(processResponse)
            .then(function (text) { addAiMessage(text, 'bot'); })
            .catch(function (err) { addAiMessage('Erro: ' + err.message, 'error'); })
            .finally(function () {
                aiSendBtn.disabled = false;
                aiInputEl.disabled = false;
                aiInputEl.focus();
            });
    }
})();
