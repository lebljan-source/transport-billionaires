'use strict';
// Herní stylizace kupní síly, nikoli statistika, přepočet měn ani měnová reforma.
// Účet je indexovaný, v souboru vedeme celé stálé koruny roku 1900. Jediný převod
// pro všechny toky i stavy; zaokrouhlení z obrazovky se do účtu nikdy nevrací.
globalThis.Ceny=(()=>{
 const body=[[1900,1],[1914,1.30],[1918,2.4],[1923,6.6],[1939,8],[1945,14],[1950,32],[1969,53],[1973,67],[1981,172],[1990,260],[2000,525],[2019,739],[2022,875],[2025,1000]];
 function index(y){
  if(y<=1900)return 1;
  for(let i=1;i<body.length;i++){
   const [b,v]=body[i];if(y>b)continue;
   if(y===b)return v;
   const [a,u]=body[i-1];return u*(v/u)**((y-a)/(b-a));
  }
  return 1000*1.02**(y-2025);
 }
 const hladiny=Array.from({length:251},(_,i)=>index(i+1900));
 const rok=m=>Math.min(2150,1900+Math.floor(m/12));
 const inflace=y=>y===1900?index(1901)-1:index(y)/index(y-1)-1;
 // Jistina je chráněná indexem stejně jako účet. Jen část inflačního tlaku
 // nad 2 % se proto promítá také do měsíční marže banky (max. +0,2 bodu).
 const urok=(y,tlak=0)=>.005+tlak/100+Math.min(.002,Math.max(0,inflace(y)-.02)/100);
 const nominal=(n,y)=>Math.round(n*(hladiny[y-1900]??index(y)));
 const fmt=new Intl.NumberFormat('cs-CZ',{maximumFractionDigits:2});
 function kc(n){
  const a=Math.abs(n),i=a>=1e12?4:a>=1e9?3:a>=1e6?2:a>=1e4?1:0;
  return fmt.format(n/1000**i)+['',' tis.',' mil.',' mld.',' bil.'][i]+' Kč';
 }
 const castka=(n,y)=>kc(nominal(n,y));
 return {index,rok,inflace,urok,nominal,kc,castka,cislo:n=>fmt.format(n)};
})();
