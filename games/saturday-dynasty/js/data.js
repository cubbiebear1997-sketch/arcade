/* Saturday Dynasty — data module.
   REAL (public record, compiled from general knowledge, not row-by-row source-verified):
   school names, nicknames, cities, 2026 conference membership, stadium names, listed capacities,
   stadium coordinates, school colors, rivalry and trophy names, traditions.
   GAME RATINGS (invented for the simulation): prestige, academics flag, TV payout estimates. */
(function (R) {
  const SD = (R.SD = R.SD || {});
  const D = (SD.data = {});

  // id|name|nickname|conf|city|state|lat|lon|stadium|capacity|primary|secondary|prestige(game rating)
  const rows = `
ALA|Alabama|Crimson Tide|SEC|Tuscaloosa|AL|33.2083|-87.5504|Bryant-Denny Stadium|100077|#9E1B32|#FFFFFF|94
ARK|Arkansas|Razorbacks|SEC|Fayetteville|AR|36.0681|-94.1790|Donald W. Reynolds Razorback Stadium|76212|#9D2235|#FFFFFF|66
AUB|Auburn|Tigers|SEC|Auburn|AL|32.6024|-85.4892|Jordan-Hare Stadium|88043|#0C2340|#E87722|79
FLA|Florida|Gators|SEC|Gainesville|FL|29.6500|-82.3486|Ben Hill Griffin Stadium|88548|#0021A5|#FA4616|81
UGA|Georgia|Bulldogs|SEC|Athens|GA|33.9498|-83.3734|Sanford Stadium|93033|#BA0C2F|#000000|96
UK|Kentucky|Wildcats|SEC|Lexington|KY|38.0222|-84.5053|Kroger Field|61000|#0033A0|#FFFFFF|60
LSU|LSU|Tigers|SEC|Baton Rouge|LA|30.4120|-91.1838|Tiger Stadium|102321|#461D7C|#FDD023|89
MSST|Mississippi State|Bulldogs|SEC|Starkville|MS|33.4563|-88.7934|Davis Wade Stadium|60311|#660000|#FFFFFF|57
MIZ|Missouri|Tigers|SEC|Columbia|MO|38.9359|-92.3332|Faurot Field at Memorial Stadium|62621|#F1B82D|#000000|68
OU|Oklahoma|Sooners|SEC|Norman|OK|35.2059|-97.4423|Gaylord Family Oklahoma Memorial Stadium|80126|#841617|#FDF9D8|87
MISS|Ole Miss|Rebels|SEC|Oxford|MS|34.3620|-89.5342|Vaught-Hemingway Stadium|64038|#CE1126|#14213D|80
SC|South Carolina|Gamecocks|SEC|Columbia|SC|33.9730|-81.0192|Williams-Brice Stadium|77559|#73000A|#000000|67
TENN|Tennessee|Volunteers|SEC|Knoxville|TN|35.9550|-83.9250|Neyland Stadium|101915|#FF8200|#FFFFFF|85
TEX|Texas|Longhorns|SEC|Austin|TX|30.2836|-97.7325|Darrell K Royal-Texas Memorial Stadium|100119|#BF5700|#FFFFFF|93
TAMU|Texas A&M|Aggies|SEC|College Station|TX|30.6100|-96.3400|Kyle Field|102733|#500000|#FFFFFF|85
VAN|Vanderbilt|Commodores|SEC|Nashville|TN|36.1440|-86.8089|FirstBank Stadium|40350|#1A1A1A|#CFAE70|56
ILL|Illinois|Fighting Illini|B1G|Champaign|IL|40.0993|-88.2360|Memorial Stadium|60670|#E84A27|#13294B|62
IND|Indiana|Hoosiers|B1G|Bloomington|IN|39.1809|-86.5256|Memorial Stadium|52626|#990000|#EEEDEB|80
IOWA|Iowa|Hawkeyes|B1G|Iowa City|IA|41.6587|-91.5511|Kinnick Stadium|69250|#1A1A1A|#FFCD00|73
MD|Maryland|Terrapins|B1G|College Park|MD|38.9903|-76.9474|SECU Stadium|51802|#E03A3E|#FFD520|54
MICH|Michigan|Wolverines|B1G|Ann Arbor|MI|42.2658|-83.7487|Michigan Stadium|107601|#00274C|#FFCB05|92
MSU|Michigan State|Spartans|B1G|East Lansing|MI|42.7281|-84.4848|Spartan Stadium|75005|#18453B|#FFFFFF|68
MINN|Minnesota|Golden Gophers|B1G|Minneapolis|MN|44.9765|-93.2246|Huntington Bank Stadium|50805|#7A0019|#FFCC33|63
NEB|Nebraska|Cornhuskers|B1G|Lincoln|NE|40.8206|-96.7056|Memorial Stadium|85458|#E41C38|#FDF2D9|75
NW|Northwestern|Wildcats|B1G|Evanston|IL|42.0654|-87.6925|Ryan Field|35000|#4E2A84|#FFFFFF|52
OSU|Ohio State|Buckeyes|B1G|Columbus|OH|40.0017|-83.0197|Ohio Stadium|102780|#BB0000|#666666|97
ORE|Oregon|Ducks|B1G|Eugene|OR|44.0583|-123.0685|Autzen Stadium|54000|#154733|#FEE123|91
PSU|Penn State|Nittany Lions|B1G|University Park|PA|40.8122|-77.8561|Beaver Stadium|106572|#041E42|#FFFFFF|87
PUR|Purdue|Boilermakers|B1G|West Lafayette|IN|40.4353|-86.9184|Ross-Ade Stadium|61441|#1A1A1A|#CEB888|49
RUTG|Rutgers|Scarlet Knights|B1G|Piscataway|NJ|40.5138|-74.4648|SHI Stadium|52454|#CC0033|#5F6A72|50
UCLA|UCLA|Bruins|B1G|Pasadena|CA|34.1613|-118.1676|Rose Bowl|89702|#2D68C4|#F2A900|62
USC|USC|Trojans|B1G|Los Angeles|CA|34.0141|-118.2879|Los Angeles Memorial Coliseum|77500|#990000|#FFC72C|85
WASH|Washington|Huskies|B1G|Seattle|WA|47.6503|-122.3016|Husky Stadium|70138|#4B2E83|#B7A57A|75
WIS|Wisconsin|Badgers|B1G|Madison|WI|43.0699|-89.4127|Camp Randall Stadium|76057|#C5050C|#FFFFFF|70
ARIZ|Arizona|Wildcats|B12|Tucson|AZ|32.2288|-110.9488|Arizona Stadium|50782|#CC0033|#003366|60
ASU|Arizona State|Sun Devils|B12|Tempe|AZ|33.4264|-111.9325|Mountain America Stadium|53599|#8C1D40|#FFC627|70
BAY|Baylor|Bears|B12|Waco|TX|31.5582|-97.1156|McLane Stadium|45140|#154734|#FFB81C|63
BYU|BYU|Cougars|B12|Provo|UT|40.2575|-111.6545|LaVell Edwards Stadium|62073|#002E5D|#FFFFFF|73
CIN|Cincinnati|Bearcats|B12|Cincinnati|OH|39.1313|-84.5160|Nippert Stadium|38088|#E00122|#000000|59
COLO|Colorado|Buffaloes|B12|Boulder|CO|40.0094|-105.2669|Folsom Field|50183|#1A1A1A|#CFB87C|61
HOU|Houston|Cougars|B12|Houston|TX|29.7219|-95.3490|TDECU Stadium|40000|#C8102E|#FFFFFF|59
ISU|Iowa State|Cyclones|B12|Ames|IA|42.0140|-93.6358|Jack Trice Stadium|61500|#C8102E|#F1BE48|66
KU|Kansas|Jayhawks|B12|Lawrence|KS|38.9629|-95.2464|David Booth Kansas Memorial Stadium|41525|#0051BA|#E8000D|57
KSU|Kansas State|Wildcats|B12|Manhattan|KS|39.2020|-96.5938|Bill Snyder Family Stadium|50000|#512888|#D1D1D1|67
OKST|Oklahoma State|Cowboys|B12|Stillwater|OK|36.1256|-97.0665|Boone Pickens Stadium|52305|#FF7300|#000000|64
TCU|TCU|Horned Frogs|B12|Fort Worth|TX|32.7097|-97.3681|Amon G. Carter Stadium|47000|#4D1979|#A3A9AC|68
TTU|Texas Tech|Red Raiders|B12|Lubbock|TX|33.5911|-101.8729|Jones AT&T Stadium|60229|#CC0000|#000000|79
UCF|UCF|Knights|B12|Orlando|FL|28.6080|-81.1927|Acrisure Bounce House|44206|#1A1A1A|#BA9B37|59
UTAH|Utah|Utes|B12|Salt Lake City|UT|40.7600|-111.8488|Rice-Eccles Stadium|51444|#CC0000|#FFFFFF|74
WVU|West Virginia|Mountaineers|B12|Morgantown|WV|39.6503|-79.9549|Milan Puskar Stadium|60000|#002855|#EAAA00|61
BC|Boston College|Eagles|ACC|Chestnut Hill|MA|42.3351|-71.1664|Alumni Stadium|44500|#98002E|#BC9B6A|49
CAL|California|Golden Bears|ACC|Berkeley|CA|37.8710|-122.2508|California Memorial Stadium|62467|#003262|#FDB515|56
CLEM|Clemson|Tigers|ACC|Clemson|SC|34.6788|-82.8432|Memorial Stadium|81500|#F56600|#522D80|85
DUKE|Duke|Blue Devils|ACC|Durham|NC|35.9953|-78.9418|Wallace Wade Stadium|35018|#003087|#FFFFFF|61
FSU|Florida State|Seminoles|ACC|Tallahassee|FL|30.4382|-84.3044|Doak Campbell Stadium|67277|#782F40|#CEB888|77
GT|Georgia Tech|Yellow Jackets|ACC|Atlanta|GA|33.7725|-84.3928|Bobby Dodd Stadium|51913|#003057|#B3A369|66
LOU|Louisville|Cardinals|ACC|Louisville|KY|38.2058|-85.7588|L&N Federal Credit Union Stadium|60800|#AD0000|#000000|68
MIA|Miami|Hurricanes|ACC|Miami Gardens|FL|25.9580|-80.2389|Hard Rock Stadium|64767|#F47321|#005030|86
NCST|NC State|Wolfpack|ACC|Raleigh|NC|35.8008|-78.7195|Carter-Finley Stadium|56919|#CC0000|#000000|62
UNC|North Carolina|Tar Heels|ACC|Chapel Hill|NC|35.9069|-79.0479|Kenan Stadium|50500|#7BAFD4|#13294B|61
PITT|Pittsburgh|Panthers|ACC|Pittsburgh|PA|40.4468|-80.0158|Acrisure Stadium|68400|#003594|#FFB81C|62
SMU|SMU|Mustangs|ACC|Dallas|TX|32.8377|-96.7828|Gerald J. Ford Stadium|32000|#0033A0|#C8102E|70
STAN|Stanford|Cardinal|ACC|Stanford|CA|37.4346|-122.1609|Stanford Stadium|50424|#8C1515|#FFFFFF|51
SYR|Syracuse|Orange|ACC|Syracuse|NY|43.0362|-76.1363|JMA Wireless Dome|42784|#F76900|#000E54|57
UVA|Virginia|Cavaliers|ACC|Charlottesville|VA|38.0312|-78.5137|Scott Stadium|61500|#232D4B|#F84C1E|61
VT|Virginia Tech|Hokies|ACC|Blacksburg|VA|37.2200|-80.4181|Lane Stadium|65632|#630031|#CF4420|67
WAKE|Wake Forest|Demon Deacons|ACC|Winston-Salem|NC|36.1306|-80.2546|Allegacy Federal Credit Union Stadium|31500|#1A1A1A|#9E7E38|52
ORST|Oregon State|Beavers|P12|Corvallis|OR|44.5595|-123.2814|Reser Stadium|35548|#DC4405|#000000|51
WSU|Washington State|Cougars|P12|Pullman|WA|46.7319|-117.1605|Martin Stadium|32952|#981E32|#5E6A71|54
BSU|Boise State|Broncos|P12|Boise|ID|43.6028|-116.1959|Albertsons Stadium|36387|#0033A0|#D64309|70
CSU|Colorado State|Rams|P12|Fort Collins|CO|40.5704|-105.0886|Canvas Stadium|36500|#1E4D2B|#C8C372|46
FRES|Fresno State|Bulldogs|P12|Fresno|CA|36.8143|-119.7584|Valley Children's Stadium|40727|#DB0032|#002E6D|52
SDSU|San Diego State|Aztecs|P12|San Diego|CA|32.7844|-117.1228|Snapdragon Stadium|35000|#A6192E|#000000|52
USU|Utah State|Aggies|P12|Logan|UT|41.7517|-111.8116|Maverik Stadium|25513|#0F2439|#8A8D8F|44
TXST|Texas State|Bobcats|P12|San Marcos|TX|29.8910|-97.9256|UFCU Stadium|30000|#501214|#8D734A|45
AFA|Air Force|Falcons|MW|Colorado Springs|CO|38.9969|-104.8436|Falcon Stadium|46692|#003087|#8A8D8F|49
HAW|Hawaii|Rainbow Warriors|MW|Honolulu|HI|21.2940|-157.8193|Clarence T.C. Ching Athletics Complex|15194|#024731|#000000|41
NEV|Nevada|Wolf Pack|MW|Reno|NV|39.5469|-119.8175|Mackay Stadium|27000|#003366|#807F84|36
UNM|New Mexico|Lobos|MW|Albuquerque|NM|35.0672|-106.6283|University Stadium|39224|#BA0C2F|#63666A|45
SJSU|San Jose State|Spartans|MW|San Jose|CA|37.3197|-121.8683|CEFCU Stadium|21520|#0055A2|#E5A823|42
UNLV|UNLV|Rebels|MW|Las Vegas|NV|36.0909|-115.1833|Allegiant Stadium|65000|#CF0A2C|#666666|54
WYO|Wyoming|Cowboys|MW|Laramie|WY|41.3117|-105.5681|War Memorial Stadium|29181|#492F24|#FFC425|41
UTEP|UTEP|Miners|MW|El Paso|TX|31.7733|-106.5080|Sun Bowl|46670|#041E42|#FF8200|31
NIU|Northern Illinois|Huskies|MW|DeKalb|IL|41.9339|-88.7778|Huskie Stadium|23595|#BA0C2F|#000000|43
NDSU|North Dakota State|Bison|MW|Fargo|ND|46.9025|-96.7994|Fargodome|18700|#0A5640|#FFC72C|50
ARMY|Army|Black Knights|AAC|West Point|NY|41.3875|-73.9641|Michie Stadium|38000|#1A1A1A|#D3BC8D|56
CLT|Charlotte|49ers|AAC|Charlotte|NC|35.3103|-80.7401|Jerry Richardson Stadium|15314|#046A38|#B9975B|29
ECU|East Carolina|Pirates|AAC|Greenville|NC|35.5969|-77.3644|Dowdy-Ficklen Stadium|51000|#592A8A|#FDC82F|45
FAU|Florida Atlantic|Owls|AAC|Boca Raton|FL|26.3760|-80.1016|Flagler Credit Union Stadium|30000|#003366|#CC0000|36
MEM|Memphis|Tigers|AAC|Memphis|TN|35.1210|-89.9775|Simmons Bank Liberty Stadium|50000|#003087|#898D8D|56
NAVY|Navy|Midshipmen|AAC|Annapolis|MD|38.9846|-76.5076|Navy-Marine Corps Memorial Stadium|34000|#00205B|#C5B783|56
UNT|North Texas|Mean Green|AAC|Denton|TX|33.2039|-97.1594|DATCU Stadium|30850|#00853E|#000000|48
RICE|Rice|Owls|AAC|Houston|TX|29.7164|-95.4093|Rice Stadium|47000|#00205B|#C1C6C8|34
USF|South Florida|Bulls|AAC|Tampa|FL|27.9759|-82.5033|Raymond James Stadium|65890|#006747|#CFC493|51
TEM|Temple|Owls|AAC|Philadelphia|PA|39.9008|-75.1675|Lincoln Financial Field|67594|#9D2235|#000000|34
TULN|Tulane|Green Wave|AAC|New Orleans|LA|29.9447|-90.1168|Yulman Stadium|30000|#006747|#418FDE|57
TLSA|Tulsa|Golden Hurricane|AAC|Tulsa|OK|36.1489|-95.9438|H.A. Chapman Stadium|30000|#002D72|#C8102E|33
UAB|UAB|Blazers|AAC|Birmingham|AL|33.5207|-86.8121|Protective Stadium|47100|#1E6B52|#F4C300|35
UTSA|UTSA|Roadrunners|AAC|San Antonio|TX|29.4170|-98.4788|Alamodome|36582|#0C2340|#F15A22|46
APP|Appalachian State|Mountaineers|SBC|Boone|NC|36.2114|-81.6855|Kidd Brewer Stadium|30000|#222222|#FFCC00|47
ARST|Arkansas State|Red Wolves|SBC|Jonesboro|AR|35.8489|-90.6678|Centennial Bank Stadium|30406|#CC092F|#000000|38
CCU|Coastal Carolina|Chanticleers|SBC|Conway|SC|33.7930|-79.0165|Brooks Stadium|21000|#006F71|#A27752|42
GASO|Georgia Southern|Eagles|SBC|Statesboro|GA|32.4124|-81.7849|Paulson Stadium|25000|#011E41|#87714D|42
GAST|Georgia State|Panthers|SBC|Atlanta|GA|33.7353|-84.3894|Center Parc Stadium|24333|#0039A6|#CC0000|31
JMU|James Madison|Dukes|SBC|Harrisonburg|VA|38.4350|-78.8730|Bridgeforth Stadium|24877|#450084|#CBB677|57
LA|Louisiana|Ragin' Cajuns|SBC|Lafayette|LA|30.2157|-92.0419|Cajun Field|30000|#CE181E|#000000|46
LT|Louisiana Tech|Bulldogs|SBC|Ruston|LA|32.5321|-92.6560|Joe Aillet Stadium|28562|#002F8B|#E31B23|38
MRSH|Marshall|Thundering Herd|SBC|Huntington|WV|38.4249|-82.4213|Joan C. Edwards Stadium|38227|#00B140|#000000|44
ODU|Old Dominion|Monarchs|SBC|Norfolk|VA|36.8890|-76.3050|S.B. Ballard Stadium|21944|#003057|#7C878E|39
USA|South Alabama|Jaguars|SBC|Mobile|AL|30.6955|-88.1850|Hancock Whitney Stadium|25450|#00205B|#BF0D3E|38
USM|Southern Miss|Golden Eagles|SBC|Hattiesburg|MS|31.3290|-89.3317|M.M. Roberts Stadium|36000|#1A1A1A|#FFAB00|38
TROY|Troy|Trojans|SBC|Troy|AL|31.7994|-85.9517|Veterans Memorial Stadium|30470|#8A2432|#B3B5B8|44
ULM|ULM|Warhawks|SBC|Monroe|LA|32.5306|-92.0660|Malone Stadium|27617|#840029|#FDB913|26
AKR|Akron|Zips|MAC|Akron|OH|41.0725|-81.5083|InfoCision Stadium|30000|#041E42|#A89968|24
BALL|Ball State|Cardinals|MAC|Muncie|IN|40.2159|-85.4162|Scheumann Stadium|22500|#BA0C2F|#000000|28
BGSU|Bowling Green|Falcons|MAC|Bowling Green|OH|41.3780|-83.6225|Doyt L. Perry Stadium|24000|#FE5000|#4F2C1D|34
BUFF|Buffalo|Bulls|MAC|Amherst|NY|43.0003|-78.7780|UB Stadium|25013|#005BBB|#FFFFFF|34
CMU|Central Michigan|Chippewas|MAC|Mount Pleasant|MI|43.5777|-84.7710|Kelly/Shorts Stadium|30255|#6A0032|#FFC82E|32
EMU|Eastern Michigan|Eagles|MAC|Ypsilanti|MI|42.2559|-83.6474|Rynearson Stadium|30200|#006633|#FFFFFF|30
KENT|Kent State|Golden Flashes|MAC|Kent|OH|41.1391|-81.3134|Dix Stadium|25319|#002664|#EAAB00|22
MOH|Miami (OH)|RedHawks|MAC|Oxford|OH|39.5197|-84.7330|Yager Stadium|24286|#B61E2E|#000000|40
OHIO|Ohio|Bobcats|MAC|Athens|OH|39.3212|-82.1035|Peden Stadium|24000|#00694E|#FFFFFF|42
TOL|Toledo|Rockets|MAC|Toledo|OH|41.6575|-83.6136|Glass Bowl|26038|#15397F|#FFCE00|44
WMU|Western Michigan|Broncos|MAC|Kalamazoo|MI|42.2860|-85.6010|Waldo Stadium|30200|#6C4023|#B5A167|38
MASS|UMass|Minutemen|MAC|Amherst|MA|42.3773|-72.5360|McGuirk Alumni Stadium|17000|#881C1C|#000000|20
SAC|Sacramento State|Hornets|MAC|Sacramento|CA|38.5556|-121.4220|Hornet Stadium|21195|#043927|#C4B581|30
DEL|Delaware|Blue Hens|CUSA|Newark|DE|39.6619|-75.7489|Delaware Stadium|18500|#00539F|#FFD200|36
FIU|FIU|Panthers|CUSA|Miami|FL|25.7525|-80.3778|Pitbull Stadium|20000|#081E3F|#B6862C|28
JVST|Jacksonville State|Gamecocks|CUSA|Jacksonville|AL|33.8203|-85.7664|AmFirst Stadium|24000|#CC0000|#FFFFFF|40
KENN|Kennesaw State|Owls|CUSA|Kennesaw|GA|34.0290|-84.5677|Fifth Third Stadium|10200|#0B1315|#FDBB30|34
LIB|Liberty|Flames|CUSA|Lynchburg|VA|37.3540|-79.1750|Williams Stadium|25000|#002D62|#C41230|46
MTSU|Middle Tennessee|Blue Raiders|CUSA|Murfreesboro|TN|35.8510|-86.3680|Johnny "Red" Floyd Stadium|30788|#0066CC|#000000|30
MOST|Missouri State|Bears|CUSA|Springfield|MO|37.1996|-93.2793|Robert W. Plaster Stadium|17500|#5E0009|#FFFFFF|32
NMSU|New Mexico State|Aggies|CUSA|Las Cruces|NM|32.2796|-106.7411|Aggie Memorial Stadium|28853|#861F41|#FFFFFF|26
SHSU|Sam Houston|Bearkats|CUSA|Huntsville|TX|30.7106|-95.5388|Bowers Stadium|12593|#F56423|#FFFFFF|28
WKU|Western Kentucky|Hilltoppers|CUSA|Bowling Green|KY|36.9848|-86.4594|Houchens Industries-L.T. Smith Stadium|22113|#C60C30|#FFFFFF|44
ND|Notre Dame|Fighting Irish|IND|Notre Dame|IN|41.6984|-86.2339|Notre Dame Stadium|77622|#0C2340|#C99700|93
CONN|UConn|Huskies|IND|East Hartford|CT|41.7596|-72.6188|Pratt & Whitney Stadium at Rentschler Field|38066|#000E2F|#E4002B|40
IDHO|Idaho|Vandals|FCS|Moscow|ID|46.7260|-117.0180|Kibbie Dome|16000|#1A1A1A|#B3A369|24`;

  D.schools = rows.trim().split('\n').map((r) => {
    const f = r.split('|');
    return { id: f[0], name: f[1], nick: f[2], conf: f[3], city: f[4], st: f[5], lat: +f[6], lon: +f[7],
      stadium: f[8], cap: +f[9], c1: f[10], c2: f[11], pres: +f[12] };
  });
  D.byId = {};
  D.schools.forEach((s) => (D.byId[s.id] = s));

  // tv = estimated annual conference distribution per full member, $M (ESTIMATE, not a published figure)
  D.confs = {
    SEC: { name: 'SEC', full: 'Southeastern Conference', tv: 72, tier: 1, games: 9, pres: 100 },
    B1G: { name: 'Big Ten', full: 'Big Ten Conference', tv: 78, tier: 1, games: 9, pres: 100 },
    B12: { name: 'Big 12', full: 'Big 12 Conference', tv: 38, tier: 2, games: 9, pres: 74 },
    ACC: { name: 'ACC', full: 'Atlantic Coast Conference', tv: 42, tier: 2, games: 8, pres: 74 },
    P12: { name: 'Pac-12', full: 'Pac-12 Conference', tv: 10, tier: 3, games: 7, pres: 46 },
    AAC: { name: 'American', full: 'American Conference', tv: 8.5, tier: 3, games: 8, pres: 42 },
    MW: { name: 'Mountain West', full: 'Mountain West Conference', tv: 4.5, tier: 3, games: 8, pres: 36 },
    SBC: { name: 'Sun Belt', full: 'Sun Belt Conference', tv: 2.5, tier: 4, games: 8, pres: 32 },
    MAC: { name: 'MAC', full: 'Mid-American Conference', tv: 1.6, tier: 4, games: 8, pres: 26 },
    CUSA: { name: 'CUSA', full: 'Conference USA', tv: 1.0, tier: 4, games: 8, pres: 22 },
    IND: { name: 'Independent', full: 'FBS Independent', tv: 1, tier: 3, games: 0, pres: 50 },
    BE: { name: 'Big East', full: 'Big East Conference', tv: 7, tier: 1, games: 7, pres: 80 },
    WAC: { name: 'WAC', full: 'Western Athletic Conference', tv: 0.8, tier: 4, games: 8, pres: 30 },
    B8: { name: 'Big Eight', full: 'Big Eight Conference', tv: 3, tier: 1, games: 7, pres: 88 },
    SWC: { name: 'SWC', full: 'Southwest Conference', tv: 2.5, tier: 2, games: 7, pres: 66 },
    BW: { name: 'Big West', full: 'Big West Conference', tv: 0.3, tier: 4, games: 6, pres: 22 },
    FCS: { name: 'FCS', full: 'Football Championship Subdivision', tv: 0, tier: 5, games: 0, pres: 10 },
  };
  D.indTv = { ND: 45, CONN: 1.2 };
  D.confOrder = ['B1G', 'SEC', 'B12', 'B8', 'SWC', 'ACC', 'P12', 'BE', 'IND', 'AAC', 'MW', 'WAC', 'SBC', 'MAC', 'CUSA', 'BW'];
  /* Stand layouts for marquee stadiums, hand-tuned from general knowledge (approximate, not surveyed).
     Decks per stand in the order W,E,N,S,NW,NE,SW,SE. Schools not listed get a generic layout sized to capacity. */
  D.shape = { MICH: '22222222', UCLA: '22222222', ND: '22222222', OSU: '33313300', WIS: '32211111', PSU: '33332222', TENN: '33333333',
    LSU: '33231111', ALA: '33331111', TAMU: '44322222', TEX: '33322222', OU: '33121122', NEB: '33321111', AUB: '33222222',
    IOWA: '22221111', MSU: '33221111',
    ILL: '33120011', IND: '22100000', PUR: '32110000', MINN: '22210011', MD: '32110011', RUTG: '22211111', ORE: '32211111', USC: '22122222', WASH: '33211100',
    UGA: '33231111', FLA: '33332222', ARK: '33211100', MISS: '32211111', MSST: '32210000', SC: '33221111', UK: '22221111', MIZ: '32210011',
    CLEM: '33210000', FSU: '33222222', MIA: '33333333', VT: '33221111', UVA: '32110011', UNC: '22221111', NCST: '22211100', PITT: '33220011', LOU: '32221111', BC: '22220000', SYR: '33333333', GT: '32220011', STAN: '22222222', CAL: '22222222',
    ASU: '33211111', ARIZ: '32211111', COLO: '22211111', UTAH: '22211111', BYU: '22221111', TTU: '32211111', OKST: '33120011', KSU: '32110000', ISU: '22111111', BAY: '22201100', TCU: '32211111', WVU: '33221111', CIN: '22211111', UCF: '22221111', HOU: '22211100', SMU: '22011000',
    BSU: '22110000', NAVY: '22110000', ARMY: '21100000', AFA: '21100000' };
  // Fields that really are not green.
  D.turf = { BSU: 'blue', EMU: 'gray', CCU: 'team' };
  // Buildings with a roof over the stands.
  D.roofed = { SYR: 'WENS', MIA: 'WENS' };
  // Real FCS programs used as the yearly lower-division home game. name|state
  D.fcs = 'Montana|ID,Montana State|ID,South Dakota State|ND,South Dakota|NE,North Dakota|ND,Northern Iowa|IA,Illinois State|IL,Southern Illinois|IL,Youngstown State|OH,Indiana State|IN,Idaho|ID,Eastern Washington|WA,Weber State|UT,UC Davis|CA,Cal Poly|CA,Portland State|OR,Northern Arizona|AZ,Northern Colorado|CO,Villanova|PA,Richmond|VA,William & Mary|VA,Towson|MD,Elon|NC,Furman|SC,Wofford|SC,The Citadel|SC,Chattanooga|TN,Mercer|GA,Samford|AL,Western Carolina|NC,East Tennessee State|TN,Austin Peay|TN,Tennessee Tech|TN,Eastern Kentucky|KY,Murray State|KY,Central Arkansas|AR,Abilene Christian|TX,Tarleton State|TX,Stephen F. Austin|TX,McNeese|LA,Southeastern Louisiana|LA,Nicholls|LA,Grambling State|LA,Southern|LA,Jackson State|MS,Alabama State|AL,Florida A&M|FL,Bethune-Cookman|FL,NC Central|NC,Howard|DC,Holy Cross|MA,Maine|MA,New Hampshire|MA,Rhode Island|CT,Albany|NY,Stony Brook|NY,Lehigh|PA,Duquesne|PA,Eastern Illinois|IL,Wagner|NJ'.split(',').map((r, i) => { const f = r.split('|'), w = f[0].replace(/[^A-Za-z ]/g, '').split(' '); const o = { id: 'F' + i, ab: (w.length > 1 ? w.map((x) => x[0]).join('') : w[0].slice(0, 4)).toUpperCase().slice(0, 4), name: f[0], nick: '', conf: 'FCS', city: '', st: f[1], lat: 0, lon: 0, stadium: '', cap: 0, c1: '#5b6470', c2: '#ffffff', pres: 8, fcs: 1 }; D.byId[o.id] = o; return o; });
  // FCS and lower-division opponents that appear in the real schedules
  ((SD.real && SD.real.fcs) || []).forEach((n) => { const w = n.replace(/[^A-Za-z ]/g, '').split(' ').filter(Boolean); const o = { id: 'F' + D.fcs.length, ab: (w.length > 1 ? w.map((x) => x[0]).join('') : (w[0] || 'FCS').slice(0, 4)).toUpperCase().slice(0, 4), name: n, nick: '', conf: 'FCS', city: '', st: '', lat: 0, lon: 0, stadium: '', cap: 0, c1: '#5b6470', c2: '#ffffff', pres: 8, fcs: 1 }; D.byId[o.id] = o; D.fcs.push(o); });
  // ---------- starting seasons ----------
  // 2014 membership is compiled from memory. Stadium names and capacities stay at today's values in every era.
  D.all = D.schools.slice(); D.all.forEach((x) => { x.conf26 = x.conf; x.pres26 = x.pres; });
  const baseConfs = JSON.parse(JSON.stringify(D.confs)), baseInd = Object.assign({}, D.indTv);
  const e14 = { conf: {}, pres: {} };
  'SEC:ALA ARK AUB FLA UGA UK LSU MSST MIZ MISS SC TENN TAMU VAN;B1G:ILL IND IOWA MD MICH MSU MINN NEB NW OSU PSU PUR RUTG WIS;B12:BAY ISU KU KSU OU OKST TCU TEX TTU WVU;ACC:BC CLEM DUKE FSU GT LOU MIA NCST UNC PITT SYR UVA VT WAKE;P12:ARIZ ASU CAL COLO ORE ORST STAN UCLA USC UTAH WASH WSU;AAC:CIN CONN ECU HOU MEM SMU USF TEM TULN TLSA UCF;MW:AFA BSU CSU FRES HAW NEV UNM SDSU SJSU UNLV USU WYO;CUSA:FAU FIU LT MRSH MTSU UNT ODU RICE USM UAB UTEP UTSA WKU;MAC:AKR BALL BGSU BUFF CMU EMU KENT MOH NIU OHIO TOL WMU MASS;SBC:APP ARST GASO GAST LA ULM USA TXST TROY NMSU;IND:ND BYU ARMY NAVY'.split(';').forEach((r) => { const f = r.split(':'); f[1].split(' ').forEach((id) => (e14.conf[id] = f[0])); });
  'ALA 97,OSU 94,FSU 94,ORE 92,LSU 90,AUB 88,OU 88,MSU 86,STAN 86,UGA 86,ND 86,CLEM 84,USC 84,BAY 82,TEX 82,SC 82,TAMU 82,UCLA 80,WIS 80,MICH 80,NEB 80,MIZ 80,TCU 78,PSU 76,ASU 76,BSU 76,KSU 76,MSST 76,LOU 76,MISS 74,VT 74,GT 74,MIA 72,TENN 72,ARIZ 72,UTAH 72,WASH 72,BYU 70,DUKE 68,CIN 68,TTU 66,UCF 66,HOU 62,FRES 62,MD 60,ORST 60,NIU 60,NAVY 60,ECU 58,MRSH 58,USU 58,CSU 58,SDSU 56,WSU 54,CAL 54,MEM 54,AFA 54,WKU 52,LT 52,ILL 50,VAN 50,COLO 44,IND 42,SMU 40,TXST 40,TULN 38,BUFF 38,KU 36,UNLV 30,MOH 28'.split(',').forEach((r) => { const f = r.split(' '); e14.pres[f[0]] = +f[1]; });
  e14.out = ['CLT', 'CCU', 'LIB', 'JMU', 'JVST', 'SHSU', 'KENN', 'DEL', 'MOST', 'NDSU', 'SAC'];
  e14.confx = { SEC: { tv: 28, games: 8 }, B1G: { tv: 30, games: 8 }, B12: { tv: 24, games: 9, tier: 1, pres: 90 }, ACC: { tv: 21, tier: 1, pres: 88 }, P12: { tv: 24, games: 9, tier: 1, pres: 90 }, AAC: { tv: 2.5, pres: 46 }, MW: { tv: 2, pres: 42 }, CUSA: { tv: 1.3, pres: 32 }, MAC: { tv: 0.8 }, SBC: { tv: 0.6, pres: 24 } };
  e14.indTv = { ND: 15, BYU: 5, ARMY: 2, NAVY: 2 }; e14.tvG = 1.075;
  const e05 = { conf: {}, pres: {}, tvG: 1.09 };
  'SEC:ALA ARK AUB FLA UGA UK LSU MSST MISS SC TENN VAN;B1G:ILL IND IOWA MICH MSU MINN NW OSU PSU PUR WIS;B12:BAY COLO ISU KU KSU MIZ NEB OU OKST TEX TAMU TTU;ACC:BC CLEM DUKE FSU GT MD MIA NCST UNC UVA VT WAKE;P12:ARIZ ASU CAL ORE ORST STAN UCLA USC WASH WSU;BE:CIN CONN LOU PITT RUTG USF SYR WVU;MW:AFA BYU CSU UNM SDSU TCU UNLV UTAH WYO;WAC:BSU FRES HAW LT NEV NMSU SJSU USU;CUSA:ECU MRSH MEM RICE SMU USM TULN TLSA UAB UCF UTEP HOU;MAC:AKR BALL BGSU BUFF CMU EMU KENT MOH NIU OHIO TOL WMU;SBC:ARST FAU FIU LA ULM MTSU UNT TROY;IND:ND ARMY NAVY TEM'.split(';').forEach((r) => { const f = r.split(':'); f[1].split(' ').forEach((id) => (e05.conf[id] = f[0])); });
  'USC 97,TEX 95,OSU 90,LSU 90,MIA 90,OU 90,UGA 88,AUB 88,VT 88,MICH 88,FLA 86,FSU 86,PSU 84,ND 84,TENN 84,WVU 82,LOU 80,CAL 80,WIS 80,ALA 78,ORE 78,IOWA 78,NEB 78,TTU 76,UCLA 76,BC 74,TCU 72,CLEM 72,ARK 72,TAMU 72,BSU 70,GT 70,ASU 70,UTAH 68,FRES 66,SC 66,COLO 66,PITT 66,UVA 66,BYU 64,MD 64,PUR 64,MSU 64,MIZ 62,OKST 62,NCST 62,MINN 62,ORST 62,KSU 60,NW 60,HAW 58,UNC 56,WSU 56,USM 56,TOL 56,NAVY 56,RUTG 54,USF 54,WAKE 54,TLSA 54,UTEP 54,MOH 54,NIU 54,BGSU 54,MISS 52,CONN 52,MEM 52,MRSH 52,NEV 52,KU 50,CIN 50,SYR 50,ARIZ 50,HOU 50,UNM 50,AFA 50,CSU 50,STAN 46,WASH 46,UCF 46,CMU 46,WMU 46,UK 46,MSST 44,ECU 44,TROY 44,WYO 44,LT 44,UAB 44,ILL 40,SDSU 40,AKR 40,OHIO 40,MTSU 40,IND 36,VAN 36,ARST 36,FAU 36,LA 36,UNT 36,BAY 34,SMU 34,TULN 34,SJSU 34,RICE 34,BALL 34,UNLV 30,KENT 30,ULM 30,ARMY 30,NMSU 28,USU 28,EMU 26,FIU 26,DUKE 24,TEM 22,BUFF 20'.split(',').forEach((r) => { const f = r.split(' '); e05.pres[f[0]] = +f[1]; });
  e05.out = e14.out.concat(['WKU', 'USA', 'TXST', 'UTSA', 'MASS', 'GAST', 'APP', 'GASO', 'ODU']);
  e05.confx = { SEC: { tv: 10, games: 8 }, B1G: { tv: 14, games: 8 }, B12: { tv: 9, games: 8, tier: 1, pres: 92 }, ACC: { tv: 10, tier: 1, pres: 90 }, P12: { name: 'Pac-10', full: 'Pacific-10 Conference', tv: 8, games: 8, tier: 1, pres: 90 }, BE: { tv: 7 }, MW: { tv: 1.5, pres: 46 }, WAC: { tv: 0.8 }, AAC: { tv: 1.2, pres: 46 }, CUSA: { tv: 1.5, pres: 36 }, MAC: { tv: 0.5 }, SBC: { tv: 0.4, pres: 20 } };
  e05.indTv = { ND: 9, ARMY: 1.5, NAVY: 1.5, TEM: 0.5 };
  // 1995-2000: conference membership from memory in three snapshots; schedules for these seasons are generated.
  const e95 = { conf: {}, pres: {}, tvG: 1.1 };
  e95.confx = { SEC: { tv: 4, games: 8 }, B1G: { tv: 5, games: 8 }, B12: { tv: 4, games: 8, tier: 1, pres: 92 }, ACC: { tv: 4, tier: 1, pres: 88 }, P12: { tv: 3.5, games: 8, tier: 1, pres: 90 }, BE: { tv: 3.5 }, MW: { tv: 1, pres: 46 }, WAC: { tv: 0.8, pres: 44 }, CUSA: { tv: 0.8, pres: 40 }, MAC: { tv: 0.3 }, SBC: { tv: 0.2, pres: 20 }, AAC: { tv: 0.5 } };
  e95.indTv = { ND: 6 };
  'NEB 98,FSU 96,FLA 94,ND 90,PSU 90,OSU 90,TENN 90,MIA 88,MICH 88,COLO 88,TAMU 86,ALA 86,AUB 84,TEX 82,USC 82,WASH 80,KSU 80,UNC 80,UCLA 78,VT 78,SYR 78,UVA 76,BYU 76,UGA 74,ASU 74,LSU 72,CLEM 72,WVU 72,IOWA 72,ORE 72,ARIZ 72,OU 70,WIS 70,ARK 68,STAN 66,MSU 66,BC 66,NW 62,KU 66,AFA 62,ECU 58,SC 62,TTU 62,BAY 56,MISS 56,MSST 56,UK 44,NCST 62,GT 62,MD 50,ILL 58,PUR 50,MINN 46,IND 46,CAL 54,WSU 60,ORST 30,MIZ 46,OKST 52,ISU 34,PITT 50,RUTG 40,TEM 20,LOU 56,CIN 46,MEM 44,USM 58,TULN 44,HOU 44,RICE 46,SMU 40,TCU 50,UTAH 62,CSU 62,WYO 56,SDSU 54,FRES 54,HAW 44,UNM 40,UTEP 34,TOL 58,MOH 54,BGSU 52,BALL 50,CMU 48,WMU 46,EMU 36,OHIO 30,AKR 26,KENT 20,MRSH 62,NIU 34,NAVY 50,ARMY 54,NEV 54,LT 46,SJSU 40,UNLV 36,USU 44,NMSU 30,ARST 30,LA 46,ULM 34,UNT 30,TLSA 44,BSU 40,IDHO 40,UAB 34,UCF 44,BUFF 16,MTSU 34,DUKE 46,WAKE 36,VAN 36'.split(',').forEach((r) => { const f = r.split(' '); e95.pres[f[0]] = +f[1]; });
  const mem = (str) => { const o = {}; str.split(';').forEach((r) => { const f = r.split(':'); f[1].split(' ').forEach((id) => (o[id] = f[0])); }); return o; };
  const core = 'ACC:CLEM DUKE FSU GT MD UNC NCST UVA WAKE;BE:BC MIA PITT RUTG SYR TEM VT WVU;B1G:ILL IND IOWA MICH MSU MINN NW OSU PSU PUR WIS;P12:ARIZ ASU CAL ORE ORST STAN UCLA USC WASH WSU;SEC:ALA ARK AUB FLA UGA UK LSU MSST MISS SC TENN VAN;';
  const m95 = mem(core + 'B8:COLO ISU KU KSU MIZ NEB OU OKST;SWC:BAY HOU RICE SMU TEX TAMU TCU TTU;WAC:AFA BYU CSU FRES HAW UNM SDSU UTAH UTEP WYO;BW:ARST LT NEV NMSU NIU SJSU LA UNLV USU;MAC:AKR BALL BGSU CMU EMU KENT MOH OHIO TOL WMU;IND:ND ARMY NAVY ECU CIN LOU MEM USM TULN TLSA ULM UNT');
  const m96 = mem(core + 'B12:COLO ISU KU KSU MIZ NEB OU OKST BAY TEX TAMU TTU;WAC:AFA BYU CSU FRES HAW UNM SDSU UTAH UTEP WYO RICE SMU TCU TLSA UNLV SJSU;CUSA:CIN HOU LOU MEM USM TULN ECU;BW:BSU IDHO NEV NMSU UNT USU;MAC:AKR BALL BGSU CMU EMU KENT MOH OHIO TOL WMU NIU MRSH;IND:ND ARMY NAVY ARST LT LA ULM UAB UCF');
  const m99 = mem(core + 'B12:COLO ISU KU KSU MIZ NEB OU OKST BAY TEX TAMU TTU;MW:AFA BYU CSU UNM SDSU UNLV UTAH WYO;WAC:FRES HAW RICE SJSU SMU TCU TLSA UTEP;CUSA:CIN HOU LOU MEM USM TULN ECU ARMY UAB;BW:ARST BSU IDHO NEV NMSU UNT USU;MAC:AKR BALL BGSU CMU EMU KENT MOH OHIO TOL WMU NIU MRSH BUFF;IND:ND NAVY LT LA ULM UCF MTSU');
  if (SD.real) [[1995, m95], [1996, m96], [1997, m96], [1998, m96], [1999, m99], [2000, m99]].forEach((x) => { if (!SD.real.y[x[0]]) SD.real.y[x[0]] = { conf: x[1], g: null, mem: 1 }; });
  D.eras = { 2026: {}, 2014: e14, 2005: e05, 1995: e95 };
  D.eras[2026] = { out: ['IDHO'] };
  D.years = SD.real ? Object.keys(SD.real.y).map(Number).sort() : [2005, 2014, 2026];
  D.eraText = (y) => (y < 1998 ? 'Bowl Alliance years: the top two meet for the title. ' : y < 2014 ? 'The BCS: the top two play for the title. ' : y < 2024 ? 'Four-team playoff. ' : 'Twelve-team playoff. ') + (y < 2021 ? 'No player pay until 2021' + (y < 2018 ? ', no portal until 2018. ' : '. ') : 'Players are paid. ') + (SD.real && SD.real.y[y] ? (SD.real.y[y].g ? 'Conferences and schedules are the real ones for ' + y + ' and follow history through 2026.' : 'Conference lineups for 1995 to 2000 are from memory and the schedules are generated. Real schedules take over in 2001.') : '');
  D.presAt = (id, y) => { const x = D.byId[id], p26 = x.pres26, p14 = e14.pres[id] || p26, p05 = e05.pres[id] || p14, p95 = e95.pres[id] || p05; return y >= 2026 ? p26 : y >= 2014 ? p14 + (p26 - p14) * (y - 2014) / 12 : y >= 2005 ? p05 + (p14 - p05) * (y - 2005) / 9 : y > 1995 ? p95 + (p05 - p95) * (y - 1995) / 10 : p95; };
  D.setActive = (ids) => { D.act = {}; ids.forEach((i) => (D.act[i] = 1)); D.schools = D.all.filter((x) => D.act[x.id]); };
  D.setEra = (y) => {
    const by = y >= 2026 ? 2026 : y >= 2014 ? 2014 : y >= 2005 ? 2005 : 1995, e = D.eras[by], R = SD.real && SD.real.y[y]; D.era = y; D.tvG = e.tvG || 1.03; const k = Math.pow(D.tvG, y - by);
    Object.keys(baseConfs).forEach((c) => { D.confs[c] = Object.assign({}, baseConfs[c], (e.confx || {})[c]); D.confs[c].tv = +(D.confs[c].tv * k).toFixed(2); delete D.confs[c].tvf; });
    D.confs.P12.name = y < 2011 ? 'Pac-10' : 'Pac-12'; D.confs.P12.full = y < 2011 ? 'Pacific-10 Conference' : 'Pac-12 Conference';
    D.indTv = Object.assign({}, baseInd, e.indTv); Object.keys(D.indTv).forEach((i) => (D.indTv[i] = +(D.indTv[i] * k).toFixed(2)));
    D.all.forEach((x) => { x.conf = R ? R.conf[x.id] || 'FCS' : (e.conf && e.conf[x.id]) || x.conf26; x.pres = Math.round(D.presAt(x.id, y)); });
    D.setActive(R ? Object.keys(R.conf) : D.all.filter((x) => !(e.out || []).includes(x.id) && x.conf !== 'FCS').map((x) => x.id));
  };
  D.domes = ['SYR', 'NDSU', 'UTSA', 'UNLV'];
  D.elite = ['ND', 'STAN', 'NW', 'DUKE', 'VAN', 'RICE', 'MICH', 'CAL', 'UCLA', 'UVA', 'UNC', 'GT', 'USC', 'WAKE', 'BC', 'TULN', 'ARMY', 'NAVY', 'AFA', 'SMU', 'TEX', 'WIS', 'ILL', 'FLA', 'WASH'];

  // a|b|rivalry name|trophy|flags (f = traditional season finale, n = neutral site)
  const rv = `
MICH|OSU|The Game||f
ALA|AUB|Iron Bowl||f
WIS|MINN|Border Battle|Paul Bunyan's Axe|f
MICH|MSU|Michigan–Michigan State|Paul Bunyan Trophy|
IOWA|MINN|Iowa–Minnesota|Floyd of Rosedale|
IND|PUR|Indiana–Purdue|Old Oaken Bucket|f
ND|USC|Notre Dame–USC|Jeweled Shillelagh|
FLA|UGA|Florida–Georgia|Okefenokee Oar|n
TEX|OU|Red River Rivalry|Golden Hat|n
TEX|TAMU|Lone Star Showdown||f
MISS|MSST|Egg Bowl|Golden Egg|f
ARMY|NAVY|Army–Navy Game||fn
CLEM|SC|Palmetto Bowl||f
UGA|GT|Clean, Old-Fashioned Hate|Governor's Cup|f
FLA|FSU|Sunshine Showdown||f
UVA|VT|Commonwealth Clash|Commonwealth Cup|f
STAN|CAL|The Big Game|Stanford Axe|f
USC|UCLA|Crosstown Rivalry|Victory Bell|f
WASH|WSU|Apple Cup|Apple Cup|
ARIZ|ASU|Duel in the Desert|Territorial Cup|f
ORE|ORST|Oregon–Oregon State||
BYU|UTAH|Holy War||
OU|OKST|Bedlam|Bedlam Bell|
KU|KSU|Sunflower Showdown|Governor's Cup|
LOU|UK|Governor's Cup|Governor's Cup|f
PITT|WVU|Backyard Brawl||
IOWA|NEB|Heroes Game|Heroes Trophy|f
IOWA|WIS|Iowa–Wisconsin|Heartland Trophy|
IOWA|ISU|Cy-Hawk Series|Cy-Hawk Trophy|
MICH|MINN|Michigan–Minnesota|Little Brown Jug|
ILL|NW|Illinois–Northwestern|Land of Lincoln Trophy|f
ILL|OSU|Illinois–Ohio State|Illibuck|
ILL|PUR|Illinois–Purdue|Purdue Cannon|
MINN|PSU|Minnesota–Penn State|Governor's Victory Bell|
MINN|NEB|Minnesota–Nebraska|$5 Bits of Broken Chair Trophy|
MSU|PSU|Michigan State–Penn State|Land Grant Trophy|
IND|MSU|Indiana–Michigan State|Old Brass Spittoon|
ND|PUR|Notre Dame–Purdue|Shillelagh Trophy|
ND|MSU|Notre Dame–Michigan State|Megaphone Trophy|
ND|STAN|Notre Dame–Stanford|Legends Trophy|
ND|NAVY|Notre Dame–Navy||
LSU|ARK|Battle for the Boot|Golden Boot|
ARK|MIZ|Battle Line Rivalry|Battle Line Trophy|f
ALA|TENN|Third Saturday in October||
TENN|VAN|Tennessee–Vanderbilt||f
UGA|AUB|Deep South's Oldest Rivalry||
FSU|MIA|Florida State–Miami||
UNC|NCST|North Carolina–NC State||f
UNC|DUKE|North Carolina–Duke|Victory Bell|
ORE|WASH|Oregon–Washington||f
KU|MIZ|Border War||
TCU|SMU|Battle for the Iron Skillet|Iron Skillet|
BAY|TCU|Baylor–TCU||
TTU|TEX|Texas–Texas Tech|Chancellor's Spurs|
KSU|ISU|Farmageddon||
AFA|ARMY|Commander-in-Chief's Trophy series||
AFA|NAVY|Commander-in-Chief's Trophy series||
CSU|WYO|Border War|Bronze Boot|
COLO|CSU|Rocky Mountain Showdown|Centennial Cup|
NEB|COLO|Nebraska–Colorado||
FRES|SDSU|Battle for the Oil Can|Old Oil Can|
BSU|FRES|Boise State–Fresno State|Milk Can|
NEV|UNLV|Battle for Nevada|Fremont Cannon|f
CIN|MOH|Battle for the Victory Bell|Victory Bell|
CIN|LOU|Cincinnati–Louisville|Keg of Nails|
PITT|PSU|Pitt–Penn State||
VT|WVU|Virginia Tech–West Virginia|Black Diamond Trophy|
MD|WVU|Maryland–West Virginia||
SYR|BC|Syracuse–Boston College||
MIA|FLA|Miami–Florida||
AKR|KENT|Akron–Kent State|Wagon Wheel|f
BGSU|TOL|Battle of I-75|Battle of I-75 Trophy|f
CMU|WMU|Central Michigan–Western Michigan|Victory Cannon|f
MOH|OHIO|Battle of the Bricks||
MRSH|OHIO|Battle for the Bell|The Bell|
TROY|USA|Battle for the Belt|The Belt|f
APP|GASO|Appalachian State–Georgia Southern||
GASO|GAST|Modern Day Hate||f
HOU|RICE|Bayou Bucket Classic|Bayou Bucket|
UNM|NMSU|Rio Grande Rivalry||
NMSU|UTEP|Battle of I-10||
HAW|WYO|Hawaii–Wyoming|Paniolo Trophy|
USU|WYO|Bridger's Battle|Bridger Rifle|
USU|BYU|Utah State–BYU|Old Wagon Wheel|
JMU|ODU|Royal Rivalry||
LT|USM|Rivalry in Dixie||
LA|ULM|Battle on the Bayou||f
MTSU|WKU|100 Miles of Hate||f
UCF|USF|War on I-4||
FAU|FIU|Shula Bowl|Don Shula Award|
UTSA|TXST|I-35 Rivalry||
UNT|SMU|Safeway Bowl||
CONN|MASS|UConn–UMass||
UCLA|CAL|UCLA–California||`;
  D.rivs = rv.trim().split('\n').map((r, i) => {
    const f = r.split('|');
    return { i, a: f[0], b: f[1], name: f[2], trophy: f[3] || '', fin: f[4].includes('f'), neu: f[4].includes('n') };
  });
  D.rivOf = (id) => D.rivs.filter((r) => (r.a === id || r.b === id) && (!D.act || (D.act[r.a] && D.act[r.b])));

  // Game-day traditions (real, described in our own words)
  D.trad = {
    WIS: ['Jump Around', 'Between the third and fourth quarters the whole stadium bounces and the upper deck sways.'],
    CLEM: ["Howard's Rock and the Hill", 'Players rub the rock and run down the hill into Death Valley.'],
    IOWA: ['The Wave', 'After the first quarter, 69,000 people turn and wave to the children’s hospital overlooking Kinnick.'],
    VT: ['Enter Sandman', 'Lane Stadium jumps so hard at the entrance that the press box shakes.'],
    TENN: ['Running Through the T', 'The Pride of the Southland band forms a giant T and the Vols run through it.'],
    PSU: ['The White Out', 'More than 100,000 people in white for the biggest night game of the year.'],
    OSU: ['Script Ohio', 'The marching band writes Ohio in script and a sousaphone player dots the i.'],
    TAMU: ['Midnight Yell and the 12th Man', 'Yell practice at midnight on Friday. The student body stands the entire game.'],
    ND: ['Play Like a Champion Today', 'Players slap the sign on the way out of the tunnel. The mural watches from the library.'],
    AUB: ['War Eagle Flight', 'An eagle circles Jordan-Hare and lands at midfield before kickoff.'],
    FSU: ['The Planting of the Spear', 'A rider on an Appaloosa plants a flaming spear at midfield.'],
    MICH: ['Touching the Banner', 'The team runs out of the tunnel and leaps to touch the M Club banner.'],
    LSU: ['Saturday Night in Death Valley', 'Night games in Tiger Stadium are the loudest in the sport.'],
    ALA: ['Rammer Jammer', 'The cheer the Million Dollar Band strikes up when a win is in hand.'],
    UGA: ['Light Up Sanford', 'Before the fourth quarter the crowd lights up the stadium and the hedges glow red.'],
    TEX: ['Bevo and the cannon', 'A longhorn steer on the sideline and Smokey the Cannon after every score.'],
    OU: ['The Sooner Schooner', 'A covered wagon pulled by two ponies crosses the field after scores.'],
    NEB: ['The Tunnel Walk', 'The team walks out to a sellout crowd. The streak dates to 1962.'],
    ARK: ['Calling the Hogs', 'Seventy thousand people call the Hogs in unison.'],
    MISS: ['The Grove', 'Ten acres of tents and chandeliers. The best tailgate in the sport.'],
    FLA: ['The Gator Chomp', 'The Swamp does the chomp and sings together between the third and fourth quarters.'],
    SC: ['2001 and Sandstorm', 'The team enters to the 2001 theme and the towels spin on every kickoff.'],
    ORE: ['The Duck on a Motorcycle', 'The mascot rides out ahead of the team. It never rains in Autzen Stadium.'],
    USC: ['Traveler', 'A white horse gallops the Coliseum after every Trojan score.'],
    WVU: ['Country Roads', 'After a win the whole stadium stays and sings.'],
    COLO: ["Ralphie's Run", 'A live buffalo leads the team onto Folsom Field at full speed.'],
    TTU: ['The Masked Rider', 'A rider in black on a black horse leads the team out.'],
    MSST: ['Cowbells', 'Tens of thousands of cowbells ring on every big down.'],
    KSU: ['The Wabash Cannonball', 'The whole student section rocks back and forth in time with the band.'],
    PUR: ['The Big Bass Drum', 'The band wheels out one of the largest drums in the world.'],
    WASH: ['Sailgating', 'Fans arrive at Husky Stadium by boat on Lake Washington.'],
    BSU: ['The Blue', 'The only blue turf in the sport.'],
    AFA: ['The Flyover', 'Cadets march on, the falcon flies at halftime, and jets cross the stadium.'],
    ARMY: ['The March On', 'The Corps of Cadets marches onto the field before kickoff.'],
    NAVY: ['The March On', 'The Brigade of Midshipmen marches onto the field before kickoff.'],
    UTAH: ['The MUSS', 'The student section stands and sings the fight song after every score.'],
    MSU: ['Zeke the Wonder Dog', 'A frisbee dog works the field between quarters.'],
    MINN: ['Ski-U-Mah', 'The oldest cheer in the Big Ten rings around the stadium.'],
    APP: ['The Rock', 'Kidd Brewer Stadium sits at 3,300 feet and fills with black and gold.'],
    HAW: ["The Ha'a", 'The team performs a Hawaiian war chant before kickoff.'],
  };

  // Recruiting geography: state | weight (share of FBS talent, rough) | lat | lon | sample hometowns
  const st = `
TX|13|31.2|-97.8|Houston,Dallas,Katy,San Antonio,Austin,Fort Worth,Tyler
FL|12|28.1|-81.7|Miami,Tampa,Jacksonville,Orlando,Fort Lauderdale,Lakeland
CA|10|35.4|-119.3|Los Angeles,San Diego,Santa Ana,Sacramento,Oakland,Long Beach
GA|9|32.9|-83.6|Atlanta,Buford,Savannah,Valdosta,Marietta,Macon
OH|5|40.2|-82.8|Cleveland,Cincinnati,Columbus,Massillon,Toledo,Dayton
AL|4|32.8|-86.8|Birmingham,Mobile,Montgomery,Hoover
LA|4|30.9|-91.9|New Orleans,Baton Rouge,Shreveport,Lafayette
NC|4|35.5|-79.6|Charlotte,Raleigh,Greensboro,Fayetteville
PA|3.5|40.6|-77.4|Philadelphia,Pittsburgh,Harrisburg,Erie
MI|3|43.0|-84.5|Detroit,Grand Rapids,Southfield,Saginaw
IL|3|40.0|-89.2|Chicago,Naperville,East St. Louis,Peoria
TN|3|35.8|-86.4|Memphis,Nashville,Knoxville,Chattanooga
VA|3|37.5|-78.3|Virginia Beach,Richmond,Norfolk,Hampton
NJ|3|40.2|-74.6|Newark,Paramus,Camden,Jersey City
MS|2.5|32.7|-89.7|Jackson,Hattiesburg,Starkville,Biloxi
SC|2.5|33.9|-80.9|Columbia,Charleston,Rock Hill,Greenville
MD|2.5|39.0|-76.8|Baltimore,Hyattsville,Olney
IN|2|39.8|-86.2|Indianapolis,Fort Wayne,Carmel
MO|2|38.4|-92.3|St. Louis,Kansas City,Lee's Summit
AZ|2|33.5|-111.9|Phoenix,Chandler,Scottsdale,Tucson
OK|1.5|35.5|-97.3|Tulsa,Oklahoma City,Jenks
WA|1.5|47.3|-121.5|Seattle,Tacoma,Bellevue
UT|1.2|40.4|-111.8|Salt Lake City,Lehi,Provo
AR|1.2|34.8|-92.3|Little Rock,Bentonville
KY|1.2|37.6|-85.0|Louisville,Lexington
WI|1.2|43.8|-89.2|Milwaukee,Madison,Green Bay
NY|1|42.0|-75.0|Brooklyn,Buffalo,Syracuse
MN|1|45.0|-93.4|Minneapolis,Lakeville,Eden Prairie
IA|1|41.8|-93.2|Des Moines,Cedar Rapids,Iowa City
CO|1|39.6|-105.0|Denver,Aurora,Highlands Ranch
NV|1|36.2|-115.2|Las Vegas,Henderson,Reno
OR|0.8|44.4|-122.5|Portland,Eugene,Lake Oswego
KS|0.8|38.6|-96.5|Wichita,Overland Park
NE|0.6|41.0|-97.2|Omaha,Lincoln
MA|0.6|42.3|-71.5|Boston,Springfield
HI|0.6|21.4|-157.9|Honolulu,Kapolei
CT|0.5|41.6|-72.7|New Haven,Hartford
DC|0.5|38.9|-77.0|Washington
WV|0.3|38.6|-80.6|Charleston,Morgantown
ID|0.3|43.6|-116.2|Boise,Meridian
NM|0.3|35.0|-106.5|Albuquerque
ND|0.2|46.9|-97.0|Fargo,Bismarck
DE|0.2|39.2|-75.5|Wilmington`;
  D.states = st.trim().split('\n').map((r) => {
    const f = r.split('|');
    return { st: f[0], w: +f[1], lat: +f[2], lon: +f[3], towns: f[4].split(',') };
  });
  D.stById = {};
  D.states.forEach((s) => (D.stById[s.st] = s));

  D.first = 'Jalen,Marcus,Tyler,Caleb,Jordan,Malik,Ethan,Darius,Cole,Trey,Xavier,Mason,Isaiah,Brock,Devin,Luke,Andre,Carter,Jaylen,Noah,Bryce,Cam,Tanner,Elijah,Kyle,Micah,Hunter,Zion,Drew,Owen,Kaden,Josiah,Grant,DeShawn,Wyatt,Nate,Jamal,Cooper,Quinn,Tre,Gavin,Amari,Blake,Rashad,Sam,Dante,Jake,Kellen,Miles,Desmond,Emeka,Tavita,Kai,Mateo,Luis,Sione,Keanu,Ty,Ray,Colt'.split(',');
  D.last = 'Williams,Johnson,Carter,Brooks,Hayes,Sullivan,Jackson,Reed,Turner,Mitchell,Harris,Coleman,Bennett,Foster,Griffin,Russell,Patterson,Simmons,Henderson,Wallace,Hughes,Bryant,Okafor,Ramirez,Nguyen,Schmidt,Kowalski,Larsen,Fuentes,Tuiasosopo,Whitfield,Barnes,Dawson,Pruitt,McAllister,Vance,Holloway,Stokes,Baptiste,Lindqvist,Moreno,Adeyemi,Castellano,Hargrove,Thibodeaux,Nakamura,Odom,Prescott,Ridley,Sanford,Tate,Underwood,Varga,Winslow,Yates,Zeller,Banks,Cross,Delgado,Easley,Finch,Gaines,Hollis,Ingram,Jeffers,Kline,Lott,Mabry,Nix,Ogden'.split(',');
  D.cfirst = 'Mike,Dan,Kirk,Lance,Brent,Tom,Bill,Curt,Dave,Ed,Jeff,Greg,Mark,Rick,Steve,Tony,Will,Ray,Hal,Clay,Bo,Rhett,Shane,Kenny,Walt,Lou,Pat,Jim,Barry,Scott,Derek,Marcus,Deon,Terrence,Andre,Luis,Kane,Ty'.split(',');
  D.clast = 'Hargrave,Stoddard,Kellerman,Brandt,Whitlock,Marsh,Delacroix,Pruett,Rourke,Vandermeer,Castile,Oakley,Lindgren,Bascombe,Thorne,Yarbrough,Mercer,Halloran,Dunleavy,Quarles,Sandoval,Weatherby,Kincaid,Abernathy,Tolliver,Rask,Fontenot,Guidry,Brannigan,Sorensen,Okoye,Maddox,Presley,Winfield,Cutler,Novak,Easton,Rivers'.split(',');
  D.dfirst = 'Hollis,Caldwell,Margaret,T. Boone,Whit,Lorraine,Chip,Eleanor,Royce,Dottie,Sterling,Beau,Vivian,Hank,Gus'.split(',');
  D.dlast = 'Ashworth,Pennington,Van Der Berg,Holcomb,Truesdale,McCandless,Larrabee,Whitaker,Beauregard,Sturdivant,Kohlmeyer,Ostrander'.split(',');
  D.dbiz = ['oil and gas', 'regional banking', 'trucking and logistics', 'commercial real estate', 'private equity', 'grocery chain', 'agribusiness', 'auto dealerships', 'software', 'homebuilding', 'insurance', 'medical devices'];
  D.phil = ['Air Raid', 'Pro-style', 'Spread option', 'Power run', 'RPO tempo', 'West Coast'];
  D.bowls = ['Citrus', 'Alamo', 'Gator', 'Holiday', 'Las Vegas', 'Music City', 'Liberty', 'Sun', 'Pinstripe', 'Independence', 'Texas', 'Military', 'Birmingham', 'Armed Forces', 'Hawaii', 'New Mexico', 'Boca Raton', 'Cure', 'Frisco', 'New Orleans', 'Arizona', 'Bahamas', 'Fenway', 'First Responder', "Duke's Mayo", 'Pop-Tarts', 'ReliaQuest', 'Guaranteed Rate', 'LA', 'Myrtle Beach', 'Camellia', 'Famous Idaho Potato', '68 Ventures', 'GameAbove Sports', 'Salute to Veterans'];
  D.nyBowls = ['Rose', 'Sugar', 'Orange', 'Cotton', 'Fiesta', 'Peach'];
  D.setEra(2026);
})(typeof window !== 'undefined' ? window : globalThis);
