// ================== ОБЩЕЕ ДЛЯ ВСЕХ СТРАНИЦ ==================

// Категории блюд в том порядке, в каком они идут в заказе
const CATEGORIES = ["soup", "main", "salad", "drink", "dessert"];

// Ключ, под которым заказ хранится в localStorage
const STORAGE_KEY = "order";

// Выбранные блюда (целые объекты блюд) — живут в памяти страницы
const selected = {
    soup: null,
    main: null,
    salad: null,
    drink: null,
    dessert: null,
};

// ---------- РАБОТА С localStorage ----------

// Сохраняет в localStorage только id выбранных блюд
function saveSelectedToStorage() {
    const ids = {};
    CATEGORIES.forEach(function (category) {
        ids[category] = selected[category] ? selected[category].id : null;
    });
    // localStorage хранит только строки, поэтому превращаем объект в JSON-текст
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
}

// Читает id из localStorage и находит по ним блюда в массиве dishes
function loadSelectedFromStorage() {
    let saved = {};
    try {
        saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    } catch (error) {
        saved = {}; // если в хранилище мусор, начинаем с пустого заказа
    }

    CATEGORIES.forEach(function (category) {
        const id = saved[category];
        selected[category] = dishes.find(dish => dish.id === id) || null;
    });
}

// Очищает выбор в памяти и в localStorage
function clearSelected() {
    CATEGORIES.forEach(function (category) {
        selected[category] = null;
    });
    localStorage.removeItem(STORAGE_KEY);
}

// ---------- КАРТОЧКА БЛЮДА ----------

function createDishCard(dish, buttonText = "Добавить", isSelected = false) {
    const card = document.createElement("div");
    card.className = isSelected ? "dish selected" : "dish";
    card.dataset.dish = dish.keyword;

    card.innerHTML = `
        <img src="${dish.image}" alt="${dish.name}">
        <p class="price">${dish.price}₽</p>
        <p class="name">${dish.name}</p>
        <p class="weight">${dish.count}</p>
        <button type="button">${buttonText}</button>
    `;

    // Если картинка не нашлась, пробуем другие расширения
    const extensions = [".png", ".jpg", ".jpeg"];
    const img = card.querySelector("img");
    let attempt = 0;

    img.addEventListener("error", function () {
        attempt++;
        if (attempt >= extensions.length) return; // всё перепробовали, сдаёмся

        // Заменяем расширение в пути: images/sujukh.png -> images/sujukh.jpg
        img.src = dish.image.replace(/\.[^.]+$/, extensions[attempt]);
    });

    return card;
}
// ---------- СТОИМОСТЬ ----------

function calculateTotal() {
    let total = 0;
    CATEGORIES.forEach(function (category) {
        if (selected[category]) {
            total += selected[category].price;
        }
    });

    // Скидка 10%, если выбран суп Бозбаш
    let discount = 0;
    if (selected.soup && selected.soup.keyword === "bozbash") {
        discount = Math.round(total * 0.1);
    }

    return { total: total, discount: discount, finalTotal: total - discount };
}

// Текст суммы для показа на странице
function getTotalText() {
    const result = calculateTotal();
    if (result.discount > 0) {
        return `${result.finalTotal}₽ (скидка 10%: -${result.discount}₽)`;
    }
    return `${result.finalTotal}₽`;
}

// ---------- ПРОВЕРКА КОМБО ----------

// Возвращает текст уведомления, если заказ не подходит ни под одно комбо.
// Если заказ правильный, возвращает null.
function getMissingMessage() {
    const hasSoup = selected.soup !== null;
    const hasMain = selected.main !== null;
    const hasSalad = selected.salad !== null;
    const hasDrink = selected.drink !== null;
    const hasDessert = selected.dessert !== null;

    if (!hasSoup && !hasMain && !hasSalad && !hasDrink && !hasDessert) {
        return "Ничего не выбрано. Выберите блюда для заказа";
    }
    if (hasSoup && !hasMain && !hasSalad) {
        return "Выберите главное блюдо/салат/стартер";
    }
    if (hasSalad && !hasSoup && !hasMain) {
        return "Выберите суп или главное блюдо";
    }
    if (!hasSoup && !hasMain && !hasSalad) {
        return "Выберите главное блюдо";
    }
    if (!hasDrink) {
        return "Выберите напиток";
    }
    return null;
}

// ---------- УВЕДОМЛЕНИЕ ----------

function showNotification(message) {
    const old = document.querySelector(".notification");
    if (old) old.remove();

    const notification = document.createElement("div");
    notification.className = "notification";
    notification.innerHTML = `
        <p>${message}</p>
        <button type="button">Окей 👌</button>
    `;
    document.body.append(notification);

    notification.querySelector("button").addEventListener("click", function () {
        notification.remove();
    });
}