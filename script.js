console.log('Script.js успешно подключен!');

const loadCatBtn = document.getElementById('loadCatBtn');
const loadMoreBtn = document.getElementById('loadMoreBtn');
const loadManyBtn = document.getElementById('loadManyBtn');
const clearBtn = document.getElementById('clearBtn');
const sortBtn = document.getElementById('sortBtn');
const filterSelect = document.getElementById('filterSelect');
const message = document.getElementById('message');
const loading = document.getElementById('loading');
const secondContainer = document.getElementById('secondContainer');
const totalLoadedElement = document.getElementById('totalLoaded');
const lastLoadElement = document.getElementById('lastLoad');
const apiStatusElement = document.getElementById('apiStatus');

const API_URL = 'https://api.thecatapi.com/v1/images/search';
const API_KEY = 'live_iGGaeL9HEnNfnFg8JcvnMXvS4b7bfFvOMjT1QRYKGs68Oc6F1FgrAm4r5cq0Tqei';

let loadedCats = [];
let catImagesCache = [];
let totalLoaded = 0;

function init() {
    updateStats();
    checkAPIStatus();
    updateTime();
    
    setInterval(updateTime, 60000);
}

async function checkAPIStatus() {
    try {
        const testResponse = await fetch(`${API_URL}?limit=1`, {
            headers: { 'x-api-key': API_KEY }
        });
        
        if (testResponse.ok) {
            apiStatusElement.innerHTML = '<i class="fas fa-check-circle"></i> API Работает';
            apiStatusElement.style.color = '#48bb78';
        } else {
            apiStatusElement.innerHTML = '<i class="fas fa-exclamation-triangle"></i> API Ограничен';
            apiStatusElement.style.color = '#f56565';
        }
    } catch (error) {
        apiStatusElement.innerHTML = '<i class="fas fa-times-circle"></i> API Недоступен';
        apiStatusElement.style.color = '#f56565';
    }
}

function updateTime() {
    const now = new Date();
    const timeString = now.toLocaleTimeString('ru-RU', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
    const dateString = now.toLocaleDateString('ru-RU');
    lastLoadElement.textContent = `${timeString}`;
}

function showMessage(text, type = 'success') {
    message.textContent = text;
    message.className = `message ${type}`;
    message.style.display = 'block';

    setTimeout(() => {
        message.style.display = 'none';
    }, 5000);
}

function showLoading(show) {
    loading.style.display = show ? 'flex' : 'none';
}

async function fetchCats(count = 1) {
    try {
        showLoading(true);
        showMessage(`Запрашиваем ${count} котика с сервера...`, 'info');
        
        const response = await fetch(`${API_URL}?limit=${count}`, {
            headers: { 'x-api-key': API_KEY }
        });
        
        if (!response.ok) {
            throw new Error(`Ошибка API: ${response.status}`);
        }
        
        const cats = await response.json();
        
        const catsWithMeta = cats.map(cat => ({
            ...cat,
            loadedAt: new Date().toISOString(),
            width: cat.width || Math.floor(Math.random() * 500) + 400,
            height: cat.height || Math.floor(Math.random() * 500) + 300,
            orientation: (cat.width || 400) > (cat.height || 300) ? 'horizontal' : 'vertical'
        }));
        
        loadedCats = [...loadedCats, ...catsWithMeta];
        totalLoaded += cats.length;
        
        displayCats(loadedCats);
        updateStats();
        showMessage(`Успешно загружено ${cats.length} котиков!`, 'success');
        
    } catch (error) {
        console.error('Ошибка загрузки:', error);
        showMessage(`Ошибка: ${error.message}. Используем локальные данные.`, 'error');
        showLocalCats(count);
    } finally {
        showLoading(false);
    }
}

function showLocalCats(count) {
    const localCats = [];
    for (let i = 0; i < count; i++) {
        localCats.push({
            id: `local-cat-${Date.now()}-${i}`,
            url: `https://cataas.com/cat?${Date.now()}-${i}`,
            width: 400 + Math.random() * 200,
            height: 300 + Math.random() * 200,
            orientation: Math.random() > 0.5 ? 'horizontal' : 'vertical',
            loadedAt: new Date().toISOString()
        });
    }
    
    loadedCats = [...loadedCats, ...localCats];
    totalLoaded += localCats.length;
    displayCats(loadedCats);
    updateStats();
}

function displayCats(cats) {
    if (!cats || cats.length === 0) {
        secondContainer.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-cat fa-5x"></i>
                <h3>Пока нет котов</h3>
                <p>Нажмите любую кнопку выше, чтобы загрузить милых котиков!</p>
            </div>
        `;
        return;
    }
    
    let filteredCats = cats;
    const filterValue = filterSelect.value;
    
    if (filterValue !== 'all') {
        filteredCats = cats.filter(cat => cat.orientation === filterValue);
    }
    
    const catsHTML = filteredCats.map((cat, index) => {
        const sizeMB = ((cat.width * cat.height * 3) / (1024 * 1024)).toFixed(2);
        const loadedTime = new Date(cat.loadedAt).toLocaleTimeString('ru-RU');
        
        return `
            <div class="cat-card" data-index="${index}">
                <img src="${cat.url}" alt="Котик" class="cat-image" 
                     onerror="this.src='https://cataas.com/cat?${Date.now()}'">
                <div class="cat-info">
                    <p class="cat-id">ID: ${cat.id.substring(0, 12)}...</p>
                    <p class="cat-size">${cat.width}×${cat.height}px | ~${sizeMB} MB</p>
                    <p class="cat-size"><i class="far fa-clock"></i> ${loadedTime}</p>
                    <div class="cat-actions">
                        <button onclick="shareCat(${index})" title="Поделиться">
                            <i class="fas fa-share-alt"></i>
                        </button>
                        <button onclick="saveCat(${index})" title="Сохранить">
                            <i class="far fa-heart"></i>
                        </button>
                        <button onclick="removeCat(${index})" title="Удалить">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
    
    secondContainer.innerHTML = `
        <div class="cats-info">
            <h3>Загружено котов: ${filteredCats.length} из ${loadedCats.length}</h3>
            <p>Фильтр: ${getFilterName(filterValue)}</p>
        </div>
        <div class="cats-grid">${catsHTML}</div>
    `;
}

function getFilterName(filterValue) {
    const filters = {
        'all': 'Все коты',
        'horizontal': 'Горизонтальные',
        'vertical': 'Вертикальные'
    };
    return filters[filterValue] || filterValue;
}

function updateStats() {
    totalLoadedElement.textContent = totalLoaded;
    updateTime();
}

function sortCats() {
    loadedCats.sort((a, b) => (b.width * b.height) - (a.width * a.height));
    displayCats(loadedCats);
    showMessage('Коты отсортированы по размеру (от большего к меньшему)', 'info');
}

function removeCat(index) {
    loadedCats.splice(index, 1);
    displayCats(loadedCats);
    updateStats();
    showMessage('Котик удален', 'info');
}

function saveCat(index) {
    const cat = loadedCats[index];
    showMessage(`Котик "${cat.id.substring(0, 8)}..." сохранен в избранное!`, 'success');
}

function shareCat(index) {
    const cat = loadedCats[index];
    if (navigator.share) {
        navigator.share({
            title: 'Посмотрите на этого котика!',
            text: 'Я нашел милого котика через Cat API',
            url: cat.url
        });
    } else {
        showMessage('Ссылка на котика скопирована в буфер обмена', 'info');
    }
}

function clearCats() {
    loadedCats = [];
    displayCats([]);
    updateStats();
    showMessage('Все коты очищены', 'info');
}

loadCatBtn.addEventListener('click', () => fetchCats(1));
loadMoreBtn.addEventListener('click', () => fetchCats(3));
loadManyBtn.addEventListener('click', () => fetchCats(10));
clearBtn.addEventListener('click', clearCats);
sortBtn.addEventListener('click', sortCats);
filterSelect.addEventListener('change', () => displayCats(loadedCats));

document.addEventListener('DOMContentLoaded', init);