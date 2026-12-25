// Какой фильтр сейчас включён в каждой категории (null = никакой)
const activeFilters = {
    soup: null,
    main: null,
    salad: null,
    drink: null,
    dessert: null,
};

// Категория -> id контейнера на странице
const containers = {
    soup: "soup-dishes",
    main: "main-dishes",
    salad: "salad-dishes",
    drink: "drink-dishes",
    dessert: "dessert-dishes",
};

// Выводит блюда одной категории с учётом фильтра
function renderCategory(category) {
    const container = document.getElementById(containers[category]);
    const kind = activeFilters[category];

    container.innerHTML = "";

    const filtered = dishes
        .filter(dish => dish.category === category)
        .filter(dish => kind === null || dish.kind === kind)
        .sort((a, b) => a.name.localeCompare(b.name, "ru"));

    filtered.forEach(function (dish) {
        // Выбранное блюдо подсвечиваем
        const isSelected = selected[category] !== null && selected[category].keyword === dish.keyword;
        container.appendChild(createDishCard(dish, "Добавить", isSelected));
    });
}

// Рисует все категории
function renderAll() {
    for (const category in containers) {
        renderCategory(category);
    }
}

// Клик по кнопке фильтра
document.addEventListener("click", function (event) {
    const button = event.target.closest(".filter");
    if (!button) return;

    const filtersBlock = button.parentElement;
    const category = filtersBlock.dataset.category;
    const kind = button.dataset.kind;

    if (activeFilters[category] === kind) {
        activeFilters[category] = null;
        button.classList.remove("active");
    } else {
        activeFilters[category] = kind;
        filtersBlock.querySelectorAll(".filter").forEach(b => b.classList.remove("active"));
        button.classList.add("active");
    }

    renderCategory(category);
});