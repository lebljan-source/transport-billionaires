'use strict';
// Miniatury v místních souřadnicích parcely; stejná dávka a stíny jako běžné domy.
globalThis.makeIcons=function({box,cyl,spire,beam,put,leafG,roofG,windows,tower,cathedral}){
 const milk='#f4ead5',gold='#e4a247',bronze='#407e74',slate='#344452',glass='#28647a',sand='#cfa975',silver='#a7c3ca',red='#b34223';
 return (kind,x,z)=>{
  const B=(u,y,v,w,h,d,c)=>box(x+u,y,z+v,w,h,d,c),C=(u,y,v,w,h,c)=>cyl(x+u,y,z+v,w,h,c),
   S=(u,y,v,w,h,c)=>spire(x+u,y,z+v,w,h,c),O=(u,y,v,w,h,c)=>put(leafG,x+u,y,z+v,w,h,w,c),
   L=(u,y,a,b,v,w,c)=>beam(x+u,y,x+a,b,z+v,w,c),pair=[-1,1];
  B(0,.022,0,.373,.016,.374,'#cfb58e');
  switch(kind){
   case 'clock':
    B(0,.038,0,.138,.395,.138,sand);
    for(let i=0;i<6;i++)B(0,.095+i*.052,0,.146,.008,.146,milk);
    for(const s of pair){for(let j=-2;j<=2;j++)B(j*.025,.055,s*.07,.009,.29,.01,slate);
     B(0,.356,s*.071,.108,.103,.007,slate);O(0,.359,s*.074,.094,.094,milk);B(0,.397,s*.122,.006,.04,.008,slate);L(0,.4,.031,.391,s*.122,.005,slate)}
    B(0,.458,0,.164,.017,.164,gold);S(0,.475,0,.187,.134,slate);C(0,.59,0,.049,.043,sand);S(0,.632,0,.077,.082,slate);break;
   case 'liberty':
    for(let i=0;i<4;i++)B(0,.036+.038*i,0,.205-.027*i,.039,.205-.027*i,sand);
    S(0,.187,0,.154,.32,bronze);C(0,.29,0,.076,.105,bronze);O(0,.389,0,.068,.084,bronze);
    for(let i=-3;i<=3;i++)L(0,.439,.075*Math.sin(i*.47),.439+.085*Math.cos(i*.47),0,.007,bronze);
    L(-.024,.37,-.087,.516,0,.026,bronze);C(-.087,.504,0,.036,.031,slate);O(-.087,.532,0,.046,.069,gold);L(.027,.37,.075,.32,0,.025,bronze);B(.062,.303,.019,.042,.068,.023,bronze);break;
   case 'empire':case 'brick':case 'sears':{
    const deco=kind==='empire',brick=kind==='brick',color=brick?red:deco?sand:slate;
    for(const [w,y,h] of brick?[[.308,.038,.431]]:deco?[[.29,.038,.118],[.21,.156,.118],[.149,.274,.47],[.118,.744,.077],[.072,.821,.056]]:[[.28,.038,.35],[.211,.388,.246],[.138,.634,.22]]){
     B(0,y,0,w,h,w*.82,color);
     for(const s of pair)for(let j=-3;j<=3;j++){
      B(j*w/8,y+.01,s*w*.414,w*.078,h-.017,.004,glass);B(s*w*.504,y+.01,j*w*.098,.004,h-.017,w*.065,glass)}
     for(let i=.033;i<h;i+=.033)B(0,y+i,0,w+.006,.004,w*.82+.009,color);
    }
    if(deco){C(0,.877,0,.046,.07,silver);S(0,.947,0,.027,.119,silver)}
    else if(!brick)for(const s of pair)C(.047*s,.85,0,.009,.145,milk);break}
   case 'opera':
    B(0,.037,0,.39,.057,.334,sand);B(0,.095,0,.366,.053,.29,glass);
    // Vějíře tenkých žeber s proměnlivým sklonem a společnou patou.
    for(const [u,v,h,dir] of [[-.046,-.078,.282,-1],[.02,-.078,.19,1],[.04,.062,.225,1],[-.045,.062,.155,-1],[.106,.102,.107,1]]){
     for(let j=-9;j<=9;j++){const f=j/9,r=Math.sqrt(1-f*f),a=h*(.41+.59*r);
      L(u,.121,u+dir*h*(.49-.35*Math.abs(f)),.121+a,v+f*.064,.015,j%3?milk:'#fffbef');
      L(u+dir*h*.49,.119,u+dir*h*(.49-.35*Math.abs(f)),.121+a,v+f*.064,.011,glass)}
    }break;
   case 'zizkov':
    for(const s of pair)C(s*.052,.035,0,.044,.573,silver);C(0,.035,.063,.049,.814,milk);
    for(const y of [.29,.466,.587])for(const s of pair){B(.055*s,y,.014,.1,.064,.125,milk);B(.055*s,y+.016,.014,.103,.033,.128,glass)}
    for(let i=0;i<7;i++)C(0,.836+.022*i,.063,.023,.022,i%2?milk:red);break;
   case 'jest':case 'shard':case 'pyramid':case 'obelisk':case 'burj':{
    const tint=kind==='shard'?glass:kind==='obelisk'?sand:silver;
    for(let i=0;i<29;i++){const t=1-i/30,w=kind==='obelisk'?.071*t**.25:kind==='jest'?.31*t**3+.018:kind==='burj'?.047+.047*Math.floor(4*t):.225*t;
     const h=kind==='jest'?.019:kind==='burj'?.036:.026;
     if(kind==='jest'||kind==='burj')C(0,.038+i*h,0,w,h+.001,i===3||i===5?glass:tint);else B(0,.038+i*h,0,w,h,w,tint)}
    if(kind==='burj'||kind==='jest')S(0,kind==='burj'?1.075:.57,0,.043,.194,silver);break}
   case 'tokyo':case 'eiffel':case 'lattice':{
    const c=kind==='tokyo'?red:kind==='lattice'?sand:'#644532';
    for(let j=0;j<12;j++){const y=.039+j*.066,w=i=>kind==='lattice'?.058:.175*(1-i/12)**2+.013,a=w(j),b=w(j+1);
     for(const s of pair){for(const t of pair)L(s*a,y,s*b,y+.066,t*.046,.016,j%3===0&&kind==='tokyo'?milk:c);
      L(s*a,y,-s*b,y+.066,.042,.006,c)}
     B(0,y+.059,0,b*2+.024,.008,.122,c);
    }for(const y of [.233,.43,.814])B(0,y,0,.292-y*.24,.023,.145,c);S(0,.823,0,.031,.117,c);break}
   case 'wheel':case 'atom':
    for(const s of pair)L(.123*s,.037,0,.281,0,.023,slate);
    for(let i=0;i<16;i++){const a=i*Math.PI/8,u=.202*Math.cos(a),y=.28+.202*Math.sin(a);L(0,.281,u,y,0,.006,slate);
     if(kind==='wheel'){L(u,y,.202*Math.cos(a+.393),.28+.202*Math.sin(a+.393),0,.012,slate);B(u,y,0,.044,.038,.058,red)}else if(i%2===0)O(u,y-.054,0,.113,.113,silver)}break;
   case 'needle':case 'sphere':case 'pearl':case 'drum':
    C(0,.038,0,kind==='drum'?.225:.055,.622,silver);
    if(kind==='drum')for(let j=0;j<17;j++)C(0,.06+.033*j,0,.227,.017,glass);
    if(kind==='sphere'||kind==='pearl'){O(0,.507,0,.179,.172,kind==='pearl'?red:silver);if(kind==='pearl')O(0,.12,0,.26,.25,red)}
    else for(let j=0;j<5;j++)C(0,.54+j*.021,0,.244-Math.abs(j-2)*.024,.021,j===2?glass:milk);
    S(0,.65,0,.033,.252,silver);break;
   case 'petronas':case 'congress':case 'marina':case 'taipei':{
    const boat=kind==='marina',twin=kind==='petronas';
    for(const s of boat?[-1,0,1]:kind==='taipei'?[0]:pair){const u=s*(boat?.127:twin?.089:.046);
     for(let i=0;i<21;i++){const w=boat?.087:twin?.15-i*.004:kind==='taipei'?.153+i%3*.02:.072;
      B(u,.038+.03*i,0,w,.029,.155,glass);B(u,.062+.03*i,0,w+.007,.006,.161,silver)}if(twin||kind==='taipei')S(u,.667,0,.074,.154,silver)}
    if(boat){B(0,.668,0,.427,.043,.17,milk);B(0,.711,0,.406,.01,.16,bronze)}else if(twin)B(0,.344,0,.22,.036,.062,silver);else if(kind==='congress')for(const s of pair)O(s*.126,.041,.088,.128,.09,milk);break}
   case 'christ':case 'column':case 'flag':
    C(0,.036,0,.203,.104,sand);
    if(kind==='flag'){for(const s of pair)L(s*.15,.077,0,.294,0,.016,silver);C(0,.283,0,.01,.12,milk);B(.05,.35,0,.1,.047,.01,glass)}
    else if(kind==='column'){C(0,.133,0,.062,.264,sand);O(0,.394,0,.093,.117,gold)}
    else{S(0,.14,0,.136,.383,milk);B(0,.365,0,.391,.047,.045,milk);O(0,.405,0,.067,.078,milk)}break;
   case 'triumph':case 'gate':case 'masp':case 'villa':
    for(const s of pair)B(.106*s,.038,0,.065,.187,.14,kind==='masp'?red:sand);
    B(0,.179,0,.328,.085,.202,kind==='masp'||kind==='villa'?glass:milk);
    B(0,.264,0,.356,.023,.22,kind==='masp'?red:milk);
    if(kind==='gate')put(roofG,x,.287,z,.323,.114,.226,bronze);
    if(kind==='villa')B(-.07,.037,.089,.192,.142,.133,milk);break;
   case 'pagoda':for(let i=0;i<3;i++){B(0,.039+i*.112,0,.28-.061*i,.095,.23,red);put(roofG,x,.126+i*.112,z,.37-.057*i,.067,.277,gold)}break;
   case 'arena':C(0,.037,0,.379,.189,sand);for(let i=0;i<22;i++)C(.18*Math.sin(i*.286),.043,.18*Math.cos(i*.286),.035,.162,slate);for(const y of [.106,.175,.22])C(0,y,0,.394,.012,sand);break;
   case 'gothic':cathedral(x,z);break;
   case 'bell':tower(x,z,.035,.319,.14,slate);break;
   case 'inn':case 'town':case 'twin':case 'dome':
    B(0,.038,0,.353,.152,.21,milk);windows(x,.038,z,.353,.152,.21);put(roofG,x,.19,z,.37,.092,.225,red);
    if(kind==='twin')for(const s of pair){C(s*.127,.04,.092,.096,.264,sand);O(s*.127,.294,.092,.115,.111,bronze)}
    else if(kind==='dome')O(0,.18,0,.219,.237,red);else tower(x+.052,z+.053,.039,.353,.104,bronze);break;
   default:throw Error('Chybí model: '+kind);
  }
 };
};
