# NightCloud
Независимый экспериментальный музыкальный клиент для Windows x64 и macOS (Apple Silicon / Intel). Не является официальным приложением SoundCloud.

## Скачать
[Windows (EXE / ZIP) и macOS (DMG) — страница релизов](https://github.com/ivs871/nightcloud-desktop/releases)

В релизе 0.4.6 Preview предусмотрены Windows EXE, Portable ZIP и два macOS DMG (arm64 для Apple Silicon и x64 для Intel). Для Mac открой DMG и перенеси NightCloud.app в Applications. Сборка не заверена Apple и требует ручного тестирования. Автообновление на Mac пока не поддерживается.

## Состояние
Собственная оболочка, локальная музыка, очередь, библиотека, масштаб, темы, системный трей, история и редактор ролей. Встроенный официальный сайт SoundCloud работает отдельно от локального плеера; его аккаунт и функции не интегрированы через API. Серверная админка требует отдельной 2FA-сессии и локального доступа/SSH-туннеля; вход NightCloud из профиля доступен при запущенном сервере. Локальный редактор ролей остаётся прототипом. Подробности: [RELEASE_NOTES.md](RELEASE_NOTES.md), [PRODUCT_SPEC.md](PRODUCT_SPEC.md).

## Разработка
Node.js 24: npm install, npm test, npm start. Для установщика Windows: npm run dist. Для macOS на Mac: npm run dist:mac -- --arm64 или --x64. CI также создаёт портативный ZIP. Не вводите пароль SoundCloud в сторонние формы; используйте официальный сайт.

## Сервер и интеграции
[Инструкция локального запуска и размещения серверной админки](SERVER.md). Discord Rich Presence требует Application ID и зарегистрированного изображения. SoundCloud API пока ожидает одобрения.

Discord: публичный Application ID NightCloud предустановлен. Владелец приложения загружает ресурс `nightcloud` через Rich Presence в Developer Portal. Пользователю достаточно включить интеграцию в настройках. Токены Discord не требуются.
