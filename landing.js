const form = document.getElementById("feedback-form");
const success = document.getElementById("feedback-success");

form.addEventListener("submit", function (event) {
    event.preventDefault(); // страницу не перезагружаем

    // Если есть ошибки, Bootstrap подсветит поля (класс was-validated)
    if (!form.checkValidity()) {
        form.classList.add("was-validated");
        success.classList.add("d-none");
        return;
    }

    // Всё заполнено правильно: очищаем форму и показываем благодарность
    form.reset();
    form.classList.remove("was-validated");
    success.classList.remove("d-none");
});