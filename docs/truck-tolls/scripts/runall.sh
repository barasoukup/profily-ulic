set -e
export L='[["Náchod (hranice PL)","Svitavy"],["Náchod (hranice PL)","Brno","Svitavy"],["Náchod","Prostějov"],["Plzeň","Louny"],["Plzeň","Chomutov"],["Chomutov","Folmava (hranice DE)"],["Karlovy Vary","Cínovec (hranice DE)"],["Zlín","Břeclav"],["Znojmo","Uherské Hradiště"],["Jihlava","Písek"],["Hradec Králové","Krnov"],["Beroun","Dolní Dvořiště (hranice AT)"],["Kutná Hora","Svitavy"],["Jindřichův Hradec","Mikulov"],["Karlovy Vary","Beroun"],["Liberec","Most"],["Ústí nad Labem","Jičín"],["Mladá Boleslav","Rakovník"],["Brno","Dolní Dvořiště (hranice AT)"],["Náchod (hranice PL)","Olomouc"],["Brno","Uherské Hradiště"],["Pardubice","Tábor"],["Hodonín","Svitavy"]]'
R='{"mw":7.0691,"i":4.6221}'
(O=od.json node --max-old-space-size=7000 all2.mjs; O=c0.json node --max-old-space-size=7000 cur.mjs)2>e1 &
(export NET=2027;O=od_s1.json node --max-old-space-size=7000 all2.mjs; O=k1.json node --max-old-space-size=7000 cur.mjs)2>e2 &
wait
(export P="$R";O=od_s0r.json node --max-old-space-size=7000 all2.mjs; O=k0r.json node --max-old-space-size=7000 cur.mjs)2>e3 &
(export NET=2027 P="$R";O=od_s2.json node --max-old-space-size=7000 all2.mjs; O=k2.json node --max-old-space-size=7000 cur.mjs)2>e4 &
wait
cp od.json od_s0.json
