'use strict';
// Pevné body atlasu, nikoli odhad podle obdélníku. Prameny a meze: PREDANI TB-33.
globalThis.Cykly=(()=>{
 const codes={CS:'287 432 434 446 462 470 472 474 475 476 477 481 482 484 488 499 505 506 s1 s5 s16 s17 s22 s33 s36 s37 s38 s39 s41',PL:'223 410 s0',HU:'229',RO:'200',BG:'336',YU:'360 416 417 428 430 443 466',DD:'421',DE:'93 122 214 318 s2 s26 s34',AT:'155',FR:'19 281 286 375',GB:'25 164 169 340',IT:'95 116 168 231 256 449',NL:'284 379 s25',BE:'220',ES:'45 53 328',PT:'125',IE:'368',LU:'471',DK:'365',FI:'351',SE:'320 s7 s23',GR:'99',RU:'17 59 292 306 316 347 348 350 362 371 387 s4',SU:'132 173 181 211 268 331 355 358 364 372 403 412 415 418 426 435 439 s12 s20',CU:'175',CN:'6 15 24 30 31 33 39 55 61 71 74 81 83 85 87 102 104 111 114 117 121 123 126 134 138 139 142 145 152 153 156 159 160 174 176 180 183 186 187 191 192 193 198 199 201 217 222 228 232 234 235 237 241 243 265 267 272 289 317 319 326 327 349 356 373 385 388',US:'1 10 23 43 46 54 62 63 65 67 72 88 91 110 120 137 148 161 163 165 170 203 204 208 209 219 230 236 240 262 263 277 279 293 300 338 339 366 374 386 389 407 452 s3 s10 s11 s18 s31 s35 s40',JP:'0 14 100 127 144 167 190 210 s28',AS:'16 20 22 37 50 90 124 143 147 158 184 218 264 274 278 285 290 321 s27'};
 const ids=new Map();for(const [k,v] of Object.entries(codes))for(const n of v.split(' '))ids.set(n.startsWith('s')?n:'c'+n,k);
 const country=p=>ids.get(p?.id||p)||'';
 const cycles=[ // rok začátku, poslední modelový rok, oblast, úbytek poptávky, cenový tlak, zdroj
 [1923,1923,'DE DD',.20,.38,'Hyperinflation_in_the_Weimar_Republic','Německo · hyperinflace'],
 [1946,1946,'HU',.22,.44,'Hungarian_pengő','Maďarsko · hyperinflace'],
 [1929,1936,'US',.43,-.14,'Great_Depression','USA · krach na newyorské burze a hospodářská krize'],
 [1930,1933,'DE DD AT',.38,-.1,'Great_Depression_in_Germany','Krize ve střední Evropě'],
 [1930,1932,'GB',.21,-.07,'Great_Depression_in_the_United_Kingdom','Krize v Británii'],
 [1931,1936,'FR',.26,-.08,'Great_Depression_in_France','Krize ve Francii'],
 [1930,1935,'CS PL HU',.32,-.1,'Great_Depression','Pokles průmyslu a obchodu'],
 [1930,1934,'*',.19,-.06,'Great_Depression','Světový obchod za krize'],
 [1950,1972,'EU JP US',-.09,.02,'Post–World_War_II_economic_expansion','Poválečný hospodářský růst'],
 [1973,1975,'*',.1,.09,'1973_oil_crisis','První ropný šok'],
 [1979,1982,'*',.12,.11,'1979_oil_crisis','Druhý ropný šok'],
 [1997,1998,'AS',.23,.09,'1997_Asian_financial_crisis','Asijská finanční krize'],
 [2008,2011,'US EU',.21,-.05,'2008_financial_crisis','Finanční krize zasahuje banky'],
 [2009,2009,'*',.12,-.03,'2008_financial_crisis','Světová recese'],
 [2020,2021,'*',.41,.03,'COVID-19_recession','Pandemie omezuje cestování']
 ].map(([start,end,scope,loss,price,ref,title])=>({start,end,area:scope.split(' '),loss,price,ref,title}));
 const table=new Map();for(const c of cycles)for(let y=c.start;y<=c.end;y++){if(!table.has(y))table.set(y,[]);table.get(y).push(c)}
 const neutral={loss:0,price:0},cache=new WeakMap();
 function phase(y,p){if(!p||!table.has(y))return neutral;
  let a=cache.get(p);if(!a)cache.set(p,a=new Map());if(a.has(y))return a.get(y);
  const k=country(p);let x=neutral;
  for(const c of table.get(y)){
   if(c.area[0]==='*'){
    if(y<1940&&('US DE DD AT GB FR CS PL HU RU SU'.split(' ').includes(k)))continue;
   }else if(!c.area.includes(k)&&!(c.area.includes('EU')&&Chronicle.region(p)==='europe'))continue;
   const factor=c.start===1929&&y===1929?.32:y>c.start+2||y===2021?.53:1;
   x={...c,loss:c.loss*factor,price:c.price*factor};break;
  }a.set(y,x);return x;
 }
 const intensity=s=>s.safety.accidents?[.38,.68,.85,1][s.market.difficulty]:.08;
 const bloc=k=>['DD','CS','PL','HU','RO','BG','RU','SU'].includes(k);
 function border(y,a,b){if(!a||!b)return 1;if(a===b)return 1;
  if(y>=1948&&y<1990&&bloc(a)!==bloc(b)&&![a,b].includes('YU'))return .32;
  if(y===1990&&[a,b].includes('DD')&&[a,b].includes('DE'))return 1.08;
  if(y>=1991&&y<=1993&&[a,b].some(k=>['YU','RU','SU'].includes(k)))return .86;
  const euro='DE DD FR IT BE LU NL IE PT ES AT FI'.split(' '),both=l=>l.includes(a)&&l.includes(b);
  if(y>=1999&&both(euro))return 1.13;
  if(y>=1993&&both(['DE','DD','FR','IT','BE','LU','NL','IE','PT','ES','DK','GR',...y<2021?['GB']:[],...y>=1995?['AT','FI','SE']:[],...y>=2004?['CS','HU','PL']:[],...y>=2007?['RO','BG']:[]]))return 1.08;
  return 1;
 }
 function route(s,l,price=false){if(s.market.classic&&!s.hra33)return 1;const y=Economy.year(s);if(!table.has(y)&&y<1948)return 1;
  const a=Transport.stop(s,l.a)?.pid,b=Transport.stop(s,l.b)?.pid,x=phase(y,Transport.place(a)),z=phase(y,Transport.place(b));
  const scale=intensity(s);if(price)return 1+scale*(x.price+z.price)/2;
  const loss=(x.loss+z.loss)/2,human=l.cargo===Transport.people;
  return (1-loss*scale*(human?1.15:y===2020?.26:.78))*(1+(border(y,country(a),country(b))-1)*scale);
 }
 function risk(s){if(s.market.classic&&!s.hra33)return 0;const y=Economy.year(s);if(!table.has(y))return 0;let r=0;
  function read(o){const c=phase(y,Transport.place(o.pid));if(c.loss>0)r=Math.max(r,c.loss,c.price)}
  s.stops.forEach(read);s.assets.forEach(read);if(!s.stops.length&&!s.assets.length)read({pid:World.get(Market.names[s.market.bot??0][3]).id});return r*intensity(s);
 }
 const limit=s=>Math.max(50000,50000*Math.floor(Market.rules(s).limit/50000*(1-(risk(s)>.08?risk(s):0))));
 const rent=(s,p)=>1-phase(Economy.year(s),p).loss*intensity(s)*.86;
 function news(s,p,put){const y=Economy.year(s),c=phase(y,p),next=phase(y+1,p);
  if(next.start===y+1&&next.loss>0||y===1928)put('Hospodářství','Výhled hry · riziko pro rok '+(y+1),(next.title||'USA · riziko na burze')+'. Ponech hotovost a sniž dluh. Výhled je herní nápověda, nikoli dobová předpověď.',0);
  if(c.title&&![1973,1979].includes(y))put('Hospodářství',y===c.start?c.title:'Vývoj trhu · '+p.name,(y===1929?'V říjnu se v New Yorku propadly akcie. ':'')+(c.loss>0?'Ve hře ubývá cest a banky omezují úvěry. ':'Ve hře přibývá zakázek. ')+`Místní poptávka proti běžnému roku: ${Math.round(100*(1-c.loss*intensity(s)))} %. `+(y>=1929&&y<=1936?'S nezaměstnaností se méně dojíždí.':''),0);
 }
 return {codes,country,cycles,phase,route,risk,limit,rent,news,border};
})();
