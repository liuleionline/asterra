"""Original display lettering and the compass device shared by the film and interface."""
import json
# Uppercase monumental roman, in a 100-unit cap height. Each letter is authored
# rather than relying on system Latin fonts. Double contours use even-odd fill.
SHAPES={
'A':"""M 1 100 L 1 98 C 8 97.7 11.5 95 15 87 L 51 -2 L 53 -2 L 90 87 C 93.4 95 96.5 97.6 104 98 L 104 100 L 67 100 L 67 98 C 76 97.6 78 95.1 75.1 87.9 L 66.9 67.6 L 28.6 67.6 L 21.1 87.1 C 18.1 95.2 19.9 97.6 31 98 L 31 100 Z M 30.5 62.9 L 64.9 62.9 L 47.5 20.4 Z""",
'S':"""M 64 2 C 63.3 9 63.3 15.8 63.5 24.3 L 61.2 24.3 C 59.4 11.1 51.1 3.2 37.3 3.2 C 26 3.2 17.1 9.1 17.1 19.4 C 17.1 30.8 27.2 36.1 40 42.6 C 56.8 50.9 69.5 58.3 69.5 74.1 C 69.5 91.5 55.4 102.1 35.4 102.1 C 24.2 102.1 13.3 99.2 5.3 94.7 L 4.1 70.6 L 6.6 70.6 C 9.1 87.5 18.9 97.2 35.7 97.2 C 49.1 97.2 58.8 90.3 58.8 79.2 C 58.8 68 50 62.5 33.1 53.8 C 18.1 46.1 6.7 38.3 6.7 24.4 C 6.7 8.8 20 -1.8 38.3 -1.8 C 49 -1.8 53.9 2 64 2 Z""",
'T':"""M 3.4 -2.2 L 5.4 -2.2 Q 11.1 0 20.7 0 L 74.4 0 Q 84.8 0 90.5 -2.2 L 92.4 -2.2 L 93.6 21 L 91.2 21 C 89 10.6 85.8 5.5 74.3 5.5 L 54.4 5.5 L 54.4 84.2 C 54.4 96 56.1 97.2 68.9 98 L 68.9 100 L 27 100 L 27 98 C 39.3 97.2 41.5 95.9 41.5 84.2 L 41.5 5.5 L 21.2 5.5 C 10.1 5.5 6.4 10.9 4.6 21 L 2.1 21 Z""",
'E':"""M 1.8 0 L 70 0 Q 75.9 0 78.5 -1.8 L 79.5 20.1 L 77.1 20.1 C 75 6.9 68.5 5.2 56.4 5.2 L 27.2 5.2 L 27.2 45.8 L 51.7 45.8 C 63.3 45.8 65.2 42 66.6 33 L 68.9 33 L 68.9 64 L 66.6 64 C 65.6 53.3 63.1 50.9 51.7 50.9 L 27.2 50.9 L 27.2 83.8 C 27.2 93.4 29.8 94.9 39.3 94.9 L 56.7 94.9 C 72.2 94.9 76.2 91.5 81.2 77.2 L 83.7 77.2 L 79.3 100 L 1.8 100 L 1.8 98 C 12.1 97.3 14.4 95.4 14.4 85.1 L 14.4 15.1 C 14.4 5 12.1 2.8 1.8 2 Z""",
'R':"""M 1.6 0 L 41.4 0 C 65.8 0 78.3 9.8 78.3 26.2 C 78.3 39.8 68.8 49 54.5 52.4 C 61.1 62.9 70.5 76.9 79.9 87.6 C 86.4 94.7 91.4 97.4 99.5 98.3 L 99.7 100.3 Q 93 101 87.9 100.4 C 74.3 99.8 68.2 96.2 60.4 84.9 C 52.8 73.9 47.1 64.8 40.4 54.9 L 27.1 54.9 L 27.1 85 C 27.1 95.6 29.6 97.4 40.2 98 L 40.2 100 L 1.6 100 L 1.6 98 C 12 97.1 14.3 95.4 14.3 85 L 14.3 15 C 14.3 4.8 12.2 2.8 1.6 2 Z M 27.1 5.5 L 27.1 50.1 L 38.7 50.1 C 55.6 50.1 64.7 41.5 64.7 27.3 C 64.7 12.9 55.9 4.8 39.2 4.8 Q 31 4.8 27.1 5.5 Z"""
}
letters=[(0,'A',105),(140,'S',74),(255,'T',96),(392,'E',85),(519,'R',100),(652,'R',100),(772,'A',105)]
def word():
    s=''.join('<path transform="translate(%s 0)" d="%s"/>'%(x,SHAPES[g]) for x,g,_ in letters)
    return '<svg class="atlasWord" aria-hidden="true" viewBox="-2 -4 881 108" fill="currentColor" fill-rule="evenodd">'+s+'</svg>'
def glyph():
    return '''<svg class="atlasDevice" viewBox="0 0 112 112" aria-hidden="true" fill="none" stroke="currentColor">
    <g stroke-width="1.65"><circle cx="56" cy="56" r="43.3"/><circle cx="56" cy="56" r="36.9" stroke-dasharray="1.14 4.66" stroke-width="2.6" opacity=".74"/>
    <ellipse cx="56" cy="56" rx="52" ry="16.5" transform="rotate(-32 56 56)" stroke-width="1.28"/></g>
    <path d="M56 2 L61.5 48.5 L96 56 L61.5 61.5 L56 110 L50.5 61.5 L16 56 L50.5 48.5 Z" fill="currentColor" stroke="none"/>
    <path d="M33 33L79 79 M79 33L33 79" stroke-width="2.2"/>
    <circle cx="56" cy="56" r="6" fill="#151c2d" stroke="none"/><circle cx="56" cy="56" r="3" fill="currentColor"/>
    <circle cx="89.5" cy="27.8" r="3.2" fill="currentColor"/></svg>'''
def lockup():
    return glyph()+'<span class="atlasLockup">'+word()+'<span class="cnMark"><i></i>星临<i></i></span></span>'
def letter_json():
    return json.dumps([SHAPES,letters],ensure_ascii=False,separators=(',',':'))
