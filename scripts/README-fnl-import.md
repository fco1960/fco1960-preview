# Импортёр ФНЛ — сезон 2026

Скрипт `scripts/import_fnl_2026.py` получает страницы матчей ФНЛ, ищет официальный PDF-протокол сервиса `api.2fnl.com` и формирует записи для общего шаблона `match-template.html?id=...`.

## Безопасный режим

По умолчанию создаётся только отчёт `data/import-pilot/fnl-2026-latest.json`; `data/matches.json` не меняется.

```bash
pip install -r scripts/requirements-fnl.txt
python scripts/import_fnl_2026.py --limit 3
```

Для записи в архив требуется явный флаг `--apply`:

```bash
python scripts/import_fnl_2026.py --apply
```

Первый запуск Actions — только отчёт. Автоматическую запись по расписанию включать нельзя, пока не проверены полнота обнаружения страниц и корректность разбора протоколов. Ручные MVP, Telegram-ссылки и редакционные поля сохраняются.
