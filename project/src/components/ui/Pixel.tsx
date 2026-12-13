// One unit is one pixel. Adjacent runs of the same colour share an SVG path.
const tiles = {
  bar: [
    '...wwwwwww...aa.','..wpppppppw.aa..','..wwwwwwwwwaw...','...wppppppaw....',
    '....wpwwpaw.....','.....wppaw......','......waw.......','.......w........',
    '....y..w..a.....','...yyy.w.aaa....','....y..w..a.....','.......w........',
    '.....wwwww......','....aaaaaaa.....',
  ],
  classic: [
    'ww............ww','waw..........waw','waaw........waaw','.waaw......waaw.',
    '..waaw....waaw..','...waaw..waaw...','....waawwaaw....','.....waawa......',
    '...y..waaw..y...','...yywaawaayy...','....yyaw..yy....','...bbyy..yybb...',
    '..bb..y..y..bb..','.yb..........by.','yy............yy',
  ],
  afterski: [
    '.........w...a..','..a.....www.....','.......wwwwa....','....w.wwwwwaa...',
    '...wwwwawawaaa..','..wwaaabaabaaba.','.wawaaabbabbbba.','aaababbbbabbbbba',
    'bbbbbbbdbbbbbddd','.....wwww....w..','..addaawwa..aaa.','.adbaaaawaaaaaad',
    'bbdbbabdbbaabbdd','dddddddddddddddd',
  ],
  'can-cup': [
    '....www..ww.....','..wwwwwwwwww....','.wwwwwwwwwwww...',
    '.wawwwawwwwaw...','.wwayyywayyywwww','.wyywyyaayyowaww',
    '.wyywyyyyyyow..w','.wyywyyyyyyow..w','.wyywyyoyyyow..w',
    '.wyywyyoyyyowaww','.woyyyyoyyoowww.', '.woyooooyooow...',
    '.waaaaaaaaabw...','.wwwwwwwwwwww...','..bbbbbbbbbb....',
  ],
  derby: [
    '......ppppp.....','.....pwwpppp....','....pwwpppppp...','....pppdpdpdp...',
    '..aaaaapppppp...','.awaaaaappppp...','awaaaaaaapppp...',
    'aaadaadaapppp...','aaadaadaapppp...','aaaaaaaaapppppp.',
    'aaadddaaabbbpppp','aaaaaaaaab......','aabaaabaab......','ab..ab..ab......',
  ],
  wizard: [
    '...........yyyy..','.........bbbww...','........baab.....','.......bbabb...y.',
    '....y.bbbbbb..yy.','......byyyyb.yyyy','.....bbbbbbbb.yy.','...baaaaaaaab.o..',
    '..bbbbbbbbbbbbo..','....bdwwdwwdb.o..','....bdddddddboo..','...bbbaaaaabbwo..',
    '..babbbbybbbboo..','.baabbbyybbb..o..','bbbbbbbbbbaab.o..','..bbboobbbbbo.o..',
    '....ooo...ooo....',
  ],
  water: [
    '......wwww......','.....waaaaw.....','......waaw......','......waaw......',
    '.....wabbaw.....','....wa....aw....','...waaaaaaaaw...','..wawmaaaaaaaw..',
    '..wmawmmmmmmmw..','..wmawmmmmmmbw..','..wmmmmmmmmbbw..','...wmbbbbbbbw...',
    '....wwwwwwww....',
  ],
  flame: [
    '........o.......','.......oo.......','......oyoo......','.....oyyyo..o...',
    '...o.oyyyoooo...','..ooooyyyyyo.o..','..oyyyyyyyyyoo..','.oyyyyywwyyyyoo.',
    '.oyyyywwwyyyyyo.','.oyywwwwwwyyyo..','..oywwwwwwyyo...','...ooywwwyyo....','.....ooooo......',
  ],
  shield: [
    '.......ww.......','....wwwaawww....','.wwwaaaaaaaawww.','.waaaabbbbaaabw.',
    '.waabbbwwbbbabw.','.waabbwwwwbbabw.','.waabbbwwbbbabw.','..wabbbwwbbabw..',
    '..waabbbbbabbw..','...waabbbabbw...','....waaaaabw....','.....wwbbww.....','.......ww.......',
  ],
  magic: [
    '......p.....y...','.....ppp...yyy..','....ppppp...y...','..ppppwpppp.....',
    '...ppwwwpp......','....ppwpp.......','.....ppp....a...','......p....aaa..',
    '.......yy...a...','......yy........','..w..oo.........','.wwwoy..........',
    '..woo...........','..oo............',
  ],
};
const colors = { a:'#8fe9ff', b:'#6371ee', d:'#191333', w:'#fff8e6', y:'#ffcf52', o:'#ff7346', p:'#f585ce', m:'#34eacd' };
const art = Object.fromEntries(Object.entries(tiles).map(([name, rows]) => {
  const paths = Object.entries(colors).map(([c,fill]) => {
    const d = rows.map((row,y) => Array.from(row.matchAll(new RegExp(c+'+', 'g')),
      m => 'M'+m.index+' '+y+'h'+m[0].length+'v1H'+m.index+'Z').join('')).join('');
    return d && <path key={c} d={d} fill={fill}/>;
  });
  return [name,paths];
}));

export function Pixel({ name, className = '' }: { name: keyof typeof tiles; className?: string }) {
  return <svg viewBox={name === 'wizard' ? '0 0 17 17' : '0 0 16 15'} className={'pixel ' + className}
    shapeRendering="crispEdges" aria-hidden="true">{art[name]}</svg>;
}
