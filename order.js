// Обновляет панель перехода к оформлению (внизу страницы)
function updatePanel() {
    const panel = document.getElementById("checkout-panel");
    const link = document.getElementById("checkout-link");

    // Панель видна, только если выбрано хоть одно блюдо
    const anySelected = CATEGORIES.some(category => selected[category] !== null);
    panel.hidden = !anySelected;

    document.getElementById("panel-total").textContent = getTotalText();

    // Ссылка доступна, только если заказ подходит под одно из комбо
    link.classList.toggle("disabled", getMissingMessage() !== null);
}

// Клик по карточке блюда: добавляем блюдо в заказ
document.addEventListener("click", function (event) {
    const card = event.target.closest(".dish");
    if (!card) return;

    const dish = dishes.find(d => d.keyword === card.dataset.dish);
    if (!dish) return;

    selected[dish.category] = dish;   // новое блюдо заменяет прежнее в этой категории
    saveSelectedToStorage();          // запоминаем выбор
    renderCategory(dish.category);    // перерисовываем категорию, чтобы подсветить выбранное
    updatePanel();                    // пересчитываем сумму
});

// Если ссылка недоступна, переход по ней блокируем
const checkoutLink = document.getElementById("checkout-link");
checkoutLink.addEventListener("click", function (event) {
    if (checkoutLink.classList.contains("disabled")) {
        event.preventDefault();
    }
});

// ЗАПУСК: загружаем блюда, потом восстанавливаем выбор и рисуем страницу
loadDishes().then(function () {
    loadSelectedFromStorage();
    renderAll();
    updatePanel();
});