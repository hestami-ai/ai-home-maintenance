"""THE UNICODE PIN'S REFERENCE MAP (Design F 8.8, Appendix P).

The general category of every code point but the surrogates, as Python's unicodedata gives it: the same map that
`verif/unicode-categories.ts` reads through a runtime's own regular expressions, cut into runs and hashed the same way.
It prints the Python and unicodedata versions, then each category's count and digest, then the whole map's digest:
the constants `8.8 THE UNICODE DATA` holds. The test never runs this script (the lead's answers-27, 2 (1)); it is kept
beside the test so that anyone can rebuild the constants and see where they came from.

A run is a maximal span of consecutive code points of one category; the surrogates (U+D800 to U+DFFF) break a span, as
they are absent from the string the runtime reads. Each run is written `<first>-<last>` in six upper-case hex digits;
a category's digest is the sha256 of its runs, one per line, in order; the whole map's digest is the sha256 of every
run, one per line in code point order, written `<first> <last> <category>`.

usage: python -I -X utf8 verif/unicode-categories.py
"""
import hashlib
import sys
import unicodedata

CATEGORIES = ['Lu', 'Ll', 'Lt', 'Lm', 'Lo', 'Mn', 'Mc', 'Me', 'Nd', 'Nl', 'No', 'Pc', 'Pd', 'Ps', 'Pe', 'Pi', 'Pf',
              'Po', 'Sm', 'Sc', 'Sk', 'So', 'Zs', 'Zl', 'Zp', 'Cc', 'Cf', 'Co', 'Cn']


def runs():
    out = []
    first, last, cat = None, None, None
    for cp in range(0x110000):
        if 0xD800 <= cp <= 0xDFFF:
            if first is not None:
                out.append((first, last, cat))
            first, last, cat = None, None, None
            continue
        c = unicodedata.category(chr(cp))
        if c not in CATEGORIES:
            sys.exit(f'U+{cp:04X}: category {c} is not one of the 29')
        if first is not None and c == cat and cp == last + 1:
            last = cp
            continue
        if first is not None:
            out.append((first, last, cat))
        first, last, cat = cp, cp, c
    out.append((first, last, cat))
    return out


def main():
    rs = runs()
    print(f'Python {sys.version.split()[0]}; unicodedata {unicodedata.unidata_version}')
    total = 0
    for c in CATEGORIES:
        mine = [(f, l) for f, l, k in rs if k == c]
        count = sum(l - f + 1 for f, l in mine)
        total += count
        digest = hashlib.sha256(''.join(f'{f:06X}-{l:06X}\n' for f, l in mine).encode('ascii')).hexdigest()
        print(f'{c} {count} {len(mine)} {digest[:16]}')
    whole = hashlib.sha256(''.join(f'{f:06X} {l:06X} {k}\n' for f, l, k in rs).encode('ascii')).hexdigest()
    print(f'code points {total}; runs {len(rs)}; whole map {whole}')


main()
