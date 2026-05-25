const API_BASE = 'https://rickandmortyapi.com/api';

let paginaAtual = 1;
let totalPaginas = 1;
let statusFiltro = '';
let nomeBusca = '';
let favoritos = JSON.parse(localStorage.getItem('rm_favoritos') || '[]');
let debounceTimer = null;

function statusLabel(s) {
  const map = { Alive: 'Vivo', Dead: 'Morto', unknown: 'Desconhecido' };
  return map[s] || s;
}

function statusDotClass(s) {
  if (s === 'Alive') return 'dot-alive';
  if (s === 'Dead')  return 'dot-dead';
  return 'dot-unknown';
}

function criarCard(personagem) {
  const isFav = favoritos.includes(personagem.id);

  const card = document.createElement('div');
  card.classList.add('card');
  card.setAttribute('data-id', personagem.id);

  const header = document.createElement('div');
  header.classList.add('card-header');

  const nome = document.createElement('span');
  nome.classList.add('card-name');
  nome.textContent = personagem.name;

  const btnFav = document.createElement('button');
  btnFav.classList.add('card-fav');
  if (isFav) btnFav.classList.add('ativo');
  btnFav.setAttribute('aria-label', 'Favoritar');
  btnFav.textContent = isFav ? '❤️' : '🤍';

  btnFav.addEventListener('click', (e) => {
    e.stopPropagation();
    const idx = favoritos.indexOf(personagem.id);
    if (idx === -1) {
      favoritos.push(personagem.id);
      btnFav.textContent = '❤️';
      btnFav.classList.add('ativo');
    } else {
      favoritos.splice(idx, 1);
      btnFav.textContent = '🤍';
      btnFav.classList.remove('ativo');
    }
    localStorage.setItem('rm_favoritos', JSON.stringify(favoritos));
  });

  header.appendChild(nome);
  header.appendChild(btnFav);

  const imgWrap = document.createElement('div');
  imgWrap.classList.add('card-img-wrap');

  const img = document.createElement('img');
  img.src = personagem.image;
  img.alt = personagem.name;
  img.loading = 'lazy';

  imgWrap.appendChild(img);

  const body = document.createElement('div');
  body.classList.add('card-body');

  const statusRow = document.createElement('div');
  statusRow.classList.add('card-status');

  const dot = document.createElement('span');
  dot.classList.add('status-dot', statusDotClass(personagem.status));

  const statusText = document.createElement('span');
  statusText.textContent = `${statusLabel(personagem.status)} · ${personagem.species}`;

  statusRow.appendChild(dot);
  statusRow.appendChild(statusText);

  const origem = document.createElement('p');
  origem.classList.add('card-info');
  origem.innerHTML = `<span>Origem:</span> ${personagem.origin.name}`;

  const local = document.createElement('p');
  local.classList.add('card-info');
  local.innerHTML = `<span>Local:</span> ${personagem.location.name}`;

  body.appendChild(statusRow);
  body.appendChild(origem);
  body.appendChild(local);

  card.appendChild(header);
  card.appendChild(imgWrap);
  card.appendChild(body);

  card.addEventListener('click', () => abrirModal(personagem));

  return card;
}

function renderizarCards(personagens) {
  const container = document.getElementById('cards-container');
  container.innerHTML = '';

  if (personagens.length === 0) {
    container.innerHTML = '<p style="color:var(--cinza); grid-column:1/-1; padding:2rem 0;">Nenhum personagem encontrado.</p>';
    return;
  }

  personagens.forEach(p => {
    const card = criarCard(p);
    container.appendChild(card);
  });
}

function renderizarPaginacao() {
  const el = document.getElementById('pagination');
  el.innerHTML = '';

  const btnAnterior = document.createElement('button');
  btnAnterior.textContent = '← Anterior';
  btnAnterior.disabled = paginaAtual === 1;
  btnAnterior.addEventListener('click', () => {
    if (paginaAtual > 1) { paginaAtual--; buscarPersonagens(); }
  });
  el.appendChild(btnAnterior);

  const inicio = Math.max(1, paginaAtual - 2);
  const fim = Math.min(totalPaginas, paginaAtual + 2);

  for (let i = inicio; i <= fim; i++) {
    const btn = document.createElement('button');
    btn.textContent = i;
    if (i === paginaAtual) btn.classList.add('atual');
    btn.addEventListener('click', () => {
      paginaAtual = i;
      buscarPersonagens();
    });
    el.appendChild(btn);
  }

  const btnProximo = document.createElement('button');
  btnProximo.textContent = 'Próximo →';
  btnProximo.disabled = paginaAtual === totalPaginas;
  btnProximo.addEventListener('click', () => {
    if (paginaAtual < totalPaginas) { paginaAtual++; buscarPersonagens(); }
  });
  el.appendChild(btnProximo);
}

function buscarPersonagens() {
  const loading = document.getElementById('loading');
  const container = document.getElementById('cards-container');
  loading.classList.remove('hidden');
  container.innerHTML = '';

  let url = `${API_BASE}/character/?page=${paginaAtual}`;
  if (statusFiltro) url += `&status=${statusFiltro}`;
  if (nomeBusca)   url += `&name=${encodeURIComponent(nomeBusca)}`;

  fetch(url)
    .then(resposta => {
      if (!resposta.ok) throw new Error('Não encontrado');
      return resposta.json();
    })
    .then(dados => {
      loading.classList.add('hidden');
      totalPaginas = dados.info.pages;
      renderizarCards(dados.results);
      renderizarPaginacao();
      window.scrollTo({ top: document.getElementById('personagens').offsetTop - 80, behavior: 'smooth' });
    })
    .catch(() => {
      loading.classList.add('hidden');
      const container = document.getElementById('cards-container');
      container.innerHTML = '<p style="color:var(--cinza); grid-column:1/-1; padding:2rem 0;">Nenhum personagem encontrado com esses filtros.</p>';
      document.getElementById('pagination').innerHTML = '';
    });
}

function buscarInfosGerais() {
  fetch(`${API_BASE}/character`)
    .then(r => r.json())
    .then(dados => {
      document.getElementById('total-chars').textContent = dados.info.count;
      document.getElementById('total-pages').textContent = dados.info.pages;
    });
}

function abrirModal(personagem) {
  const overlay = document.getElementById('modal-overlay');
  const content = document.getElementById('modal-content');

  content.innerHTML = '';

  const img = document.createElement('img');
  img.src = personagem.image;
  img.alt = personagem.name;
  img.classList.add('modal-img');

  const info = document.createElement('div');
  info.classList.add('modal-info');

  const nome = document.createElement('h2');
  nome.classList.add('modal-name');
  nome.textContent = personagem.name;

  const rows = document.createElement('div');
  rows.classList.add('modal-rows');

  const dados = [
    ['Status',   `${statusLabel(personagem.status)} · ${personagem.species}`],
    ['Gênero',   personagem.gender === 'Male' ? 'Masculino' : personagem.gender === 'Female' ? 'Feminino' : personagem.gender],
    ['Origem',   personagem.origin.name],
    ['Localização', personagem.location.name],
    ['Episódios', `Aparece em ${personagem.episode.length} episódio(s)`],
  ];

  dados.forEach(([label, val]) => {
    const row = document.createElement('div');
    row.classList.add('modal-row');

    const lb = document.createElement('span');
    lb.classList.add('modal-label');
    lb.textContent = label;

    const vl = document.createElement('span');
    vl.classList.add('modal-val');
    vl.textContent = val;

    row.appendChild(lb);
    row.appendChild(vl);
    rows.appendChild(row);
  });

  info.appendChild(nome);
  info.appendChild(rows);

  content.appendChild(img);
  content.appendChild(info);

  overlay.classList.remove('hidden');
}

function fecharModal() {
  document.getElementById('modal-overlay').classList.add('hidden');
}

document.getElementById('modal-close').addEventListener('click', fecharModal);
document.getElementById('modal-overlay').addEventListener('click', (e) => {
  if (e.target === document.getElementById('modal-overlay')) fecharModal();
});

document.getElementById('search-input').addEventListener('input', (e) => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    nomeBusca = e.target.value.trim();
    paginaAtual = 1;
    buscarPersonagens();
  }, 500);
});

document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    statusFiltro = btn.getAttribute('data-status');
    paginaAtual = 1;
    buscarPersonagens();
  });
});

buscarInfosGerais();
buscarPersonagens();
