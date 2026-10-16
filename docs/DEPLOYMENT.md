# Запуск и размещение

## Локальная версия с SQL Server

Нужны Node.js 24, .NET 10 SDK и SQL Server. Из корня репозитория:

```powershell
npm ci
node scripts/vendor.mjs
.\scripts\start.ps1 -Demo -Initialize
```

Открыть http://localhost:5080. Войти через демонстрационную роль. В этом режиме операции сохраняются в SQL Server, а не в браузере. Инициализатор создаёт только KitapApp; он откажется работать с другим именем базы. Повторный запуск не пересоздаёт книги и пользователей.

Строка подключения для локального Windows SQL Server задана в appsettings.json. Переопределение: переменная `ConnectionStrings__Kitap`. Локальная настройка `TrustServerCertificate=true` предназначена только для локального сертификата; для production необходимо `TrustServerCertificate=false` и доверенный сертификат SQL Server. Не публикуйте строку с паролем в Git.

При запуске из скачанного ZIP убедитесь, что PowerShell разрешает запуск доверенных локальных скриптов в соответствии с вашей политикой. Альтернатива: выполнить команды dotnet из скрипта вручную.

## Production

1. Подготовить отдельную SQL Server базу и служебную учётную запись с минимальными правами. Инициализатор требует права создания схемы; работающему приложению эти права не нужны.
2. Выключить demo: `ASPNETCORE_ENVIRONMENT=Production`, `Demo__Enabled=false`.
3. Настроить `ConnectionStrings__Kitap`, `AllowedHosts`, HTTPS и постоянное защищённое хранилище ключей ASP.NET Data Protection. При нескольких экземплярах ключи должны быть общими.
4. Для пустой KitapApp задать `Bootstrap__Email` и `Bootstrap__Password` (не менее 12 символов), выполнить `dotnet run --project backend/Kitap.Api -- --initialize`, затем удалить bootstrap-пароль из окружения.
5. `npm ci`, `node scripts/vendor.mjs`, `dotnet publish backend/Kitap.Api -c Release -o artifacts/server`.
6. Запускать приложение на Windows/IIS либо другом хостинге .NET с доступом к SQL Server. Публиковать UI и API под одним origin. Reverse proxy должен правильно передавать HTTPS и адрес клиента; настройка trusted proxies зависит от хостинга.
7. Настроить резервные копии SQL Server, выполнить пробное восстановление и мониторинг /health и ошибок таймера.
8. Проверить реальные роли, временные зоны, доступность с NVDA и нагрузку перед подключением пользователей.

Не публиковать development-демо сервер с настоящими данными: выбор служебной демо-роли специально разрешён без пароля только в Development при включённом Demo.Enabled.

## Демонстрация без сервера

```powershell
npm ci
node scripts/vendor.mjs
npm run preview
```

Адрес: http://localhost:5173. Это явно обозначенный браузерный showcase. Можно разместить frontend как статические файлы, изменив runtime-config.json на `{"mode":"preview"}` только в публикуемой копии. Статический hosting не запускает ASP.NET Core и SQL Server.

Vercel рассматривается только как хостинг статического интерфейса; полноценный сервер требует отдельного размещения. Подключение к аккаунту Vercel или платному хостингу в этой работе не выполнялось.
