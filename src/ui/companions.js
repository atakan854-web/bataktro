// Dawn Run companions. One character per pixel, with a navy keyline.
const palette = {
  b: '#182432',
  w: '#fff1c1',
  y: '#ffce57',
  o: '#f38841',
  r: '#c84632',
  l: '#b2e379',
  g: '#50b598',
  t: '#297581',
  s: '#bce8e3',
  v: '#968bce',
  p: '#ee94b3',
};
const stamps = {
  minnow: [
    '             ss  ',
    '       ggg    s  ',
    '      gggt  s    ',
    'gg    ttsssss    ',
    'sgg ttsswwwwss   ',
    ' sgggggggsbbwws  ',
    '  sggtgsgsbwwww  ',
    '  ytgggggsbbwwwy ',
    ' yygttggggssss   ',
    'oy     wwwwy     ',
    '       oyy       ',
    '        o        ',
  ],
  rook: [
    '  y    y    y   ',
    '  ys   ys   ys  ',
    '  sswssswsssw   ',
    '  tssssssssst   ',
    '   ttttttttt    ',
    '    swsssst     ',
    '    ssbwbss     ',
    '    ssbwbss     ',
    '   tstssssst    ',
    '   tyyroyyyt    ',
    '  tssssswsstt   ',
    '  ttttttttttt   ',
  ],
  moth: [
    '  w          w  ',
    '   v        v   ',
    ' ww  v    v  ww ',
    ' wyww yyyy wwyw ',
    ' vvyyvbyybvyyvv ',
    '  vbbpyyyypbbv  ',
    '  pyyvvoovvyyp  ',
    '   ppvoooovpp   ',
    '  wwvvyyooyvvww ',
    '  vyyvvyyvvyyv  ',
    '   vvv oo vvv   ',
    '   w        w   ',
  ],
  twin: [
    '   ssss    yyyy  ',
    '  swwssg  ywwyyo ',
    ' sw   ggyyo   oo ',
    ' sw  ggyyoo   ro ',
    '  ssgg yy ooorr  ',
    '   gg  oo  orr   ',
    '  gggy yy ssgg   ',
    ' ssggyy  ssssgg  ',
    ' ss  yy  ss  tg  ',
    '  sssy   sssgg   ',
    '   gt     gt     ',
  ],
  fox: [
    '  o          o  ',
    '  yo        oy  ',
    '  yro      ory  ',
    '  ybroooooorby  ',
    '  ooyooooooyoo  ',
    ' ooowwoooowwooo ',
    '  rbboooooobbr  ',
    ' wwwboooooobwww ',
    '  wwwwoooowwww  ',
    '   wwwwbbwwww   ',
    '     wwwwww     ',
    '       ww       ',
  ],
  thief: [
    '          s     ',
    '      ttt  s    ',
    '     tssbt      ',
    '     ttbwt yy   ',
    '      ttttyy    ',
    '     gttwww   y ',
    '   ggggtwww  ywy',
    '  tsggtwwww   o ',
    ' ttggttttt      ',
    ' tt  t yy       ',
    't     o  o      ',
  ],
  smith: [
    '       ssss     ',
    '      sswsss    ',
    '     sswssttt   ',
    '     tssstttt   ',
    '      ttttyt    ',
    '       oo  y    ',
    '   y  oo     y  ',
    '     ro   y     ',
    ' sswwwwwwwwwwws ',
    '  tssssssssttt  ',
    '    tttgtt      ',
    '   tssttstt     ',
  ],
  star: [
    '      y         ',
    '  y   w    y    ',
    '     ywy     ss ',
    '  ywwwwwy   ss  ',
    '     yw   ss    ',
    '    s y ss      ',
    '   s   ss   y   ',
    '  ss svvvv      ',
    ' ss vvvyyvv     ',
    ' ss vvyyyyv     ',
    '  s  vvvvv      ',
    '   ssss       y ',
  ],
};
function print(rows) {
  const colors = {};
  const width = Math.max(...rows.map((row) => row.length));
  rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (palette[c]) colors[c] = (colors[c] || '') + 'M' + (x + 1) + ' ' + (y + 1) + 'h1v1h-1Z';
    }),
  );
  return (
    '<svg aria-hidden="true" class="companion" viewBox="0 0 ' +
    (width + 2) +
    ' ' +
    (rows.length + 2) +
    '" shape-rendering="crispEdges"><path stroke="#13242b" stroke-width="1.6" d="' +
    Object.values(colors).join('') +
    '"/>' +
    Object.entries(colors)
      .map(([c, d]) => '<path fill="' + palette[c] + '" d="' + d + '"/>')
      .join('') +
    '</svg>'
  );
}
const images = Object.fromEntries(Object.entries(stamps).map(([k, rows]) => [k, print(rows)]));
export const companion = (id) => images[id];
