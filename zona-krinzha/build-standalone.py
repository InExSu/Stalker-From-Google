#!/usr/bin/env python3
"""Bundle this game's fixed, acyclic static ES module graph to a classic-script HTML.

No JS compiler, network, eval, importmap or data: module URL at runtime.
Intentionally fail on unsupported syntax/dependencies; not a general JS bundler.
The local pinned Three.js source and MIT license are embedded verbatim apart from exports.
"""
from pathlib import Path
import re
import sys

ROOT=Path(__file__).resolve().parent
MODULES=[
    ('three','vendor/three.module.js'), ('controls','controls.mjs'),
    ('persistence','persistence.mjs'), ('layout','layout.mjs'),
    ('story','story.mjs'), ('patrol','patrol.mjs'), ('npc_art','npc-art.mjs'),
    ('district_west','district-west.mjs'), ('district_north','district-north.mjs'),
    ('world','world.mjs'), ('game','game.mjs'),
]
NAMES={'three':'three',**{'./'+path:name for name,path in MODULES if name!='three'}}
IDENT=r'[A-Za-z_$][\w$]*'
def bundle():
    defined=set()
    blocks=[]
    for name,file in MODULES:
        source=(ROOT/file).read_text(encoding='utf-8')
        exports=[]
        if name=='three':
            # r169 has a single terminal named-export list, with optional aliases.
            match=re.search(r'^export\s*\{([^{}]*)\};\s*\Z',source,re.M)
            if not match: raise ValueError('Three.js named-export layout changed')
            for item in match[1].split(','):
                fields=item.strip().split()
                if len(fields)==1 and re.fullmatch(IDENT,fields[0]): exports.append(fields[0])
                elif len(fields)==3 and fields[1]=='as' and all(re.fullmatch(IDENT,x) for x in (fields[0],fields[2])): exports.append(fields[2]+':'+fields[0])
                else: raise ValueError('Unsupported Three.js export: '+item)
            source=source[:match.start()]
        else:
            def import_line(match):
                bindings,dep=match[1].strip(),NAMES[match[2]]
                if dep not in defined: raise ValueError('Dependency order/cycle: '+dep)
                if re.fullmatch(r'\* as '+IDENT,bindings): return 'const '+bindings[5:]+'=modules.'+dep+';'
                if re.fullmatch(r'\{\s*'+IDENT+r'(?:\s*,\s*'+IDENT+r')*\s*\}',bindings): return 'const '+bindings+'=modules.'+dep+';'
                raise ValueError('Unsupported import: '+bindings)
            source=re.sub(r'^import\s+([^\n]+?)\s+from\s+[\'"]([^\'"]+)[\'"];\s*$',import_line,source,flags=re.M)
            def declare(match):
                exports.append(match[2])
                return match[1]+' '+match[2]
            # story.mjs declares the two pairs of key strings in single const statements.
            for a,b in re.findall(r"^export const ("+IDENT+r")='[^']*',("+IDENT+r")='[^']*';$",source,re.M): exports.append(b)
            source=re.sub(r'^export\s+(function|const)\s+('+IDENT+r')',declare,source,flags=re.M)
            if name=='game' and exports!=['boot']: raise ValueError('Game module must export boot')
        if not exports or re.search(r'^\s*(?:import|export)\s+',source,re.M): raise ValueError('Unsupported module format: '+file)
        if re.search(r'</script',source,re.I): raise ValueError('Unexpected script-close sequence: '+file)
        blocks.append('modules.'+name+'=(function(){\n"use strict";\n'+source+'\nreturn {'+','.join(exports)+'};\n})();\n')
        defined.add(name)
    return '<script>\n(function(){\n"use strict";\ntry{\nvar modules=Object.create(null);\n'+''.join(blocks)+'\nwindow.zonaLaunch.run(modules.game.boot);\n}catch(error){window.zonaLaunch.unavailable(error);}\n})();\n</script>'

def main(out):
    html=(ROOT/'index.html').read_text(encoding='utf-8')
    css=(ROOT/'style.css').read_text(encoding='utf-8')
    license=(ROOT/'vendor/THREE-LICENSE.txt').read_text(encoding='utf-8')
    html,n=re.subn(r'<script type="importmap">.*?</script>','',html,count=1)
    if n!=1: raise ValueError('Expected exactly one import map')
    link='<link rel="stylesheet" href="./style.css">'
    if html.count(link)!=1: raise ValueError('Expected one stylesheet')
    html=html.replace(link,'<style>'+css+'</style>')
    html=html.replace('</head>','<script type="text/plain" id="three-license">Three.js 0.169.0 / r169\n'+license+'</script>\n</head>')
    html,n=re.subn(r'<script type="module">[^<]*</script>',lambda _:bundle(),html,count=1)
    if n!=1: raise ValueError('Expected one module bootstrap')
    if 'type="importmap"' in html or 'type="module"' in html or 'data:text/javascript' in html: raise ValueError('Unbundled script')
    Path(out).write_text(html,encoding='utf-8')
    print(Path(out).stat().st_size,'bytes')

if __name__=='__main__':
    if len(sys.argv)!=2: raise SystemExit('Usage: python3 build-standalone.py OUTPUT.html')
    main(sys.argv[1])
