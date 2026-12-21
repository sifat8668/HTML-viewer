# Prints the top-level functions and constants of a big dense file with their line numbers.
# usage: python3 dev-tools/outline.py index.html 264 1000 100   (file, first line, last line, width)
import re,sys
f=sys.argv[1]; a=int(sys.argv[2]); b=int(sys.argv[3]); w=int(sys.argv[4]) if len(sys.argv)>4 else 100
pat=re.compile(r'^(async )?function [A-Za-z_$0-9]+|^(const|let|var) [A-Za-z_$0-9]+ ?=|^/\*[a-z0-9-]+\*/')
for i,l in enumerate(open(f,encoding='utf8'),1):
    if a<=i<=b and pat.match(l): print(i, l.rstrip('\n')[:w])
