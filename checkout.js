// Блюда в заказе -> названия полей в запросе к серверу
const ORDER_FIELDS = {
    soup: "soup_id",
    main: "main_course_id",
    salad: "salad_id",
    drink: "drink_id",
    dessert: "dessert_id",
};

// Что писать, если блюдо не выбрано
const emptyLabels = {
    soup: "Не выбран",
    main: "Не выбрано",
    salad: "Не выбран",
    drink: "Не выбран",
    dessert: "Не выбран",
};

const checkoutDishes = document.getElementById("checkout-dishes");
const checkoutEmpty = document.getElementById("checkout-empty");
const orderForm = document.getElementById("order-form");

// Левая часть формы: выбранные блюда с ценами и итоговая сумма
function updateOrderSummary() {
    CATEGORIES.forEach(function (category) {
        const dish = selected[category];
        const block = document.getElementById("order-" + category);
        block.querySelector(".order-value").textContent =
            dish ? `${dish.name} ${dish.price}₽` : emptyLabels[category];
    });
    document.getElementById("order-total-value").textContent = getTotalText();
}

// Раздел "Состав заказа": карточки выбранных блюд
function renderCheckout() {
    checkoutDishes.innerHTML = "";

    const chosen = CATEGORIES
        .map(category => selected[category])
        .filter(dish => dish !== null);

    // Если ничего нет, показываем сообщение со ссылкой
    checkoutEmpty.hidden = chosen.length > 0;

    chosen.forEach(function (dish) {
        checkoutDishes.appendChild(createDishCard(dish, "Удалить"));
    });

    updateOrderSummary();
}

// Нажатие на "Удалить" в карточке
checkoutDishes.addEventListener("click", function (event) {
    const button = event.target.closest(".dish button");
    if (!button) return;

    const keyword = button.closest(".dish").dataset.dish;

    // Находим, в какой категории лежит это блюдо, и очищаем её
    CATEGORIES.forEach(function (category) {
        if (selected[category] && selected[category].keyword === keyword) {
            selected[category] = null;
        }
    });

    saveSelectedToStorage();  // убираем блюдо из localStorage
    renderCheckout();         // карточка пропадает, сумма пересчитывается
});

// Отправка заказа на сервер
orderForm.addEventListener("submit", async function (event) {
    event.preventDefault(); // страницу не перезагружаем

    // 1. Проверяем состав заказа
    const message = getMissingMessage();
    if (message !== null) {
        showNotification(message);
        return;
    }

    // 2. Собираем данные формы
    const formData = new FormData(orderForm);
    const deliveryType = formData.get("delivery_type");

    if (deliveryType === "by_time" && !formData.get("delivery_time")) {
        showNotification("Укажите время доставки");
        return;
    }

    const order = {
        full_name: formData.get("full_name"),
        email: formData.get("email"),
        subscribe: formData.get("subscribe") ? 1 : 0,
        phone: formData.get("phone"),
        delivery_address: formData.get("delivery_address"),
        delivery_type: deliveryType,
        comment: formData.get("comment"),
    };

    // Время передаём, только если доставка "к указанному времени"
    if (deliveryType === "by_time") {
        order.delivery_time = formData.get("delivery_time");
    }

    // id выбранных блюд (soup_id, main_course_id, ...)
    CATEGORIES.forEach(function (category) {
        if (selected[category]) {
            order[ORDER_FIELDS[category]] = selected[category].id;
        }
    });

    // 3. Отправляем на сервер
    try {
        const response = await fetch(`${API_URL}/labs/api/orders?api_key=${API_KEY}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(order),
        });

        const result = await response.json();

        // Если сервер вернул ошибку, показываем её текст
        if (!response.ok) {
            throw new Error(result.error || "Ошибка сервера: " + response.status);
        }

        // Успех: чистим localStorage, выбор и форму
        clearSelected();
        renderCheckout();
        orderForm.reset();
        showNotification("Заказ успешно оформлен!");
    } catch (error) {
        // Ошибка: данные в localStorage остаются
        showNotification("Не удалось оформить заказ: " + error.message);
    }
});

// ЗАПУСК
loadDishes().then(function () {
    loadSelectedFromStorage();
    renderCheckout();
});