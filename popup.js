const STORES = [
  { id: 'mercadolibre', name: '🛍️ Mercado Libre', match: 'mercadolibre' },
  { id: 'amazon', name: '📦 Amazon', match: 'amazon' },
  { id: 'alibaba', name: '🏭 Alibaba', match: 'alibaba' }
];

function detectStore(urlKey) {
  const lower = urlKey.toLowerCase();
  const found = STORES.find(store => lower.includes(store.match));
  return found ? found.id : 'otras';
}

// Formatea el precio a 2 decimales con simbolo de moneda
// Si includePlus es true y el valor es positivo, antepone el simbolo '+'
function formatMoney(amount, currency = '$', includePlus = false) {
  const num = Number(amount) || 0;
  const absFormatted = Math.abs(num).toFixed(2);

  if (num < 0) {
    return `-${currency}${absFormatted}`;
  }
  if (num > 0 && includePlus) {
    return `+${currency}${absFormatted}`;
  }
  return `${currency}${absFormatted}`;
}

function createProductCard(urlKey, productData, onDeleted) {
  const history = productData.history;
  const latestEntry = history[history.length - 1];
  const currentPrice = Number(latestEntry.price);
  const currency = latestEntry.currency || history.find(h => h.currency)?.currency || '$';

  // Comparacion frente al primer registro guardado (o el ultimo cambio)
  const baseEntry = history.length > 1 ? history[0] : latestEntry;
  const oldPrice = Number(baseEntry.price);

  const diffReal = currentPrice - oldPrice;
  const diffPercent = oldPrice > 0 ? ((diffReal / oldPrice) * 100).toFixed(2) : '0.00';

  const diffElement = buildDiffElement(latestEntry.price, history);

  const card = document.createElement('div');
  card.className = 'product-card';

  // Fila superior: título editable + botón eliminar
  const topRow = document.createElement('div');
  topRow.className = 'card-top-row';
  topRow.style.display = 'flex';
  topRow.style.alignItems = 'flex-start';
  topRow.style.gap = '6px';

  const titleInput = document.createElement('input');
  titleInput.type = 'text';
  titleInput.className = 'product-title-input';
  titleInput.value = productData.title;
  titleInput.title = 'Haz clic para editar el nombre del producto';
  titleInput.style.flex = '1';
  titleInput.style.fontSize = '13px';
  titleInput.style.fontWeight = '600';
  titleInput.style.border = '1px solid transparent';
  titleInput.style.background = 'transparent';
  titleInput.style.borderRadius = '4px';
  titleInput.style.padding = '2px 4px';
  titleInput.style.outline = 'none';

  titleInput.addEventListener('change', async () => {
    const newTitle = titleInput.value.trim() || 'Sin nombre';
    productData.title = newTitle;
    await chrome.storage.local.set({ [urlKey]: productData });
  });

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'delete-btn';
  deleteBtn.textContent = '❌';
  deleteBtn.title = 'Eliminar producto del historial';
  deleteBtn.style.background = 'transparent';
  deleteBtn.style.border = '1px solid transparent';
  deleteBtn.style.color = '#9ca3af';
  deleteBtn.style.cursor = 'pointer';
  deleteBtn.style.padding = '2px 6px';

  deleteBtn.addEventListener('click', async () => {
    await chrome.storage.local.remove(urlKey);
    card.remove();
    onDeleted();
  });

  topRow.appendChild(titleInput);
  topRow.appendChild(deleteBtn);

  // Enlace al producto
  const link = document.createElement('a');
  link.className = 'product-url';
  link.href = `https://${urlKey}`;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = `🔗 ${urlKey}`;
  link.style.display = 'block';
  link.style.fontSize = '11px';
  link.style.color = '#9ca3af';
  link.style.textDecoration = 'none';
  link.style.margin = '2px 0 8px 4px';

  // Fila de precios con sus 2 decimales ordenados
  const priceInfo = document.createElement('div');
  priceInfo.className = 'price-info';
  priceInfo.style.display = 'flex';
  priceInfo.style.justifyContent = 'space-between';
  priceInfo.style.alignItems = 'center';
  priceInfo.style.fontSize = '13px';
  priceInfo.style.padding = '0 4px 6px 4px';
  priceInfo.style.borderBottom = '1px solid #f3f4f6';
  priceInfo.style.marginBottom = '6px';

  const currentSpan = document.createElement('span');
  currentSpan.innerHTML = `Actual: <strong>${formatMoney(currentPrice, currency)}</strong>`;
  
  const badgeSpan = document.createElement('span');
  badgeSpan.style.padding = '2px 6px';
  badgeSpan.style.borderRadius = '4px';
  badgeSpan.style.fontSize = '11px';
  badgeSpan.style.fontWeight = '600';

  if (diffReal < 0) {
    badgeSpan.style.backgroundColor = '#dcfce7';
    badgeSpan.style.color = '#166534';
    badgeSpan.textContent = `📉 ${diffPercent}% (${formatMoney(diffReal, currency, true)})`;
  } else if (diffReal > 0) {
    badgeSpan.style.backgroundColor = '#fee2e2';
    badgeSpan.style.color = '#991b1b';
    badgeSpan.textContent = `📈 +${diffPercent}% (${formatMoney(diffReal, currency, true)})`;
  } else {
    badgeSpan.style.backgroundColor = '#f3f4f6';
    badgeSpan.style.color = '#374151';
    badgeSpan.textContent = `➖ 0.00% (${formatMoney(0, currency)})`;
  }

  priceInfo.appendChild(currentSpan);
  priceInfo.appendChild(badgeSpan);
  
  // Historial de precios desplegable
  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = 'history-toggle';
  toggleBtn.textContent = `Ver historial (${history.length} registros)`;
  toggleBtn.style.background = 'none';
  toggleBtn.style.border = 'none';
  toggleBtn.style.color = '#4b5563';
  toggleBtn.style.fontSize = '11px';
  toggleBtn.style.cursor = 'pointer';
  toggleBtn.style.padding = '0 4px';
  toggleBtn.style.textDecoration = 'underline';

  const historyList = document.createElement('div');
  historyList.className = 'history-list';
  historyList.style.display = 'none';
  historyList.style.marginTop = '6px';
  historyList.style.marginLeft = '4px';
  historyList.style.paddingLeft = '10px';
  historyList.style.fontSize = '11px';
  historyList.style.color = '#6b7280';
  historyList.style.borderLeft = '2px solid #e5e7eb';

  history.forEach((entry, index) => {
    const date = new Date(entry.timestamp).toLocaleString();
    const item = document.createElement('div');
    item.textContent = `#${index + 1}: ${entry.price} — ${date}`;
    historyList.appendChild(item);
  });
  

  toggleBtn.addEventListener('click', () => {
    const isVisible = historyList.style.display === 'block';
    historyList.style.display = isVisible ? 'none' : 'block';
    toggleBtn.textContent = isVisible
      ? `Ver historial (${history.length} registros)`
      : 'Ocultar historial';
  });

  // Encontrar y comparar subidas, bajadas o neutral en los precios
function findReferenceRecord(history, currentPrice) {
  if (!history || history.length === 0) return null;

  const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
  const targetTime = Date.now() - THIRTY_DAYS_MS;

  const monthAgoRecords = history.filter(
    item => Math.abs(item.timestamp - targetTime) <= 7 * 24 * 60 * 60 * 1000
  );

  if (monthAgoRecords.length > 0) {
    return { record: monthAgoRecords[0], label: 'vs. mes pasado' };
  }

  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i].price !== currentPrice) {
      const dateStr = new Date(history[i].timestamp).toLocaleDateString();
      return { record: history[i], label: `vs. último cambio (${dateStr})` };
    }
  }

  const firstDate = new Date(history[0].timestamp).toLocaleDateString();
  return { record: history[0], label: `sin cambios desde ${firstDate}` };
}

function buildDiffElement(currentPrice, history) {
  const diffBadge = document.createElement('div');
  diffBadge.className = 'price-diff';

  const comparison = findReferenceRecord(history, currentPrice);
  if (!comparison || comparison.record.price === 0) {
    diffBadge.classList.add('diff-neutral');
    diffBadge.textContent = 'Sin referencia previa';
    return diffBadge;
  }

  const oldPrice = comparison.record.price;
  const diffReal = currentPrice - oldPrice;
  const diffPercent = ((diffReal / oldPrice) * 100).toFixed(2);
  const absReal = Math.abs(diffReal).toFixed(2);

  if (diffReal < 0) {
    diffBadge.classList.add('diff-down');
    diffBadge.textContent = `📉 ${diffPercent}% (-${absReal}) ${comparison.label}`;
  } else if (diffReal > 0) {
    diffBadge.classList.add('diff-up');
    diffBadge.textContent = `📈 +${diffPercent}% (+${absReal}) ${comparison.label}`;
  } else {
    diffBadge.classList.add('diff-neutral');
    diffBadge.textContent = `➖ 0.00% (0.00) ${comparison.label}`;
  }

  return diffBadge;
}

  card.appendChild(topRow);
  card.appendChild(link);
  card.appendChild(priceInfo);
  card.appendChild(diffElement);
  card.appendChild(toggleBtn);
  card.appendChild(historyList);

  return card;
}

async function renderPopup() {
  const container = document.getElementById('product-list');
  const allData = await chrome.storage.local.get(null);

  // Agrupar productos válidos por tienda
  const grouped = {
    mercadolibre: [],
    amazon: [],
    alibaba: [],
    otras: []
  };

  Object.keys(allData).forEach(urlKey => {
    let productData = allData[urlKey];

    if (Array.isArray(productData)) {
      productData = { title: urlKey, history: productData };
    }

    if (!productData || !Array.isArray(productData.history) || productData.history.length === 0) {
      return;
    }

    const storeId = detectStore(urlKey);
    grouped[storeId].push({ urlKey, productData });
  });

  const totalProducts = Object.values(grouped).reduce((acc, list) => acc + list.length, 0);

  if (totalProducts === 0) {
    container.innerHTML = '<div class="empty-state">No hay productos guardados aún.<br>Visita Mercado Libre, Amazon o Alibaba para empezar.</div>';
    return;
  }

  container.innerHTML = '';

  const sectionsToRender = [
    ...STORES,
    { id: 'otras', name: '🌐 Otras tiendas' }
  ];

  sectionsToRender.forEach(store => {
    const items = grouped[store.id];
    if (!items || items.length === 0) return;

    const section = document.createElement('div');
    section.className = 'store-section';

    const header = document.createElement('div');
    header.className = 'store-header';
    header.style.display = 'flex';
    header.style.justifyContent = 'space-between';
    header.style.alignItems = 'center';
    header.style.fontSize = '13px';
    header.style.fontWeight = '700';
    header.style.padding = '6px 8px';
    header.style.borderRadius = '6px';
    header.style.marginBottom = '8px';
    header.style.backgroundColor = '#e5e7eb';
    header.style.color = '#111827';

    const titleSpan = document.createElement('span');
    titleSpan.textContent = store.name;

    const countSpan = document.createElement('span');
    countSpan.className = 'store-count';
    countSpan.style.fontSize = '11px';
    countSpan.style.fontWeight = '600';
    countSpan.style.background = 'rgba(255, 255, 255, 0.75)';
    countSpan.style.padding = '2px 6px';
    countSpan.style.borderRadius = '999px';
    countSpan.textContent = String(items.length);

    header.appendChild(titleSpan);
    header.appendChild(countSpan);
    section.appendChild(header);

    const onDeleted = () => {
      // Actualizar contador o volver a renderizar si la sección queda vacía
      const remainingCards = section.querySelectorAll('.product-card').length;
      if (remainingCards === 0) {
        renderPopup();
      } else {
        countSpan.textContent = String(remainingCards);
      }
    };

    items.forEach(({ urlKey, productData }) => {
      const card = createProductCard(urlKey, productData, onDeleted);
      section.appendChild(card);
    });

    container.appendChild(section);
  });
}

document.addEventListener('DOMContentLoaded', renderPopup);

document.addEventListener('DOMContentLoaded', async () => {
  const container = document.getElementById('product-list');

  // Obtener todo lo almacenado en la extensión
  const allData = await chrome.storage.local.get(null);
  const keys = Object.keys(allData);

  if (keys.length === 0) {
    container.innerHTML = '<div class="empty-state">No hay productos guardados aún.<br>Visita Amazon, MercadoLibre o Alibaba para agregar productos a la lista.</div>';
    return;
  }

  container.innerHTML = '';

  keys.forEach(urlKey => {
    const history = allData[urlKey];
    if (!Array.isArray(history) || history.length === 0) return;

    const latestEntry = history[history.length - 1];
    const firstEntry = history[0];

    // Crear tarjeta contenedor para el producto
    const card = document.createElement('div');
    card.className = 'product-card';

    // Enlace al producto (usamos https:// para mayor seguridad)
    const link = document.createElement('a');
    link.className = 'product-url';
    link.href = `https://${urlKey}`;
    link.target = '_blank';
    link.textContent = urlKey;

    // Texto de precio actual y precio inicial
    const priceInfo = document.createElement('div');
    priceInfo.className = 'price-info';
    priceInfo.textContent = `Actual: ${latestEntry.price} (Inicial: ${firstEntry.price})`;

    // Botón para desplegar historial completo
    const toggleBtn = document.createElement('button');
    toggleBtn.className = 'history-toggle';
    toggleBtn.textContent = `Ver historial (${history.length} registros)`;

    // Lista oculta con el detalle de cambios históricos
    const historyList = document.createElement('div');
    historyList.className = 'history-list';

    history.forEach((entry, index) => {
      const date = new Date(entry.timestamp).toLocaleString();
      const item = document.div || document.createElement('div');
      item.textContent = `#${index + 1}: ${entry.price} — ${date}`;
      historyList.appendChild(item);
    });

    toggleBtn.addEventListener('click', () => {
      const isVisible = historyList.style.display === 'block';
      historyList.style.display = isVisible ? 'none' : 'block';
      toggleBtn.textContent = isVisible 
        ? `Ver historial (${history.length} registros)` 
        : `Ocultar historial`;
    });

    // Ensamblar elementos
    card.appendChild(link);
    card.appendChild(priceInfo);
    card.appendChild(toggleBtn);
    card.appendChild(historyList);
    container.appendChild(card);
  });
});
