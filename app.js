(function () {
  'use strict';

  const STORAGE_KEY = 'meishi-cards';

  // ----------------------------------------------------------------
  // データ層
  // ----------------------------------------------------------------

  function loadCards() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    } catch (_) {
      return [];
    }
  }

  function saveCards(cards) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cards));
  }

  function sortByDate(cards) {
    return cards.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  function createCard(data) {
    return {
      id: crypto.randomUUID(),
      name: data.name.trim(),
      company: data.company.trim(),
      title: (data.title || '').trim(),
      email: (data.email || '').trim(),
      phone: (data.phone || '').trim(),
      memo: (data.memo || '').trim(),
      createdAt: new Date().toISOString(),
    };
  }

  function upsertCard(card) {
    const cards = loadCards();
    const idx = cards.findIndex(c => c.id === card.id);
    if (idx >= 0) {
      cards[idx] = card;
    } else {
      cards.push(card);
    }
    saveCards(cards);
  }

  function deleteCard(id) {
    saveCards(loadCards().filter(c => c.id !== id));
  }

  // ----------------------------------------------------------------
  // 初期データ
  // ----------------------------------------------------------------

  function seedIfEmpty() {
    if (loadCards().length > 0) return;
    const seeds = [
      {
        id: crypto.randomUUID(),
        name: '鈴木 花子',
        company: '株式会社アルファデザイン',
        title: 'マーケティング部長',
        email: 'hanako.suzuki@alpha-design.example',
        phone: '03-1234-5678',
        memo: '',
        createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
      },
      {
        id: crypto.randomUUID(),
        name: '田中 誠一',
        company: 'ベータテクノロジー合同会社',
        title: 'エンジニア',
        email: 'seiichi.tanaka@beta-tech.example',
        phone: '090-0000-1111',
        memo: 'React が得意とのこと',
        createdAt: new Date(Date.now() - 1 * 86400000).toISOString(),
      },
      {
        id: crypto.randomUUID(),
        name: '佐藤 里奈',
        company: 'ガンマコンサルティング株式会社',
        title: '代表取締役',
        email: 'rina.sato@gamma-consulting.example',
        phone: '06-9999-8888',
        memo: '',
        createdAt: new Date().toISOString(),
      },
    ];
    saveCards(seeds);
  }

  // ----------------------------------------------------------------
  // 状態
  // ----------------------------------------------------------------

  let state = {
    selectedId: null,
    query: '',
  };

  // ----------------------------------------------------------------
  // DOM ヘルパー
  // ----------------------------------------------------------------

  function $(id) { return document.getElementById(id); }

  function setText(id, text) { $(id).textContent = text; }

  function showPane(name) {
    ['pane-empty', 'pane-detail', 'pane-form'].forEach(id => {
      $(id).classList.toggle('active', id === name);
    });
  }

  function formatDate(iso) {
    const d = new Date(iso);
    return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')} 登録`;
  }

  // ----------------------------------------------------------------
  // 左ペイン描画
  // ----------------------------------------------------------------

  function renderList() {
    const cards = sortByDate(loadCards());
    const q = state.query.trim().toLowerCase();
    const filtered = q
      ? cards.filter(c =>
          c.name.toLowerCase().includes(q) ||
          c.company.toLowerCase().includes(q) ||
          c.title.toLowerCase().includes(q)
        )
      : cards;

    const list = $('card-list');
    list.innerHTML = '';

    $('card-count').textContent = q
      ? `${filtered.length} / ${cards.length} 件`
      : `${cards.length} 件`;

    if (filtered.length === 0) {
      list.innerHTML = '<p class="text-sm text-gray-400 text-center mt-8">該当する名刺がありません</p>';
      return;
    }

    filtered.forEach(card => {
      const div = document.createElement('div');
      div.className = 'card-item' + (card.id === state.selectedId ? ' selected' : '');
      div.dataset.id = card.id;
      div.innerHTML = `
        <p class="text-sm font-semibold text-gray-900 truncate">${escapeHtml(card.name)}</p>
        <p class="text-xs text-gray-500 truncate mt-0.5">${escapeHtml(card.company)}</p>
        ${card.title ? `<p class="text-xs text-gray-400 truncate">${escapeHtml(card.title)}</p>` : ''}
      `;
      div.addEventListener('click', () => selectCard(card.id));
      list.appendChild(div);
    });
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ----------------------------------------------------------------
  // 詳細表示
  // ----------------------------------------------------------------

  function selectCard(id) {
    state.selectedId = id;
    renderList();
    showDetailPane(id);
  }

  function showDetailPane(id) {
    const cards = loadCards();
    const card = cards.find(c => c.id === id);
    if (!card) { showPane('pane-empty'); return; }

    setText('detail-name', card.name);
    setText('detail-title', card.title);
    setText('detail-company', card.company);
    setText('detail-created', formatDate(card.createdAt));

    const emailEl = $('detail-email');
    const emailRow = $('detail-email-row');
    if (card.email) {
      emailEl.textContent = card.email;
      emailEl.href = 'mailto:' + card.email;
      emailRow.style.display = '';
    } else {
      emailRow.style.display = 'none';
    }

    const phoneEl = $('detail-phone');
    const phoneRow = $('detail-phone-row');
    if (card.phone) {
      phoneEl.textContent = card.phone;
      phoneEl.href = 'tel:' + card.phone;
      phoneRow.style.display = '';
    } else {
      phoneRow.style.display = 'none';
    }

    const memoRow = $('detail-memo-row');
    if (card.memo) {
      setText('detail-memo', card.memo);
      memoRow.style.display = '';
    } else {
      memoRow.style.display = 'none';
    }

    showPane('pane-detail');
  }

  // ----------------------------------------------------------------
  // フォーム操作
  // ----------------------------------------------------------------

  function openFormNew() {
    clearForm();
    setText('form-title', '新規登録');
    $('input-id').value = '';
    showPane('pane-form');
  }

  function openFormEdit(id) {
    const card = loadCards().find(c => c.id === id);
    if (!card) return;
    clearForm();
    setText('form-title', '名刺を編集');
    $('input-id').value = card.id;
    $('input-name').value = card.name;
    $('input-company').value = card.company;
    $('input-title').value = card.title;
    $('input-email').value = card.email;
    $('input-phone').value = card.phone;
    $('input-memo').value = card.memo;
    showPane('pane-form');
  }

  function clearForm() {
    $('card-form').reset();
    $('input-id').value = '';
    ['input-name', 'input-company'].forEach(id => {
      $(id).classList.remove('error');
    });
    ['err-name', 'err-company'].forEach(id => {
      $(id).classList.remove('visible');
    });
  }

  function validateForm() {
    let valid = true;
    const name = $('input-name').value.trim();
    const company = $('input-company').value.trim();

    if (!name) {
      $('input-name').classList.add('error');
      $('err-name').classList.add('visible');
      valid = false;
    } else {
      $('input-name').classList.remove('error');
      $('err-name').classList.remove('visible');
    }

    if (!company) {
      $('input-company').classList.add('error');
      $('err-company').classList.add('visible');
      valid = false;
    } else {
      $('input-company').classList.remove('error');
      $('err-company').classList.remove('visible');
    }

    return valid;
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    if (!validateForm()) return;

    const existingId = $('input-id').value;
    const data = {
      name: $('input-name').value,
      company: $('input-company').value,
      title: $('input-title').value,
      email: $('input-email').value,
      phone: $('input-phone').value,
      memo: $('input-memo').value,
    };

    let card;
    if (existingId) {
      const cards = loadCards();
      const old = cards.find(c => c.id === existingId);
      card = { ...old, ...data,
        name: data.name.trim(),
        company: data.company.trim(),
        title: data.title.trim(),
        email: data.email.trim(),
        phone: data.phone.trim(),
        memo: data.memo.trim(),
      };
    } else {
      card = createCard(data);
    }

    upsertCard(card);
    state.selectedId = card.id;
    renderList();
    showDetailPane(card.id);
  }

  function handleCancel() {
    if (state.selectedId) {
      showDetailPane(state.selectedId);
    } else {
      showPane('pane-empty');
    }
  }

  function handleDelete() {
    if (!state.selectedId) return;
    const card = loadCards().find(c => c.id === state.selectedId);
    if (!card) return;
    if (!confirm(`「${card.name}」の名刺を削除しますか？\nこの操作は取り消せません。`)) return;
    deleteCard(state.selectedId);
    state.selectedId = null;
    renderList();
    showPane('pane-empty');
  }

  // ----------------------------------------------------------------
  // イベント登録
  // ----------------------------------------------------------------

  function bindEvents() {
    $('btn-new').addEventListener('click', openFormNew);
    $('btn-edit').addEventListener('click', () => openFormEdit(state.selectedId));
    $('btn-delete').addEventListener('click', handleDelete);
    $('btn-cancel').addEventListener('click', handleCancel);
    $('card-form').addEventListener('submit', handleFormSubmit);
    $('search-box').addEventListener('input', e => {
      state.query = e.target.value;
      renderList();
    });
  }

  // ----------------------------------------------------------------
  // 初期化
  // ----------------------------------------------------------------

  function init() {
    seedIfEmpty();
    bindEvents();
    renderList();
    showPane('pane-empty');
  }

  init();

})();
