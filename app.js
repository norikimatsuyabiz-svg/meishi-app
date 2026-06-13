import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
)

// ----------------------------------------------------------------
// データ層
// ----------------------------------------------------------------

async function fetchAll() {
  const { data, error } = await supabase
    .from('meishi_cards')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

async function insertCard(fields) {
  const { data, error } = await supabase
    .from('meishi_cards')
    .insert([fields])
    .select()
    .single()
  if (error) throw error
  return data
}

async function updateCard(id, fields) {
  const { data, error } = await supabase
    .from('meishi_cards')
    .update(fields)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

async function removeCard(id) {
  const { error } = await supabase
    .from('meishi_cards')
    .delete()
    .eq('id', id)
  if (error) throw error
}

// ----------------------------------------------------------------
// 状態
// ----------------------------------------------------------------

const state = {
  allCards: [],
  selectedId: null,
  query: '',
}

// ----------------------------------------------------------------
// DOM ヘルパー
// ----------------------------------------------------------------

function $(id) { return document.getElementById(id) }
function setText(id, text) { $(id).textContent = text }

function showPane(name) {
  ;['pane-empty', 'pane-detail', 'pane-form'].forEach(id => {
    $(id).classList.toggle('active', id === name)
  })
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function formatDate(iso) {
  const d = new Date(iso)
  return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')} 登録`
}

// ----------------------------------------------------------------
// 左ペイン描画
// ----------------------------------------------------------------

function filteredCards() {
  const q = state.query.trim().toLowerCase()
  if (!q) return state.allCards
  return state.allCards.filter(c =>
    c.name.toLowerCase().includes(q) ||
    c.company.toLowerCase().includes(q) ||
    (c.title || '').toLowerCase().includes(q)
  )
}

function renderList() {
  const cards = filteredCards()
  const list = $('card-list')
  list.innerHTML = ''
  $('card-count').textContent = state.query
    ? `${cards.length} / ${state.allCards.length} 件`
    : `${state.allCards.length} 件`

  if (cards.length === 0) {
    list.innerHTML = '<p class="text-sm text-gray-400 text-center mt-8">該当する名刺がありません</p>'
    return
  }

  cards.forEach(card => {
    const div = document.createElement('div')
    div.className = 'card-item' + (card.id === state.selectedId ? ' selected' : '')
    div.dataset.id = card.id
    div.innerHTML = `
      <p class="text-sm font-semibold text-gray-900 truncate">${escapeHtml(card.name)}</p>
      <p class="text-xs text-gray-500 truncate mt-0.5">${escapeHtml(card.company)}</p>
      ${card.title ? `<p class="text-xs text-gray-400 truncate">${escapeHtml(card.title)}</p>` : ''}
    `
    div.addEventListener('click', () => selectCard(card.id))
    list.appendChild(div)
  })
}

// ----------------------------------------------------------------
// 詳細表示
// ----------------------------------------------------------------

function selectCard(id) {
  state.selectedId = id
  renderList()
  showDetailPane(state.allCards.find(c => c.id === id))
}

function showDetailPane(card) {
  if (!card) { showPane('pane-empty'); return }

  setText('detail-name', card.name)
  setText('detail-title', card.title || '')
  setText('detail-company', card.company)
  setText('detail-created', formatDate(card.created_at))

  const emailEl = $('detail-email')
  const emailRow = $('detail-email-row')
  if (card.email) {
    emailEl.textContent = card.email
    emailEl.href = 'mailto:' + card.email
    emailRow.style.display = ''
  } else {
    emailRow.style.display = 'none'
  }

  const phoneEl = $('detail-phone')
  const phoneRow = $('detail-phone-row')
  if (card.phone) {
    phoneEl.textContent = card.phone
    phoneEl.href = 'tel:' + card.phone
    phoneRow.style.display = ''
  } else {
    phoneRow.style.display = 'none'
  }

  const memoRow = $('detail-memo-row')
  if (card.memo) {
    setText('detail-memo', card.memo)
    memoRow.style.display = ''
  } else {
    memoRow.style.display = 'none'
  }

  showPane('pane-detail')
}

// ----------------------------------------------------------------
// フォーム操作
// ----------------------------------------------------------------

function openFormNew() {
  clearForm()
  setText('form-title', '新規登録')
  $('input-id').value = ''
  showPane('pane-form')
}

function openFormEdit() {
  const card = state.allCards.find(c => c.id === state.selectedId)
  if (!card) return
  clearForm()
  setText('form-title', '名刺を編集')
  $('input-id').value = card.id
  $('input-name').value = card.name
  $('input-company').value = card.company
  $('input-title').value = card.title || ''
  $('input-email').value = card.email || ''
  $('input-phone').value = card.phone || ''
  $('input-memo').value = card.memo || ''
  showPane('pane-form')
}

function clearForm() {
  $('card-form').reset()
  $('input-id').value = ''
  ;['input-name', 'input-company'].forEach(id => $(id).classList.remove('error'))
  ;['err-name', 'err-company'].forEach(id => $(id).classList.remove('visible'))
}

function validateForm() {
  let valid = true
  if (!$('input-name').value.trim()) {
    $('input-name').classList.add('error')
    $('err-name').classList.add('visible')
    valid = false
  } else {
    $('input-name').classList.remove('error')
    $('err-name').classList.remove('visible')
  }
  if (!$('input-company').value.trim()) {
    $('input-company').classList.add('error')
    $('err-company').classList.add('visible')
    valid = false
  } else {
    $('input-company').classList.remove('error')
    $('err-company').classList.remove('visible')
  }
  return valid
}

function collectFormFields() {
  return {
    name:    $('input-name').value.trim(),
    company: $('input-company').value.trim(),
    title:   $('input-title').value.trim(),
    email:   $('input-email').value.trim(),
    phone:   $('input-phone').value.trim(),
    memo:    $('input-memo').value.trim(),
  }
}

async function handleFormSubmit(e) {
  e.preventDefault()
  if (!validateForm()) return
  const id = $('input-id').value
  try {
    const card = id
      ? await updateCard(id, collectFormFields())
      : await insertCard(collectFormFields())
    state.allCards = await fetchAll()
    state.selectedId = card.id
    renderList()
    showDetailPane(card)
  } catch (err) {
    alert('保存に失敗しました: ' + err.message)
  }
}

function handleCancel() {
  const card = state.allCards.find(c => c.id === state.selectedId)
  card ? showDetailPane(card) : showPane('pane-empty')
}

async function handleDelete() {
  if (!state.selectedId) return
  const card = state.allCards.find(c => c.id === state.selectedId)
  if (!card) return
  if (!confirm(`「${card.name}」の名刺を削除しますか？\nこの操作は取り消せません。`)) return
  try {
    await removeCard(state.selectedId)
    state.allCards = await fetchAll()
    state.selectedId = null
    renderList()
    showPane('pane-empty')
  } catch (err) {
    alert('削除に失敗しました: ' + err.message)
  }
}

// ----------------------------------------------------------------
// イベント登録
// ----------------------------------------------------------------

function bindEvents() {
  $('btn-new').addEventListener('click', openFormNew)
  $('btn-edit').addEventListener('click', openFormEdit)
  $('btn-delete').addEventListener('click', handleDelete)
  $('btn-cancel').addEventListener('click', handleCancel)
  $('card-form').addEventListener('submit', handleFormSubmit)
  $('search-box').addEventListener('input', e => {
    state.query = e.target.value
    renderList()
  })
}

// ----------------------------------------------------------------
// 初期化
// ----------------------------------------------------------------

async function init() {
  bindEvents()
  try {
    state.allCards = await fetchAll()
  } catch (err) {
    alert('データの読み込みに失敗しました: ' + err.message)
  }
  renderList()
  showPane('pane-empty')
}

init()
