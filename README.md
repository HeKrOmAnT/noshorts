# NoShorts 0.4.0

Расширение для Chrome 120+ (Manifest V3). Скрывает Shorts, фильтрует рекламу YouTube, показывает оценочное число дизлайков и добавляет кнопку «Картинка в картинке». Настройки сохраняются локально. Запросы к Return YouTube Dislike выполняются после явного согласия пользователя. Меню поддерживает английский и русский языки, светлую и тёмную темы.

## Установка из исходников

1. Откройте `chrome://extensions/` и включите режим разработчика.
2. Нажмите «Загрузить распакованное расширение» и выберите папку [`extension/`](extension/).
3. Откройте меню NoShorts, чтобы настроить функции, язык и тему.

## Структура репозитория

| Путь | Содержимое |
| --- | --- |
| [`extension/`](extension/) | Манифест, код расширения, иконки и локализации EN/RU |
| [`tests/`](tests/) | Проверки логики в Node.js и интерфейса в Chromium |
| [`store-materials/`](store-materials/) | Описания, скриншоты, промоизображение и инструкция для Chrome Web Store |
| [`index.html`](index.html), [`privacy.html`](privacy.html) | Сайт и политика конфиденциальности для GitHub Pages |

## Тесты

Запустите из корня репозитория. Для проверок логики нужен Node.js, для проверок интерфейса — Python 3 и Playwright.

```sh
node --test tests/background_test.cjs tests/navigation_test.cjs
python -m pip install playwright
python -m playwright install chromium
python tests/browser_test.py
python tests/interface_test.py
python tests/popup_test.py
```

Проверки интерфейса используют локальную разметку и имитацию API Chrome и Return YouTube Dislike.

## ZIP для Chrome Web Store

```sh
python scripts/build-store-zip.py
```

Скрипт читает версию из манифеста и упаковывает содержимое `extension/` в `dist/NoShorts-extension-v0.4.0-store.zip`. Файл `manifest.json` лежит в корне ZIP. Инструкция по отправке и файлы для карточки расширения находятся в [`store-materials/`](store-materials/PUBLISH.md).

## GitHub Pages

Источник публикации — ветка `main`, папка `/(root)`. Публичный путь политики — [`/noshorts/privacy.html`](https://hekromant.github.io/noshorts/privacy.html).
