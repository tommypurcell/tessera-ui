#!/usr/bin/env python3
"""Give every SwiftUI piece names of its own, so any two install into one Xcode target.

Files that are byte-identical in several pieces (the shared recording helpers) stay identical and
keep their names; everything else that two pieces both declare gets the piece's name in front.
Usage: namespace.py <registry/ios dir> [--write] [--extra piece:Name ...]
"""
import collections, hashlib, json, os, re, sys

root = sys.argv[1]
write = '--write' in sys.argv
extra = collections.defaultdict(set)     # piece:Name   a name swiftc reported that the scan cannot see
members = collections.defaultdict(set)   # piece:.name  an extension member (used as .name) two pieces both add
private_extensions = collections.defaultdict(set)   # piece:+Type  make "extension Type" private (single-file pieces)
for arg in sys.argv[2:]:
    if ':' in arg and not arg.startswith('--'):
        piece, name = arg.split(':', 1)
        if name.startswith('+'): private_extensions[piece].add(name[1:]); continue
        (members[piece].add(name[1:]) if name.startswith('.') else extra[piece].add(name))

PRIVATE_DECL = re.compile(r'^(?:@\w+(?:\([^)]*\))?\s+)*(?:private|fileprivate)\s+(?:(?:final|indirect|nonisolated)\s+)*'
                          r'(?:struct|class|enum|protocol|actor|typealias|func|let|var)\s+([A-Za-z_]\w*)', re.M)
DECL = re.compile(r'^(?:@\w+(?:\([^)]*\))?\s+)*(?:(?:public|internal|final|indirect|nonisolated)\s+)*'
                  r'(?:struct|class|enum|protocol|actor|typealias|func|let|var)\s+([A-Za-z_]\w*)', re.M)

def folder(slug): return ''.join(w[:1].upper() + w[1:] for w in slug.split('-'))

def renamed(name, prefix):
    if name.startswith(prefix): return name
    if re.fullmatch(r'[A-Z_]+', name):
        return re.sub(r'(?<!^)(?=[A-Z])', '_', prefix).upper() + '_' + name
    if name[0].isupper(): return prefix + name
    return prefix[0].lower() + prefix[1:] + name[0].upper() + name[1:]

def split_protected(source):
    """Yields (is_code, text): string literals are not code, everything else is."""
    out, i, start, n = [], 0, 0, len(source)
    while i < n:
        if source.startswith('"""', i):
            end = source.find('"""', i + 3); end = n if end < 0 else end + 3
        elif source[i] == '"':
            j = i + 1
            while j < n and source[j] != '"' and source[j] != '\n':
                j += 2 if source[j] == '\\' else 1
            end = min(j + 1, n)
        elif source.startswith('//', i):
            end = source.find('\n', i); end = n if end < 0 else end
            out.append((True, source[start:i])); out.append(('comment', source[i:end])); start = i = end; continue
        elif source.startswith('/*', i):
            end = source.find('*/', i); end = n if end < 0 else end + 2
            out.append((True, source[start:i])); out.append(('comment', source[i:end])); start = i = end; continue
        else:
            i += 1; continue
        out.append((True, source[start:i])); out.append((False, source[i:end])); start = i = end
    out.append((True, source[start:]))
    return out

def apply(source, mapping, member_names=()):
    if not mapping: return source
    # A member is renamed where it is used (.name) and where it is declared (var name / func name).
    members_pattern = '|'.join(map(re.escape, member_names)) or '(?!)'
    pattern = re.compile(r'(?:(?<![.\w$#@])|(?<=\.)(?=(?:' + members_pattern + r')(?!\w)))(' + '|'.join(sorted(map(re.escape, mapping), key=len, reverse=True)) + r')(?!\w)')
    def swap(code):
        def one(match):
            name = match.group(1)
            before, after = code[:match.start()], code[match.end():]
            if name[0].islower() and re.match(r'\s*:', after) and not re.search(r'\b(let|var)\s+$', before[-8:]):
                return name   # an argument label, not our global
            return mapping[name]
        return pattern.sub(one, code)
    # Comments are prose: type names follow the rename, lowercase words ("color", "speed") are left alone.
    type_names = {old: new for old, new in mapping.items() if old[0].isupper()}
    def swap_comment(text):
        return re.sub(r'(?<![.\w])(' + '|'.join(map(re.escape, type_names)) + r')(?!\w)', lambda m: type_names[m.group(1)], text) if type_names else text
    return ''.join(swap_comment(text) if kind == 'comment' else swap(text) if kind else text for kind, text in split_protected(source))

pieces = {}
for slug in sorted(os.listdir(root)):
    swift = os.path.join(root, slug, 'swift')
    if os.path.isfile(os.path.join(root, slug, 'registry.json')) and os.path.isdir(swift):
        pieces[slug] = {f: open(os.path.join(swift, f)).read() for f in sorted(os.listdir(swift)) if f.endswith('.swift')}

# Shared files: the same bytes under the same name in 2+ pieces.
groups = collections.defaultdict(list)
for slug, files in pieces.items():
    for filename, source in files.items():
        groups[(filename, hashlib.sha256(source.encode()).hexdigest())].append(slug)
shared = {}
for key, slugs in sorted(groups.items(), key=lambda kv: -len(kv[1])):
    # One shared version per filename: the most common one. Rarer versions become the piece's own.
    if len(slugs) > 1 and not any(other[0] == key[0] for other in shared):
        shared[key] = slugs
shared_rank = sorted(shared, key=lambda key: -len(shared[key]))

def owner_of(slug, filename):
    key = (filename, hashlib.sha256(pieces[slug][filename].encode()).hexdigest())
    return ('shared', key) if key in shared else ('piece', slug)

declared = collections.defaultdict(set)   # owner -> names
private_declared = collections.defaultdict(set)
for slug, files in pieces.items():
    for filename, source in files.items():
        owner = owner_of(slug, filename)
        code = ''.join(t for c, t in split_protected(source) if c is True)
        declared[owner].update(DECL.findall(code))
        private_declared[owner].update(PRIVATE_DECL.findall(code))
        if owner[0] == 'piece': declared[owner].update(extra[slug] | members[slug])

owners_of = collections.defaultdict(set)
for owner, names in declared.items():
    for name in names: owners_of[name].add(owner)

# A private top-level name still collides with the same name declared for the whole module elsewhere.
for owner, names in private_declared.items():
    for name in names:
        if any(other != owner for other in owners_of[name]):
            owners_of[name].add(owner)

mapping = collections.defaultdict(dict)   # owner -> {old: new}
for name, owners in owners_of.items():
    if len(owners) < 2 and not any(name in extra[o[1]] | members[o[1]] for o in owners if o[0] == 'piece'): continue
    keeper = next((('shared', key) for key in shared_rank if ('shared', key) in owners), None)
    for owner in owners:
        if owner == keeper: continue
        prefix = folder(owner[1]) if owner[0] == 'piece' else owner[1][0].replace('.swift', '')
        mapping[owner][name] = renamed(name, prefix)

taken_filenames = collections.Counter(f for files in pieces.values() for f in files)
report = []
for slug, files in pieces.items():
    piece_map = dict(mapping[('piece', slug)])
    for filename in files:
        owner = owner_of(slug, filename)
        if owner[0] == 'shared': piece_map.update(mapping[owner])
    manifest_path = os.path.join(root, slug, 'registry.json')
    manifest_text = open(manifest_path).read()
    manifest = json.loads(manifest_text)
    for filename, source in files.items():
        owner = owner_of(slug, filename)
        new_source = apply(source, mapping[owner] if owner[0] == 'shared' else piece_map, () if owner[0] == 'shared' else members[slug])
        for type_name in private_extensions[slug]:
            new_source = re.sub(r'^extension ' + re.escape(type_name) + r'\b', 'private extension ' + type_name, new_source, flags=re.M)
        new_filename = filename
        if owner[0] == 'piece' and taken_filenames[filename] > 1 and not filename.startswith(folder(slug)):
            new_filename = folder(slug) + filename
        if new_source != source or new_filename != filename:
            report.append(f'{slug}/{filename}' + (f' -> {new_filename}' if new_filename != filename else ''))
            if write:
                os.remove(os.path.join(root, slug, 'swift', filename))
                open(os.path.join(root, slug, 'swift', new_filename), 'w').write(new_source)
                for entry in manifest['files']:
                    if entry['path'] == f'swift/{filename}': entry['path'] = f'swift/{new_filename}'
        if new_filename != filename: piece_map_files = piece_map.setdefault('\0files', {}); piece_map_files[filename] = new_filename
    file_renames = piece_map.pop('\0files', {})
    # Prose in the manifest names the same types and files.
    prose_map = {old: new for old, new in piece_map.items() if old[0].isupper()}
    def fix_prose(text):
        for old, new in file_renames.items():
            text = re.sub(r'(?<![\w/])' + re.escape(old), new, text)
        for old, new in piece_map.items():   # functions are written name( in the prose
            if old[0].islower():
                text = re.sub(r'(?<![.\w])' + re.escape(old) + r'(?=\()', new, text)
        return apply(text, prose_map) if prose_map else text
    def walk(node):
        if isinstance(node, str): return fix_prose(node)
        if isinstance(node, list): return [walk(item) for item in node]
        if isinstance(node, dict): return {key: (value if key in ('path', 'command', 'video', 'poster', 'frame', 'post', 'repo', 'name', 'slug', 'title') else walk(value)) for key, value in node.items()}
        return node
    for key in ('integration', 'install'):
        manifest[key] = walk(manifest[key])
    new_manifest_text = json.dumps(manifest, indent=2, ensure_ascii=False) + '\n'
    if write and new_manifest_text != manifest_text:
        open(manifest_path, 'w').write(new_manifest_text)
    if piece_map: report.append(f'  {slug}: ' + ', '.join(f'{o}→{n}' for o, n in sorted(piece_map.items())))

print('\n'.join(report))
print(f'shared files kept as they are: ' + ', '.join(f'{key[0]} x{len(slugs)}' for key, slugs in sorted(shared.items(), key=lambda kv: -len(kv[1]))))
