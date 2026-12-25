// ================== СТРАНИЦА "ЗАКАЗЫ" ==================

let orders = []; // список заказов пользователя

// Поля заказа, в которых хранятся id блюд, и подписи для них
const ORDER_DISH_FIELDS = [
    { field: "soup_id", label: "Суп" },
    { field: "main_course_id", label: "Главное блюдо" },
    { field: "salad_id", label: "Салат/стартер" },
    { field: "drink_id", label: "Напиток" },
    { field: "dessert_id", label: "Десерт" },
];

const ordersBody = document.getElementById("orders-body");
const ordersEmpty = document.getElementById("orders-empty");
const tableWrapper = document.getElementById("table-wrapper");

// ---------- ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ----------

// Защита от вставки HTML: данные пользователя (имя, адрес, комментарий)
// нельзя вставлять в innerHTML "как есть"
function escapeHtml(text) {
    return String(text == null ? "" : text) // == null ловит и null, и undefined
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function parseDate(value) {
    return new Date(String(value).replace(" ", "T"));
}

// Дата в формате 25.11.2024 13:24
function formatDate(value) {
    if (!value) return "—";
    const date = parseDate(value);
    if (isNaN(date)) return value;
    const pad = n => String(n).padStart(2, "0");
    return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()} ` +
           `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

// Достаёт из ответа сервера текст ошибки
async function readError(response) {
    try {
        const data = await response.json();
        return data.error || "Ошибка сервера: " + response.status;
    } catch (error) {
        return "Ошибка сервера: " + response.status;
    }
}

// Блюда заказа: [{ label: "Суп", dish: {...} }, ...]
function getOrderDishes(order) {
    const result = [];
    ORDER_DISH_FIELDS.forEach(function (item) {
        const id = order[item.field];
        if (id && id > 0) { // пустые поля и -1 пропускаем
            const dish = dishes.find(d => d.id === id);
            result.push({ label: item.label, dish: dish || null });
        }
    });
    return result;
}

// Названия блюд через запятую
function getDishNames(order) {
    return getOrderDishes(order)
        .map(item => item.dish ? item.dish.name : "Неизвестное блюдо")
        .join(", ");
}

// Стоимость заказа (со скидкой 10%, если в заказе Бозбаш)
function getOrderTotal(order) {
    let total = 0;
    let hasBozbash = false;
    getOrderDishes(order).forEach(function (item) {
        if (item.dish) {
            total += item.dish.price;
            if (item.dish.keyword === "bozbash") hasBozbash = true;
        }
    });
    if (hasBozbash) {
        total -= Math.round(total * 0.1);
    }
    return total;
}

// Время доставки для показа
function getDeliveryText(order) {
    if (order.delivery_type === "by_time" && order.delivery_time) {
        return String(order.delivery_time).slice(0, 5); // "17:00:00" -> "17:00"
    }
    return "Как скорее (с 7:00 до 23:00)";
}

// ---------- СПИСОК ЗАКАЗОВ ----------

async function loadOrders() {
    try {
        const response = await fetch(`${API_URL}/labs/api/orders?api_key=${API_KEY}`);
        if (!response.ok) {
            throw new Error(await readError(response));
        }
        orders = await response.json();

        // Сначала новые заказы
        orders.sort(function (a, b) {
            const diff = parseDate(b.created_at) - parseDate(a.created_at);
            return isNaN(diff) ? b.id - a.id : diff;
        });

        renderOrders();
    } catch (error) {
        showNotification("Не удалось загрузить заказы: " + error.message);
    }
}

function renderOrders() {
    ordersBody.innerHTML = "";

    // Если заказов нет, прячем таблицу и показываем сообщение
    ordersEmpty.hidden = orders.length > 0;
    tableWrapper.hidden = orders.length === 0;

    orders.forEach(function (order, index) {
        const row = document.createElement("tr");
        row.innerHTML = `
            <td>${index + 1}</td>
            <td>${formatDate(order.created_at)}</td>
            <td class="composition">${escapeHtml(getDishNames(order))}</td>
            <td>${getOrderTotal(order)}₽</td>
            <td>${getDeliveryText(order)}</td>
            <td class="actions">
                <button type="button" class="icon-button" data-action="view" data-id="${order.id}"
                        title="Подробнее" aria-label="Подробнее"><i class="bi bi-eye"></i></button>
                <button type="button" class="icon-button" data-action="edit" data-id="${order.id}"
                        title="Редактирование" aria-label="Редактирование"><i class="bi bi-pencil"></i></button>
                <button type="button" class="icon-button danger" data-action="delete" data-id="${order.id}"
                        title="Удаление" aria-label="Удаление"><i class="bi bi-trash"></i></button>
            </td>
        `;
        ordersBody.appendChild(row);
    });
}

// ---------- МОДАЛЬНОЕ ОКНО (общий конструктор) ----------

function closeModal() {
    const old = document.querySelector(".modal-overlay");
    if (old) old.remove();
}

// buttons — массив вида [{ text, className, onClick }, ...]
function openModal(title, bodyHtml, buttons) {
    closeModal(); // одновременно открыто только одно окно

    const overlay = document.createElement("div");
    overlay.className = "modal-overlay";
    overlay.innerHTML = `
        <div class="modal">
            <div class="modal-header">
                <h3>${title}</h3>
                <button type="button" class="modal-close" aria-label="Закрыть">&times;</button>
            </div>
            <div class="modal-body">${bodyHtml}</div>
            <div class="modal-footer"></div>
        </div>
    `;

    // Кнопки внизу окна
    const footer = overlay.querySelector(".modal-footer");
    buttons.forEach(function (item) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = item.className;
        button.textContent = item.text;
        button.addEventListener("click", item.onClick);
        footer.append(button);
    });

    // Крестик в правом верхнем углу
    overlay.querySelector(".modal-close").addEventListener("click", closeModal);

    document.body.append(overlay);
    return overlay;
}

// Блок "Состав заказа" и стоимость (одинаковый в просмотре и редактировании)
function compositionHtml(order) {
    let html = "<h4>Состав заказа</h4>";
    getOrderDishes(order).forEach(function (item) {
        const text = item.dish ? `${item.dish.name} (${item.dish.price}₽)` : "Неизвестное блюдо";
        html += `<div class="modal-row"><span>${item.label}</span><span>${escapeHtml(text)}</span></div>`;
    });
    html += `<p class="modal-total">Стоимость: ${getOrderTotal(order)}₽</p>`;
    return html;
}

// ---------- ПРОСМОТР ----------

function showViewModal(order) {
    const body = `
        <div class="modal-row"><span>Дата оформления</span><span>${formatDate(order.created_at)}</span></div>
        <h4>Доставка</h4>
        <div class="modal-row"><span>Имя получателя</span><span>${escapeHtml(order.full_name)}</span></div>
        <div class="modal-row"><span>Адрес доставки</span><span>${escapeHtml(order.delivery_address)}</span></div>
        <div class="modal-row"><span>Время доставки</span><span>${getDeliveryText(order)}</span></div>
        <div class="modal-row"><span>Телефон</span><span>${escapeHtml(order.phone)}</span></div>
        <div class="modal-row"><span>Email</span><span>${escapeHtml(order.email)}</span></div>
        <h4>Комментарий</h4>
        <p>${escapeHtml(order.comment) || "—"}</p>
        ${compositionHtml(order)}
    `;

    openModal("Просмотр заказа", body, [
        { text: "Ок", className: "btn-gray", onClick: closeModal },
    ]);
}

// ---------- РЕДАКТИРОВАНИЕ ----------

function showEditModal(order) {
    const time = order.delivery_time ? String(order.delivery_time).slice(0, 5) : "";

    const body = `
        <div class="modal-row"><span>Дата оформления</span><span>${formatDate(order.created_at)}</span></div>
        <h4>Доставка</h4>
        <form id="edit-form" class="edit-form">
            <label>Имя получателя
                <input type="text" name="full_name" value="${escapeHtml(order.full_name)}" required>
            </label>
            <label>Адрес доставки
                <input type="text" name="delivery_address" value="${escapeHtml(order.delivery_address)}" required>
            </label>
            <label>Тип доставки
                <select name="delivery_type">
                    <option value="now">Как можно скорее</option>
                    <option value="by_time">К указанному времени</option>
                </select>
            </label>
            <label>Время доставки
                <input type="time" name="delivery_time" min="07:00" max="23:00" step="300" value="${time}">
            </label>
            <label>Телефон
                <input type="tel" name="phone" value="${escapeHtml(order.phone)}" required>
            </label>
            <label>Email
                <input type="email" name="email" value="${escapeHtml(order.email)}" required>
            </label>
            <h4>Комментарий</h4>
            <textarea name="comment">${escapeHtml(order.comment)}</textarea>
        </form>
        ${compositionHtml(order)}
    `;

    const overlay = openModal("Редактирование заказа", body, [
        { text: "Отмена", className: "btn-gray", onClick: closeModal },
        { text: "Сохранить", className: "btn-green", onClick: function () { saveOrderChanges(order, form); } },
    ]);

    const form = overlay.querySelector("#edit-form");
    const typeSelect = form.elements.delivery_type;
    const timeInput = form.elements.delivery_time;

    // Время можно указывать только при доставке "к указанному времени"
    function updateTimeState() {
        timeInput.disabled = typeSelect.value !== "by_time";
        timeInput.required = !timeInput.disabled;
    }

    typeSelect.value = order.delivery_type === "by_time" ? "by_time" : "now";
    updateTimeState();
    typeSelect.addEventListener("change", updateTimeState);
}

// Отправляет на сервер только изменившиеся поля
async function saveOrderChanges(order, form) {
    // Проверяем форму: обязательные поля, формат email и т.д.
    if (!form.reportValidity()) return;

    const values = {
        full_name: form.elements.full_name.value.trim(),
        delivery_address: form.elements.delivery_address.value.trim(),
        phone: form.elements.phone.value.trim(),
        email: form.elements.email.value.trim(),
        comment: form.elements.comment.value,
        delivery_type: form.elements.delivery_type.value,
        delivery_time: form.elements.delivery_time.value,
    };

    // Собираем только те поля, которые поменялись
    const changes = {};
    ["full_name", "delivery_address", "phone", "email", "comment"].forEach(function (key) {
        if (values[key] !== (order[key] || "")) {
            changes[key] = values[key];
        }
    });

    if (values.delivery_type !== order.delivery_type) {
        changes.delivery_type = values.delivery_type;
    }

    // Время отправляем, только если доставка к определённому времени
    // и время (или тип доставки) изменились. Иначе сервер может
    // отказать, если старое время уже прошло
    if (values.delivery_type === "by_time") {
        const oldTime = order.delivery_time ? String(order.delivery_time).slice(0, 5) : "";
        if (values.delivery_time !== oldTime || changes.delivery_type) {
            changes.delivery_time = values.delivery_time;
        }
    }

    if (Object.keys(changes).length === 0) {
        closeModal();
        showNotification("Вы ничего не изменили");
        return;
    }

    try {
        const response = await fetch(`${API_URL}/labs/api/orders/${order.id}?api_key=${API_KEY}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(changes),
        });

        if (!response.ok) {
            throw new Error(await readError(response));
        }

        closeModal();
        showNotification("Заказ успешно изменён");
        await loadOrders(); // обновляем список
    } catch (error) {
        closeModal();
        showNotification("Не удалось изменить заказ: " + error.message);
    }
}

// ---------- УДАЛЕНИЕ ----------

function showDeleteModal(order) {
    openModal("Удаление заказа", "<p>Вы уверены, что хотите удалить заказ?</p>", [
        { text: "Отмена", className: "btn-gray", onClick: closeModal },
        { text: "Да", className: "btn-red", onClick: function () { deleteOrder(order); } },
    ]);
}

async function deleteOrder(order) {
    try {
        const response = await fetch(`${API_URL}/labs/api/orders/${order.id}?api_key=${API_KEY}`, {
            method: "DELETE",
        });

        if (!response.ok) {
            throw new Error(await readError(response));
        }

        closeModal();
        showNotification("Заказ успешно удалён");
        await loadOrders(); // удалённый заказ пропадает из списка
    } catch (error) {
        closeModal();
        showNotification("Не удалось удалить заказ: " + error.message);
    }
}

// ---------- КЛИКИ ПО КНОПКАМ В ТАБЛИЦЕ ----------

ordersBody.addEventListener("click", function (event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const order = orders.find(o => o.id === Number(button.dataset.id));
    if (!order) return;

    const action = button.dataset.action;
    if (action === "view") showViewModal(order);
    else if (action === "edit") showEditModal(order);
    else if (action === "delete") showDeleteModal(order);
});

// ---------- ЗАПУСК ----------

async function init() {
    await loadDishes();  // сначала блюда: нужны названия и цены
    await loadOrders();  // потом заказы
}

init();