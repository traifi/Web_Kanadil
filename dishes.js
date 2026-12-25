const API_URL = "https://web-basics-api-gagashaggy.msk1.amvera.tech";
const API_KEY = "abd7615e-98b2-33ab-a953-0b3c43e97486";

// "my" — твои блюда, "default" — блюда по умолчанию
const DISHES_ENDPOINT = "my";

let dishes = [];

async function loadDishes() {
    try {
        const response = await fetch(`${API_URL}/labs/api/dishes/${DISHES_ENDPOINT}?api_key=${API_KEY}`);

        if (!response.ok) {
            throw new Error("Сервер ответил со статусом " + response.status);
        }

        dishes = await response.json();
    } catch (error) {
        console.error("Не удалось загрузить блюда:", error);
        alert("Не удалось загрузить меню. Попробуйте обновить страницу.");
    }
}