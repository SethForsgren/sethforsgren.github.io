'use strict';
// Keep each movement intact. Cut between subjects on a shared shape or gesture.
// One note per exposure. Start and end give the field of view in
// percent of one tile. A field above 100 extends the black optical ground.
const centre=[209,209];
function study(id,label,chord,notes,start,end,pace,contrast,saturation,light,xy){
  return {id,label,chord,notes,firstTile:0,rows:Math.ceil(notes.length/3),scale:start/100,push:(start-end)/100,pace:pace/100,
    xy:xy||Array(9).fill(centre),
    grade:'contrast('+contrast+'%) saturate('+saturation+'%) brightness('+light+'%)'};
}
// Brief, quieter cuts carry an object across the change of setting.
function link(id,label,chord,notes,start,end){
  const shot=study(id,label,chord,notes,start,end,84,102,93,101);
  shot.rhythm=[.98,1.24,.98];
  return shot;
}
const reels=[
  study("pull","Amber espresso gathers beneath a bottomless portafilter and pours in one stream",0,[0,2,4,3,5,2,4,2,1],91,81,105,102,98,108,[[209,199],[209,199],[209,199],[209,199],[209,199],[209,199],[209,199],[209,199],[209,199]]),
  study("bake","A croissant rises and turns golden",3,[1,2,4,3,2,5,4,7,6],86,96,112,103,92,102),
  link("layers","A croissant opens to reveal its honeycomb of air pockets",3,[5,4,2],94,85),
  study("crumb","Pockets of air open inside rising sourdough",1,[1,2,0,2,4,5,6,7,8],96,79,103,105,86,101),
  study("petri","One cell becomes many",6,[0,3,5,6,5,7,8,7,9],96,92,88,104,84,101),
  study("mitosis","The luminous threads of a dividing cell draw apart",2,[3,5,7,8,6,4,7,5,3],107,112,103,100,86,111),
  study("diatoms","Radial patterns of diatoms in dark-field light",4,[5,8,3,6,9,7,6,5,8],116,109,82,101,79,104),
  link("engraving","A diatom leaves its imprint on the paper",4,[7,5,3],96,91),
  study("ink","A curling wave builds up in layers of cut paper, etched lines and ink",6,[2,4,3,5,7,6,8,10,7],90,96,116,102,98,100),
  link("breaker","The printed lines curl into the face of a wave",6,[6,4,3],96,91),
  study("swell","A Pacific breaker curling into whitewater",2,[1,3,4,5,7,8,9,6,4],90,79,88,104,83,101,[[213,198],[216,195],[219,199],[222,206],[225,209],[225,212],[224,212],[221,216],[218,218]]),
  study("tower","Lifeguard towers along Miami Beach",0,[4,5,3,5,6,8,7,6,5],95,94,85,105,90,101,[[209,214],[209,214],[209,214],[209,214],[209,214],[209,214],[209,214],[209,214],[209,214]]),
  study("dives","A dive, a white splash and a quiet pool",1,[8,7,5,3,2,1,3,4,6],96,86,83,106,82,102),
  study("regatta","A regatta seen from directly overhead",1,[8,3,5,6,7,4,5,3,2],78,96,93,102,90,105),
  study("planes","A plane passes overhead",5,[2,4,6,7,9,7,6,4,2],96,92,89,105,91,101),
  link("flock","The plane recedes above a murmuration of starlings",5,[3,4,5],96,93),
  study("birds","Starlings gather and turn in the evening sky",7,[6,5,3,1,2,4,6,8,5],96,88,88,112,92,101,[[209,222],[209,222],[209,222],[209,222],[209,222],[209,222],[209,222],[209,222],[209,222]]),
  study("bridge","The Golden Gate Bridge in changing light and fog",6,[3,4,5,8,7,6,4,3,2],95,80,100,106,87,101,[[211,208],[211,211],[211,212],[211,205],[211,206],[212,210],[213,212],[212,214],[215,214]]),
  link("reflection","The bridge lingers in the glass of a bay window",6,[3,5,4],89,95),
  study("windows","Sunlit bay windows in San Francisco",2,[2,4,5,7,5,4,6,5,2],84,94,77,105,84,102,[[229,209],[213,210],[223,208],[218,211],[212,212],[218,212],[224,207],[212,208],[215,211]]),
  study("cyclists","Cyclists along Ocean Beach at dawn",2,[3,2,5,3,6,4,2,5,3],96,94,84,104,85,102,[[209,214],[209,214],[209,214],[209,214],[209,214],[209,214],[209,214],[209,214],[209,214]]),
  study("turn","The hubs and spokes of bicycle wheels",1,[5,3,2,3,5,6,5,7,3],96,94,75,104,85,102),
  study("football","A soccer ball stitched panel by panel",0,[2,3,4,5,4,5,6,8,5],86,96,106,102,83,104),
  study("serve","A tennis serve on red clay",7,[1,3,6,8,10,7,5,4,3],94,85,88,104,81,102),
  study("arches","Princeton arches through the seasons",1,[9,8,6,7,5,4,3,6,5],95,82,103,102,90,104),
  study("chisels","A maple shaving curls away from a violin maker’s gouge",3,[2,1,3,4,5,3,2,4,5],81,96,89,102,80,101,[[188,230],[191,229],[194,225],[198,219],[203,215],[205,213],[207,210],[209,209],[209,209]]),
  link("maple","A shaving rests on the outline of the violin",3,[4,3,2],88,96),
  study("violin","A violin takes shape on a luthier’s bench",4,[2,4,5,6,8,6,7,9,8],95,96,111,105,87,101),
  study("keys","Inside a piano, felt hammers lift and fall",0,[3,5,7,3,2,5,1,4,7],95,83,84,103,87,101),
  study("strings","Soundholes and strings of vintage acoustic guitars",0,[0,3,5,7,8,7,5,4,3],92,81,80,104,90,103,[[207,208],[207,207],[210,206],[209,205],[205,205],[213,205],[207,201],[208,203],[210,209]]),
  study("riffusion","Riffusion — guitar strings become a spectrogram, then the grooves of a vinyl record",0,[0,3,5,7,8,7,5,4,3],95,96,110,100,99,104),
  study("record","Lowering a vinyl record onto a turntable",5,[3,4,5,7,6,5,3,4,5],95,87,106,104,85,101,[[199,204],[199,204],[199,204],[199,204],[199,204],[199,204],[199,204],[199,204],[199,204]]),
  study("groove","The stylus follows the groove",1,[5,7,8,7,5,7,8,6,4],91,79,85,101,83,103,[[213,213],[211,213],[208,215],[204,215],[199,215],[193,215],[187,215],[184,215],[184,215]]),
  study("fanfare","A winged gramophone sprouts from the record and sets a shoal of flying fish loose",0,[3,5,8,5,7,9,6,8,10],96,94,115,101,93,101),
  study("glass","Molten glass expands into a hollow sphere",4,[0,2,3,4,5,3,4,6,5],79,95,91,101,90,102),
  study("ornament","Heirloom Christmas ornaments in winter light",5,[8,6,4,7,9,5,7,5,3],94,89,92,101,94,109),
  link("crystal","A snow crystal catches the light on a glass ornament",5,[4,6,5],96,84),
  study("frost","A snow crystal grows six delicate branches",6,[3,4,5,6,8,7,9,10,8],78,96,100,103,88,108),
  study("skier","A skier carves a line through fresh snow",6,[8,7,5,6,3,5,4,2,1],95,96,106,107,83,102,[[209,205],[209,205],[209,206],[209,207],[209,209],[209,211],[209,212],[209,213],[209,213]]),
  study("sauna","Sauna stones warm up and disappear into steam",3,[0,2,3,4,5,7,8,9,10],94,81,102,105,89,101),
  study("vapor","Milk blooms in clear water",5,[8,7,5,6,4,5,3,2,0],95,80,84,101,87,105),
  study("silent","Streetlights glow in the San Francisco fog",1,[6,8,5,6,3,7,5,4,2],95,79,88,104,94,101,[[209,203],[209,203],[209,203],[209,203],[209,203],[209,203],[209,203],[209,203],[209,203]]),
  study("stars","The streetlamp slips out of view beneath a sky full of stars",6,[3,5,4,6,8,7,6,8,9],95,87,106,100,97,108),
  study("portraits","Stars trace a profile. Painted animals sweep across halftone portraits and scatter back into the Milky Way.",6,[9,7,6,8,10,7,5,6,8],96,96,116,100,94,100),
  study("nebula","A cloud of interstellar dust finds its reflection in a porcelain cup",4,[8,9,10,8,6,7,5,4,6],88,95,120,101,95,104),
  study("coffee","Pouring a rosetta into espresso",7,[7,5,6,4,3,4,5,6,8],93,84,90,104,89,100,[[209,191],[209,191],[209,191],[209,191],[209,191],[209,191],[209,191],[209,191],[209,191]]),
  link("breakfast","The coffee and the cardamom dough share a marble counter",7,[7,5,3],93,95),
  study("swirl","Twisting a Swedish cardamom bun",0,[2,3,5,4,6,5,7,6,5],96,82,97,104,92,101),
  study("midsommar","Dancers wind ribbons around a Swedish maypole, seen from above",2,[9,7,8,6,7,5,6,4,5],96,86,105,104,95,104),
  study("maize","A shoot of corn grows into a tasselled stalk",5,[0,2,3,4,3,5,6,8,7],80,96,99,104,85,102,[[209,226],[209,226],[209,226],[209,226],[209,226],[209,226],[209,226],[209,226],[209,226]]),
  study("fern","A fiddlehead uncurls in a shaft of sunlight",3,[0,2,3,4,2,5,6,8,7],80,96,97,102,83,104),
  study("flower","An Iceland poppy unfolds",4,[3,4,6,7,5,6,7,8,10],86,96,108,103,86,101),
  link("petals","A few orange poppy petals rest on the painted linen",4,[9,7,5],94,95),
  study("garden","Water lilies appear one brushstroke at a time on bare linen",2,[3,5,4,6,5,7,6,8,9],95,96,142,103,98,100),
  study("plunge","The painted pond comes to life as you fall between the lilies and through the surface",1,[9,8,7,6,5,4,3,2,1],95,89,102,101,97,100),
  study("below","Sinking beneath lily pads, looking up at the last circle of sunlight",0,[2,4,5,3,2,1,3,2,0],90,96,122,101,93,101),
];

// Distance per exposure for individual sequences.
const rhythms={
  portraits:[.93,1.18,1.08,1.29,1.58,1.28,1.25,1.1,.9],
  riffusion:[.84,.92,1.01,1.08,1.42,1.1,1,.94,1.18],
  garden:[1.1,.9,.87,.8,.84,.9,1,1.12,2.2],
  plunge:[.95,1.15,1,.89,.84,.7,.65,.74,.91],
  below:[.98,.97,1.04,1.08,1.13,1.24,1.36,1.52,2.8]
};
// Enter mid-action when the previous shot has already started the gesture.
// In the sky, cut a frame early so the plane keeps receding.
const edits={ink:[1],swell:[5],planes:[0,8],birds:[2],frost:[2],coffee:[1],swirl:[1]};
for(const shot of reels){
  const [first=0,end]=edits[shot.id]||[];
  shot.firstTile=first;
  shot.notes=shot.notes.slice(first,end);
  shot.rhythm??=rhythms[shot.id];
}
