# Публикация NoShorts v0.4.0

## 1. Подготовка аккаунта
Открыть https://chrome.google.com/webstore/devconsole/ , зарегистрироваться как разработчик, оплатить разовый регистрационный сбор по сумме, отображаемой в кабинете, включить двухэтапную проверку. Заполнить сведения об издателе и при необходимости пройти предложенную Google проверку. Не вводить платёжные данные в сторонние сервисы.

## 2. Загрузка
Из корня репозитория выполнить `python scripts/build-store-zip.py`. Создать новый объект (New item) и загрузить `dist/NoShorts-extension-v0.4.0-store.zip` с `manifest.json` в корне архива. Не загружать архив материалов или исходников. На вкладке Store listing вставить тексты из LISTING-EN.txt, выбрать английский язык; при доступности добавить русскую локализацию из LISTING-RU.txt, подходящую категорию инструментов, загрузить [иконку 128×128](../extension/icons/128.png), screenshot-en-1280x800.png и screenshot-ru-1280x800.png, promo-440x280.png. Скриншоты — отрисовка настоящего HTML/CSS/JS меню в двух темах на нейтральном фоне с тестовым хранилищем, не снимок живого YouTube. Рекомендуется заменить или дополнить реальными скриншотами после установки на своём компьютере. Все функции бесплатны, поддержка автора добровольна.

## 3. Privacy practices
Единая цель: настройка интерфейса и воспроизведения YouTube путём локальной фильтрации Shorts и рекламы, показа оценочных дизлайков и системного плавающего окна.

Обоснования разрешений (при необходимости перевести):
- storage: хранить локальные переключатели, язык, тему и согласие пользователя.
- declarativeNetRequest: применять правила блокировки известных рекламных запросов YouTube и перенаправления прямых ссылок Shorts; правила переключаются пользователем.
- Доступ к youtube.com, www.youtube.com, m.youtube.com: анализировать адрес, DOM и плеер, скрывать элементы, перенаправлять Shorts и размещать кнопки непосредственно на YouTube.
- Доступ к returnyoutubedislikeapi.com: HTTPS-запрос оценочного числа дизлайков по ID видео только после явного согласия пользователя.
- Удалённый код: нет. API возвращает JSON, который обрабатывается локальным кодом; внешние ссылки открываются по нажатию, скрипты с них не внедряются.

Данные: отметить как минимум Web history (ID просмотренного видео, передаваемый RYD по согласию). User activity — консервативно отметить, поскольку анализируется взаимодействие с плеером и его состояние, хотя не отправляется сторонним сервисам. Website content — консервативно отметить, поскольку расширение локально анализирует разметку страницы и элементы YouTube. Сверить определения полей в текущем кабинете; раскрыть обычные сетевые метаданные, включая IP у стороннего сервиса. Не заявлять отсутствие обработки данных. Не отмечать пароли, личные сообщения, финансовые сведения или геолокацию как данные, которые NoShorts запрашивает, если функционал не менялся. Платёжные данные обрабатываются отдельно lava.top. Подтвердить ограничения использования данных только после проверки фактического поведения и политики автором.

Сайт и политика находятся в корне репозитория. Источник GitHub Pages — Settings → Pages → Deploy from a branch → main → /(root). В поле Privacy policy укажите [публичный адрес политики](https://hekromant.github.io/noshorts/privacy.html) после проверки, что он открывается без входа в аккаунт. Поддержка доступна в Telegram @HeKrOmAnT.

## 4. Проверка перед отправкой
- Распаковать ZIP и загрузить полученную папку в Chrome 120+ как распакованное расширение; убедиться, что нет ошибок на chrome://extensions.
- Проверить главную, поиск, подписки, каналы, прямые URL Shorts, восстановление после отключения. Проверить рекламные ролики и нормальное воспроизведение, музыкальное видео, PiP.
- Проверить, что до подтверждения дизлайков нет запросов к RYD, после подтверждения запросы идут, после отключения новых запросов нет. Проверить повторное включение.
- Проверить переходы Telegram и lava.top по клику без совершения оплаты, открытие политики. Проверить настройки, язык и тему после перезапуска. Проверить перевод уведомления о согласии и подсказок плеера.
- Указать нужные страны распространения и публичную видимость, заполнить остальные обязательные поля, отправить на проверку (Submit for review). При наличии ограничений регистрации или оплаты ориентироваться на условия кабинета, не обходить их.

## 5. Статус и ограничения
Проверки в Node.js и Chromium описаны в [README](../README.md#тесты). Перед отправкой выполните проверки на реальном YouTube, включая системное окно PiP и запросы RYD. Политики магазина проверены по официальным страницам, но одобрение не гарантируется. Отдельно оценить условия использования YouTube и RYD, а также право использовать название и графику. Google может запросить изменения, например раскрытие данных или подтверждение назначения.

Официальные инструкции:
https://developer.chrome.com/docs/webstore/register
https://developer.chrome.com/docs/webstore/prepare
https://developer.chrome.com/docs/webstore/cws-dashboard-listing
https://developer.chrome.com/docs/webstore/cws-dashboard-privacy
https://developer.chrome.com/docs/webstore/program-policies/policies

## Английские обоснования для формы
Single purpose: Customize the YouTube viewing experience by filtering Shorts and ads, displaying estimated dislikes, and enabling picture-in-picture within YouTube.

storage: Store user preferences (feature switches, language, theme) and explicit consent locally.

declarativeNetRequest: Block known YouTube ad requests and redirect direct Shorts links when enabled.

Host permissions (YouTube): Read the current YouTube URL, page markup and player state locally to filter unwanted elements and integrate controls.

Host permission (returnyoutubedislikeapi.com): Request estimated dislike counts for the current video ID over HTTPS only with explicit consent.

Remote code: No. All executable code is packaged; the external API returns JSON data.

Data disclosures: Web history (current video ID shared with RYD), review User activity and Website content for local processing; disclose IP and network metadata received by RYD. Verify declarations against the dashboard definitions and actual behavior.

Store category: choose the closest available Productivity or Tools category; public visibility; select intended regions. No actual submission or review has taken place.
