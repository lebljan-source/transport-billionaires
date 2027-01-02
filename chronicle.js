'use strict';
// Atlas p.pop je orientační současná velikost, nikoli výsledek historického sčítání.
// Nezměnit ID (zálohy), nerozlišovat sídla jen podle názvu (dvě Sydney).
globalThis.Chronicle=(()=>{
 const key=p=>p.name==='Sydney'&&p.lat>0?'Sydney NS':p.name;
 const cz='Praha|Brno|Ostrava|Plzeň|Liberec|Olomouc|České Budějovice|Hradec Králové|Pardubice|Ústí nad Labem|Zlín|Kladno|Jihlava|Karlovy Vary|Kolín|Beroun|Kralupy nad Vltavou'.split('|');
 // USA, město v administrativních hranicích, decenální sčítání. Ostatní řady
 // jsou ODHADY v tisících (1900, 1910, …, 2020); hranice nejsou sjednocené.
 const census={
 'New York':[3437202,4766883,5620048,6930446,7454995,7891957,7781984,7894862,7071639,7322564,8008278,8175133,8804190],
 Chicago:[1698575,2185283,2701705,3376438,3396808,3620962,3550404,3366957,3005072,2783726,2896016,2695598,2746388],
 'Los Angeles':[102479,319198,576673,1238048,1504277,1970358,2479015,2816061,2966850,3485398,3694820,3792621,3898747]
 };
 const estimates={
 Praha:[515,617,677,849,930,934,1006,1079,1183,1215,1170,1258,1335],
 Brno:[139,170,222,284,310,284,318,344,371,388,377,371,382],
 Ostrava:[88,120,143,164,188,216,255,298,323,328,317,304,285],
 Plzeň:[68,81,92,115,125,124,141,153,172,174,165,169,175],
 Liberec:[56,64,68,78,80,66,79,84,97,102,99,102,104],Olomouc:[43,51,58,66,69,64,80,89,101,106,103,101,100],
 'České Budějovice':[40,45,49,57,60,55,65,77,89,97,97,95,95],
 'Hradec Králové':[22,29,34,50,54,57,67,80,95,100,98,94,93],Pardubice:[26,31,37,48,54,55,65,78,92,95,91,90,92],
 'Ústí nad Labem':[46,58,65,79,82,66,72,80,89,98,95,95,92],Zlín:[3,4,5,21,40,44,55,66,77,84,81,76,75],
 Kladno:[33,38,41,44,46,49,55,63,71,72,71,69,69],Jihlava:[25,27,29,32,34,31,36,43,50,52,51,51,51],
 'Karlovy Vary':[35,44,49,54,57,42,50,53,57,56,53,51,48],Kolín:[15,17,19,21,23,22,25,29,32,32,31,31,32],
 Beroun:[10,11,12,14,15,14,16,17,18,18,17,19,20],'Kralupy nad Vltavou':[6,8,10,12,13,12,13,15,17,17,17,18,18],
 Londýn:[6500,7160,7390,8100,8550,8200,8000,7530,6810,6800,7140,8050,9000],
 Sydney:[480,630,900,1200,1350,1690,2130,2800,3200,3650,4050,4600,5350],
 Paříž:[2710,2890,2910,2890,2800,2850,2790,2600,2180,2150,2130,2240,2150],
 Berlín:[1890,2070,3880,4330,4340,3340,3270,3210,3050,3430,3380,3460,3660],
 Vídeň:[1770,2080,1840,1870,1770,1610,1630,1620,1530,1500,1550,1710,1910],
 Varšava:[690,780,930,1170,1290,820,1140,1310,1600,1650,1670,1720,1790],
 Moskva:[1100,1500,1030,2450,4200,5350,6130,7190,8140,8980,10100,11500,12600],
 Tokio:[1450,2200,3700,5300,7350,6280,9680,11400,11600,11900,12100,13200,14000],
 Šanghaj:[600,1200,2300,3150,4200,5500,7000,10800,11500,13300,16400,23000,24900],
 Peking:[800,850,900,1300,1650,2300,3900,4900,5600,6700,10100,16600,20400],
 'São Paulo':[240,375,580,890,1330,2200,3780,5920,8490,9650,10430,11250,11600],
 'Rio de Janeiro':[810,940,1160,1510,1760,2380,3310,4250,5090,5480,5860,6320,6500],
 'Buenos Aires':[820,1300,1650,2160,2450,3000,2970,2970,2920,2970,2780,2890,3100],
 'Ciudad de México':[345,470,615,1030,1450,3050,4870,6870,8830,8240,8610,8850,9210],
 Káhira:[570,680,820,1000,1450,2100,3330,5100,7400,9900,13600,16900,20900],
 Lagos:[42,70,100,125,170,325,760,1400,2570,4800,7300,10700,14400],
 Nairobi:[2,15,24,49,80,140,270,530,860,1400,2250,3300,4600],
 Singapur:[230,300,420,550,750,1020,1650,2070,2410,3050,4030,5080,5690],
 Toronto:[210,380,520,630,670,1080,1800,2600,3000,3900,4700,5500,6200],
 Melbourne:[490,590,760,990,1110,1340,1830,2500,2820,3150,3470,4100,5100],
 Dubai:[10,12,18,20,22,25,40,90,275,475,860,1910,3400],Shenzhen:[12,15,18,20,23,26,30,35,330,1680,7010,10360,17560],
 Brasília:[0,0,0,0,0,0,140,540,1180,1600,2050,2570,3050],Canberra:[0,0,2,9,13,20,55,140,224,290,315,360,430],
 'Las Vegas':[0,1,2,5,8,25,64,126,165,258,478,584,642],Miami:[2,5,30,111,172,249,292,335,347,359,362,400,442],
 Phoenix:[6,11,29,48,65,107,439,581,790,983,1321,1446,1608],Detroit:[286,466,994,1569,1623,1850,1670,1511,1203,1028,951,714,639]
 };
 estimates.Singapore=estimates.Singapur;delete estimates.Singapur;
 // Začátek městské výstavby / založení, nikoli první osídlení území.
 const start={Brasília:1956,Canberra:1913,'Las Vegas':1905,'Tel Aviv':1909,'New Delhi':1911,Islamabad:1960,Abuja:1980,Naypyidaw:2002,Belmopan:1967,Goiânia:1933,Anchorage:1914,'Port Harcourt':1912,Amaravati:2015};
 function region(p){if(p.eu)return 'europe';const {lat:y,lon:x}=p;
  if(x < -30)return y>=25||x< -113&&y>20?'north':'latin';
  if(x>108&&y< -9||x< -150&&y<0)return 'pacific';
  if(y>35&&x<40||y>52&&x<62)return 'europe';
  if(x<52&&y<36&&!(y>12&&x>35))return 'africa';
  return x<67?'west':'east';
 }
 const ratio={europe:[32,39,42,51,54,51,63,76,88,95,96,98,100],north:[8,12,17,24,27,34,45,56,65,73,84,93,100],latin:[3,4,5,7,10,15,23,34,48,62,77,89,100],africa:[1,1.3,1.7,2,3,5,8,13,21,34,50,72,100],east:[4,5,6,8,10,12,17,23,31,43,59,80,100],west:[3,4,5,6,7,9,13,19,28,40,56,76,100],pacific:[7,9,12,16,20,26,34,46,57,68,78,88,100]};
 const table=new Map();
 function series(p){if(table.has(p))return table.get(p);
  if(p.eu){const data=Evropa.series(p,p.id[0]==='c'?estimates[key(p)]:null);table.set(p,data);return data}
  const k=key(p),from=start[k]||1900,profile=ratio[region(p)],data=[];
  for(let i=0;i<13;i++){
   const year=1900+10*i,base=p.pop*profile[i]/100;
   const n=census[k]?.[i]??(estimates[k]?estimates[k][i]*1000:base*(from>1900?Math.max(0,(year-from)/(2020-from)):1));
   data.push({year,pop:year<from?0:Math.round(n),estimate:!census[k]});
  }
  if(from>1900&&!data.some(q=>q.year===from))data.push({year:from,pop:500,estimate:true});
  if(from>1900)for(const v of data)if(v.year===from)v.pop=Math.max(500,v.pop);
  for(let year=2030;year<=2150;year+=10)data.push({year,pop:Math.round(data[12].pop*(1+Math.log1p((year-2020)/85)*.65)),estimate:true,scenario:true});
  data.sort((a,b)=>a.year-b.year);table.set(p,data);return data;
 }
 function population(p,y){const a=series(p),i=a.findIndex(v=>v.year>=y),b=a[i];if(i<0)return a.at(-1).pop;
  if(!i||b.year===y)return b.pop;
  const l=a[i-1];if(!l.pop)return 0;
  return Math.round(l.pop+(b.pop-l.pop)*(y-l.year)/(b.year-l.year));
 }
 return {key,cz,start,region,series,population,individual:p=>!!(estimates[key(p)]||census[key(p)])};
})();
