'use strict';
// Rok dokončení, otevření nebo u starých staveb počátek výstavby.
// ~ = orientační datum; v panelu se nevypisuje jako přesný rok.
globalThis.Monuments=(()=>{
 const rows=`Praha|~880|Pražský hrad|castle
Praha|1357|Karlův most|bridge
Praha|1992|Žižkovská věž|zizkov
Brno|1930|Vila Tugendhat|villa
Ostrava|1930|Nová radnice|town
Plzeň|1893|Velká synagoga|twin
Liberec|1973|Ještěd|jest
Olomouc|1754|Sloup Nejsvětější Trojice|column
České Budějovice|1577|Černá věž|bell
Hradec Králové|~1589|Bílá věž|bell
Pardubice|~1538|Zelená brána|gate
Ústí nad Labem|~1897|Větruše – vyhlídková věž|inn
Zlín|1938|Baťův mrakodrap|brick
Kladno|~1898|Radnice|town
Jihlava|~1564|Brána Matky Boží|gate
Karlovy Vary|1914|Rozhledna Diana|bell
Kolín|~1300|Chrám sv. Bartoloměje|gothic
Beroun|~1300|Plzeňská brána|gate
Kralupy nad Vltavou|1895|Kostel Nanebevzetí Panny Marie|gothic
Londýn|1859|Big Ben|clock
Londýn|2012|The Shard|shard
New York|1886|Socha svobody|liberty
New York|1931|Empire State Building|empire
Sydney|1932|Přístavní most|arch
Sydney|1973|Opera v Sydney|opera
Paříž|1889|Eiffelova věž|eiffel
Tokio|1958|Tokijská věž|tokyo
Berlín|1969|Televizní věž|sphere
Vídeň|1897|Obří kolo v Prátru|wheel
Řím|80|Koloseum|arena
Brusel|1958|Atomium|atom
Stockholm|1923|Radnice|town
Budapešť|1902|Parlament|dome
Varšava|1955|Palác kultury a vědy|empire
Moskva|1967|Ostankino|needle
Toronto|1976|CN Tower|needle
Chicago|1973|Sears Tower|sears
Seattle|1962|Space Needle|needle
San Francisco|1972|Transamerická pyramida|pyramid
Los Angeles|1928|Radnice|empire
Ciudad de México|1910|Anděl nezávislosti|column
Buenos Aires|1936|Obelisk|obelisk
Rio de Janeiro|1931|Kristus Spasitel|christ
São Paulo|1968|Muzeum umění|masp
Brasília|1960|Národní kongres|congress
Káhira|1961|Káhirská věž|lattice
Johannesburg|1971|Hillbrow Tower|needle
Nairobi|1973|Kenyattovo konferenční centrum|drum
Kuala Lumpur|1998|Věže Petronas|petronas
Dubai|2010|Burdž Chalífa|burj
Shenzhen|2017|Finanční centrum Ping An|shard
Šanghaj|1994|Perla Orientu|pearl
Taipei|2004|Tchaj-pej 101|taipei
Singapore|2010|Marina Bay Sands|marina
Peking|1420|Zakázané město|pagoda
Soul|1975|Soulská věž|needle
Dillí|1931|Brána Indie|triumph
Bombaj|1924|Brána Indie|triumph
Melbourne|2006|Eureka Tower|sears
Canberra|1988|Parlament|flag
Auckland|1997|Sky Tower|needle`;
 const list=rows.split('\n').map(line=>{const [city,date,name,model]=line.split('|');return {city,year:parseInt(date.replace('~','')),estimate:date.startsWith('~'),name,model}});
 const byCity=new Map();for(const m of list){if(!byCity.has(m.city))byCity.set(m.city,[]);byCity.get(m.city).push(m)}
 const active=(p,y)=>(byCity.get(Chronicle.key(p))||[]).filter(m=>y>=m.year);
 const stages=[[1900,'Dlažba a koňské povozy'],[1918,'Nové domy s plochými střechami'],[1946,'Obnova a nové obytné bloky'],[1960,'Sídliště na okraji města'],[1980,'Rozšiřování předměstí'],[1990,'Dálnice a obchodní zóny'],[2030,'Zelené terasy a větrná energie'],[2070,'Čtvrti u vakuových tratí'],[2120,'Výškové zahrady a éra kosmických letů']];
 const stage=y=>stages.findLastIndex(([n])=>y>=n);
 function note(p,y){
  if(!Chronicle.population(p,y))return y+' · Místo budoucího města';
  const m=active(p,y).at(-1);
  let s=stages[stage(y)][1];
  if(y>=1939&&y<1950&&['Berlín','Varšava','Tokio','Londýn','Vídeň'].includes(p.name))s=y<1946?'Válečné zpomalení růstu':'Začíná poválečná obnova';
  if(p.name==='Shenzhen'&&y>=1980&&y<2000)s='Zvláštní ekonomická zóna';
  if(p.name==='Brasília'&&y>=1960&&y<1980)s='Nové hlavní město Brazílie';
  if(p.name==='Praha'&&y>=1922&&y<1939)s='Velká Praha spojuje předměstí';
  return y+' · '+s+(m?'\n'+m.name+(m.estimate?'':' · '+m.year):'');
 }
 return {list,active,stage,note};
})();
