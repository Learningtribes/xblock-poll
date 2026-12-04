"""Completeness and consistency checks for the locales the XBlock officially supports."""
import ast
import gettext
import json
import re
import unittest
from pathlib import Path

import yaml

POLL_ROOT = Path(__file__).resolve().parents[2] / 'poll'
TRANSLATIONS = POLL_ROOT / 'translations'
JS_TRANSLATIONS = POLL_ROOT / 'public' / 'js' / 'translations'

# locale directory -> (JS catalog directory, expected number of plural forms)
REQUIRED_LOCALES = {
    'de_DE': ('de_de', 2),
    'es_419': ('es_419', 2),
    'fr': ('fr', 2),
    'it_IT': ('it_it', 2),
    'pt_BR': ('pt_br', 2),
    'zh_CN': ('zh_cn', 1),
}

PLACEHOLDER = re.compile(r'%\([a-z_]+\)s|\{[a-z_]+\}|%s')
JS_CATALOG = re.compile(r'const newcatalog = (\{.*?\n  \});', re.DOTALL)


def parse_po(path):
    """Return {msgid: {'msgid_plural', 'msgstr': [..], 'fuzzy'}} for the non-header entries of a .po file."""
    entries, current, field, fuzzy = {}, None, None, False

    def flush():
        if current is not None and current['msgid']:
            entries[current['msgid']] = current

    for raw in path.read_text(encoding='utf-8').splitlines():
        line = raw.strip()
        if line.startswith('#,') and 'fuzzy' in line:
            fuzzy = True
        elif line.startswith('msgid_plural '):
            current['msgid_plural'] = ast.literal_eval(line[len('msgid_plural '):])
            field = 'msgid_plural'
        elif line.startswith('msgid '):
            flush()
            current = {
                'msgid': ast.literal_eval(line[len('msgid '):]), 'msgid_plural': None, 'msgstr': [], 'fuzzy': fuzzy,
            }
            field, fuzzy = 'msgid', False
        elif line.startswith('msgstr'):
            current['msgstr'].append(ast.literal_eval(line.split(' ', 1)[1]))
            field = 'msgstr'
        elif line.startswith('"') and current is not None:
            value = ast.literal_eval(line)
            if field == 'msgstr':
                current['msgstr'][-1] += value
            else:
                current[field] += value
    flush()
    return entries


class TranslationCatalogTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.source = {kind: parse_po(TRANSLATIONS / 'en' / 'LC_MESSAGES' / f'{kind}.po') for kind in ('text', 'textjs')}

    def test_translation_directories_match_config(self):
        config = yaml.safe_load((TRANSLATIONS / 'config.yaml').read_text(encoding='utf-8'))
        configured = set(config['locales'])
        on_disk = {path.name for path in TRANSLATIONS.iterdir() if path.is_dir()}
        self.assertEqual(on_disk, configured)
        self.assertLessEqual(set(REQUIRED_LOCALES), configured)
        self.assertEqual(
            {path.name for path in JS_TRANSLATIONS.iterdir() if path.is_dir()},
            {locale.lower() for locale in configured},
        )

    def test_source_catalogs_have_the_strings_used_by_the_ui(self):
        self.assertIn('View results', self.source['textjs'])
        self.assertIn('Hide results', self.source['textjs'])
        self.assertNotIn('noun', self.source['textjs'])

    def test_required_locales_are_complete(self):
        for locale, (_, plural_forms) in REQUIRED_LOCALES.items():
            for kind, source in self.source.items():
                translated = parse_po(TRANSLATIONS / locale / 'LC_MESSAGES' / f'{kind}.po')
                with self.subTest(locale=locale, catalog=kind):
                    self.assertEqual(set(translated), set(source), 'catalog is out of sync with the English source')
                    for msgid, entry in translated.items():
                        self.assertFalse(entry['fuzzy'], msgid)
                        forms = entry['msgstr']
                        self.assertEqual(len(forms), plural_forms if source[msgid]['msgid_plural'] else 1, msgid)
                        allowed = set(PLACEHOLDER.findall(msgid + (source[msgid]['msgid_plural'] or '')))
                        for form in forms:
                            self.assertTrue(form.strip(), msgid)
                            self.assertLessEqual(set(PLACEHOLDER.findall(form)), allowed, msgid)

    def test_compiled_python_catalogs_match_po_files(self):
        for locale in REQUIRED_LOCALES:
            with self.subTest(locale=locale):
                with open(TRANSLATIONS / locale / 'LC_MESSAGES' / 'text.mo', 'rb') as mo_file:
                    catalog = gettext.GNUTranslations(mo_file)._catalog
                for msgid, entry in parse_po(TRANSLATIONS / locale / 'LC_MESSAGES' / 'text.po').items():
                    if entry['msgid_plural']:
                        self.assertEqual(catalog[(msgid, 0)], entry['msgstr'][0], msgid)
                    else:
                        self.assertEqual(catalog[msgid], entry['msgstr'][0], msgid)

    def test_compiled_js_catalogs_match_po_files(self):
        for locale, (js_dir, _) in REQUIRED_LOCALES.items():
            with self.subTest(locale=locale):
                content = (JS_TRANSLATIONS / js_dir / 'textjs.js').read_text(encoding='utf-8')
                catalog = json.loads(JS_CATALOG.search(content).group(1))
                expected = parse_po(TRANSLATIONS / locale / 'LC_MESSAGES' / 'textjs.po')
                self.assertEqual(set(catalog), set(expected))
                for msgid, entry in expected.items():
                    expected_value = entry['msgstr'] if entry['msgid_plural'] else entry['msgstr'][0]
                    self.assertEqual(catalog[msgid], expected_value, msgid)
