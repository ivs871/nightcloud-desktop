# NightCloud 0.2 — прототип для Windows

Неофициальная настольная оболочка для обычного сайта SoundCloud. Собственная тёмная панель навигации, поиск, история переходов и отдельная сессия браузера. Музыку воспроизводит оригинальная страница SoundCloud. Это не копия музыкальной базы, не собственный API-плеер и не официальный продукт SoundCloud.

## Запуск
1. Установи Node.js LTS с https://nodejs.org/.
2. Склонируй репозиторий или распакуй ZIP.
3. Дважды щёлкни START-WINDOWS.bat. Первый запуск скачивает Electron и зависимости, нужен интернет.
4. Или выполни npm install, затем npm start.

## Сборка установщика
Запусти BUILD-EXE.bat или npm install и npm run dist. Установщик для Windows x64 появится в папке dist при успешной сборке. Подпись кода не настроена: Windows может предупредить о неизвестном издателе. Не отключай системные средства защиты.

## Ограничения
Реальный запуск Electron, воспроизведение, вход и сборка EXE на Windows требуют проверки. Некоторые способы входа могут требовать обычный браузер; сессия внешнего браузера не переносится автоматически. Встроенная страница зависит от SoundCloud, подписки, региона, совместимости Chromium и правил платформы. Не обходит рекламу, DRM или ограничения. Публичное распространение требует отдельной проверки правил и прав. Перед публикацией собственного каталога необходимы соответствующие разрешения.
Документация: https://developers.soundcloud.com/docs/api/terms-of-use/ и https://www.electronjs.org/docs/latest/tutorial/security/.

## Версия 0.2
- Меню: главная, плейлисты, лайки, альбомы, чаты, история, настройки, язык, профиль. Разделы каталога открывают соответствующие веб-страницы SoundCloud; маршруты и вход требуют проверки на Windows.
- 7 тем собственной оболочки; RU/EN; настройки сохраняются локально. Внешняя страница SoundCloud может сохранять собственное оформление и язык.
- 3 предпочтения качества, по умолчанию High. Реальный поток не изменяется автоматически; кнопка открывает официальные настройки Streaming. High Quality зависит от подписки Go+.
- 10-полосный Web Audio EQ, 9 пресетов и custom, диапазон ±12 dB. Работает для локального аудиофайла в настройках; SoundCloud-поток не обрабатывается. При воспроизведении локального файла звук встроенной страницы временно приглушается; при остановке восстанавливается. Файлы никуда не загружаются.
- npm test проверяет маршруты и нормализацию настроек. Фактический GUI, звук и сборка EXE нуждаются в проверке на Windows.

## Версия 0.2.1
В настройках добавлены настраиваемые локальные горячие клавиши с проверкой конфликтов и сбросом, таймер сна и реальный спектр на Web Audio. Все три функции относятся к локальному аудиоплееру; глобальные бинды и управление SoundCloud ещё не реализованы. При выходе из локального плеера таймер отменяется. См. [ROADMAP.md](ROADMAP.md). Запуск на Windows пока не проверен.

## 0.2.2 — Windows installer and updates
GitHub Actions builds NSIS x64, runs tests, and publishes versioned private releases with installer, blockmap and latest.yml. The workflow can also be started manually. Increment package.json version for every new release; never overwrite existing release assets. Download the first installer from Releases. No Node.js is needed on the installed client.
Private update access: create a fine-grained PAT restricted to this repository with Contents read-only, enter in Settings → Updates, not in chat or source code. Windows safeStorage encrypts the token per user. Update checks run on startup and by button; download/install need confirmation. Revoke token through GitHub if compromised. No production code signing certificate is configured; do not bypass Windows security. For public distribution use a separate public releases repository and signed installers.
