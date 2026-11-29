# Tłumaczenia (vue-i18n)

- `locales/pl.json` – polski (język źródłowy, jest też fallbackiem),
- `locales/en.json` – angielski,
- `index.js` – konfiguracja, wybór języka (zapamiętany w `localStorage`, domyślnie język przeglądarki).

## Użycie

W szablonie: `{{ $t('login.title') }}`, z parametrem: `{{ $t('home.loadFailed', { error }) }}`.
W skrypcie: `const { t } = useI18n({ useScope: 'global' })`, potem `t('klucz')`.
Link w środku zdania: `<i18n-t keypath="klucz" scope="global" tag="p"><template #link>…</template></i18n-t>`.

## Nowy tekst
Dodaj ten sam klucz do **obu** plików JSON. W treściach unikaj znaków `|`, `@`, `{`, `}`
(mają znaczenie w vue-i18n) – parametry zapisuj jako `{nazwa}`.

## Nowy język
1. Skopiuj `locales/pl.json` do `locales/de.json` i przetłumacz wartości.
2. W `index.js` zaimportuj plik, dodaj go do `messages` i `SUPPORTED_LOCALES`.
3. W `utils/format.js` dodaj kod do `INTL_LOCALES` (np. `de: 'de-DE'`).
4. Na backendzie dodaj język do `LANGUAGES` i wygeneruj `locale/de/...` (patrz backend README).
