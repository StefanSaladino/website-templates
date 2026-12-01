// Team-inspired design swatches, not official equipment specifications or logos.
// Current references: https://www.designyourway.net/blog/nhl-team-color-codes/
// https://teampalettes.com/nhl (older listing includes Arizona; Utah updated).
// Alternate/retro inspiration: https://www.nhl.com/news/nhl-reveals-adidas-reverse-retro-jerseys-319633384
// Reference colours approximated for photographic pad rendering, not licensed uniform replicas.
import {emptyPalette,setZone} from './colour.mjs';
const groups={
  "Current": [
    [
      "anaheim",
      "Anaheim Ducks",
      "F47A38",
      "000000",
      "B9975B"
    ],
    [
      "boston",
      "Boston Bruins",
      "000000",
      "FFB81C"
    ],
    [
      "buffalo",
      "Buffalo Sabres",
      "003087",
      "FFB81C"
    ],
    [
      "calgary",
      "Calgary Flames",
      "C8102E",
      "F1BE48"
    ],
    [
      "carolina",
      "Carolina Hurricanes",
      "CC0000",
      "000000",
      "A2AAAD"
    ],
    [
      "chicago",
      "Chicago Blackhawks",
      "CF0A2C",
      "000000"
    ],
    [
      "colorado",
      "Colorado Avalanche",
      "6F263D",
      "236192",
      "A2AAAD"
    ],
    [
      "columbus",
      "Columbus Blue Jackets",
      "002654",
      "CE1126",
      "A4A9AD"
    ],
    [
      "dallas",
      "Dallas Stars",
      "006847",
      "000000",
      "8F8F8C"
    ],
    [
      "detroit",
      "Detroit Red Wings",
      "CE1126"
    ],
    [
      "edmonton",
      "Edmonton Oilers",
      "041E42",
      "FF4C00"
    ],
    [
      "florida",
      "Florida Panthers",
      "C8102E",
      "041E42",
      "B9975B"
    ],
    [
      "los-angeles",
      "Los Angeles Kings",
      "000000",
      "A2AAAD"
    ],
    [
      "minnesota",
      "Minnesota Wild",
      "024930",
      "A6192E",
      "EAAA00",
      "DDCBA4"
    ],
    [
      "montreal",
      "Montreal Canadiens",
      "AF1E2D",
      "192168"
    ],
    [
      "nashville",
      "Nashville Predators",
      "FFB81C",
      "041E42"
    ],
    [
      "new-jersey",
      "New Jersey Devils",
      "CE1126",
      "000000"
    ],
    [
      "islanders",
      "New York Islanders",
      "00539B",
      "F47D30"
    ],
    [
      "rangers",
      "New York Rangers",
      "0038A8",
      "CE1126"
    ],
    [
      "ottawa",
      "Ottawa Senators",
      "000000",
      "C52032",
      "C2912C"
    ],
    [
      "philadelphia",
      "Philadelphia Flyers",
      "F74902",
      "000000"
    ],
    [
      "pittsburgh",
      "Pittsburgh Penguins",
      "000000",
      "FCB514"
    ],
    [
      "san-jose",
      "San Jose Sharks",
      "006D75",
      "000000",
      "EA4B0F"
    ],
    [
      "seattle",
      "Seattle Kraken",
      "001628",
      "99D9D9",
      "E9072B",
      "68A2B9"
    ],
    [
      "st-louis",
      "St. Louis Blues",
      "002F87",
      "FCB514",
      "041E42"
    ],
    [
      "tampa",
      "Tampa Bay Lightning",
      "002868"
    ],
    [
      "toronto",
      "Toronto Maple Leafs",
      "00205B"
    ],
    [
      "utah",
      "Utah Mammoth",
      "000000",
      "6CACE4"
    ],
    [
      "vancouver",
      "Vancouver Canucks",
      "00205B",
      "00843D"
    ],
    [
      "vegas",
      "Vegas Golden Knights",
      "B4975A",
      "333F42",
      "C8102E",
      "000000"
    ],
    [
      "washington",
      "Washington Capitals",
      "C8102E",
      "041E42"
    ],
    [
      "winnipeg",
      "Winnipeg Jets",
      "041E42",
      "004C97",
      "AC162C",
      "A2AAAD"
    ]
  ],
  "Alternate": [
    [
      "buffalo-goat",
      "Buffalo — Black & red",
      "171717",
      "C8102E",
      "A2AAAD"
    ],
    [
      "calgary-blasty",
      "Calgary — Blasty",
      "171717",
      "C8102E",
      "F1BE48"
    ],
    [
      "carolina-black",
      "Carolina — Black",
      "171717",
      "CC0000",
      "A2AAAD"
    ],
    [
      "dallas-blackout",
      "Dallas — Blackout",
      "171717",
      "00E34F"
    ],
    [
      "edmonton-cream",
      "Edmonton — Oil country",
      "E7D9BD",
      "041E42",
      "FF4C00"
    ],
    [
      "jersey-black",
      "New Jersey — Black",
      "171717",
      "CE1126"
    ],
    [
      "rangers-liberty",
      "NY Rangers — Liberty",
      "041E42",
      "CE1126",
      "A2AAAD"
    ],
    [
      "ottawa-red",
      "Ottawa — Red",
      "C52032",
      "171717",
      "C2912C"
    ],
    [
      "san-jose-black",
      "San Jose — Black",
      "171717",
      "006D75"
    ],
    [
      "seattle-black",
      "Seattle — Black",
      "171717",
      "99D9D9",
      "E9072B"
    ],
    [
      "tampa-black",
      "Tampa Bay — Black",
      "171717",
      "002868",
      "A2AAAD"
    ],
    [
      "toronto-black",
      "Toronto — Black & blue",
      "171717",
      "00205B",
      "6CACE4"
    ],
    [
      "vancouver-skate",
      "Vancouver — Flying Skate",
      "171717",
      "FF4C00",
      "FFD100"
    ],
    [
      "vegas-steel",
      "Vegas — Steel grey",
      "333F42",
      "B4975A",
      "C8102E"
    ],
    [
      "minnesota-78",
      "Minnesota — Green & gold",
      "00843D",
      "FFCD00"
    ]
  ],
  "Retro": [
    [
      "mighty-ducks",
      "Mighty Ducks of Anaheim",
      "53284F",
      "00685E",
      "C1C6C8"
    ],
    [
      "hartford",
      "Hartford Whalers",
      "046A38",
      "003B71",
      "A2AAAD"
    ],
    [
      "quebec",
      "Quebec Nordiques",
      "007AC2",
      "E31837"
    ],
    [
      "north-stars",
      "Minnesota North Stars",
      "00843D",
      "FFCD00"
    ],
    [
      "jets-original",
      "Winnipeg Jets — Original",
      "003E7E",
      "CE1126"
    ],
    [
      "phoenix",
      "Phoenix Coyotes — Kachina",
      "000000",
      "8C2633",
      "E2D6B5",
      "285C4D"
    ],
    [
      "atlanta",
      "Atlanta Thrashers",
      "041E42",
      "5C88DA",
      "C8102E",
      "FFB81C"
    ],
    [
      "seals",
      "California Golden Seals",
      "008C95",
      "FFCD00"
    ],
    [
      "kings-purple",
      "Los Angeles Kings — Forum blue & gold",
      "582C83",
      "FFC72C"
    ],
    [
      "penguins-blue",
      "Pittsburgh — Vintage blue",
      "002D62",
      "70A8D6"
    ],
    [
      "capitals-eagle",
      "Washington — Screaming eagle",
      "002D62",
      "B9975B",
      "171717"
    ],
    [
      "canucks-original",
      "Vancouver — Original blue & green",
      "005DAA",
      "00843D"
    ],
    [
      "blues-vintage",
      "St. Louis — Vintage blue & red",
      "002F87",
      "FFB81C",
      "CE1126"
    ]
  ]
};
export const PRESET_ZONES=Object.freeze(['main-face','northline-lettering','vanta-lettering','zone-1','zone-2','zone-3','zone-4','zone-5','zone-6']);
export const TEAM_PRESETS=Object.freeze(Object.entries(groups).flatMap(([category,rows])=>rows.map(([id,name,...hex])=>Object.freeze({id,name,category,colours:Object.freeze([...new Set(hex.concat('FFFFFF'))].map(c=>'#'+c.toLowerCase()))}))));
const luminance=c=>[.2126,.7152,.0722].reduce((sum,k,i)=>{const v=parseInt(c.slice(1+i*2,3+i*2),16)/255;return sum+k*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4)},0);
const contrast=(a,b)=>(Math.max(luminance(a),luminance(b))+.05)/(Math.min(luminance(a),luminance(b))+.05);
export function paletteForPreset(id){
 const preset=TEAM_PRESETS.find(p=>p.id===id);if(!preset)throw Error('Unknown team colourway');
 const [primary,secondary=primary,accent=secondary,detail=accent]=preset.colours.filter(c=>c!=='#ffffff');const white='#ffffff';
 // A single recognizable pad design per team. Base is the lead team colour;
 // repeated chevrons and diagonals alternate the existing calibrated masks.
 const candidates=[white,...preset.colours],letter=candidates.reduce((a,b)=>contrast(primary,b)>contrast(primary,a)?b:a,white);
 const values=[primary,letter,letter,secondary===primary?white:secondary,accent===primary?white:accent,secondary===primary?white:secondary,detail===primary?white:detail,white,secondary===primary?white:secondary];
 return PRESET_ZONES.reduce((p,z,i)=>setZone(p,z,values[i]),emptyPalette());
}
export function matchingPreset(palette){return TEAM_PRESETS.find(p=>{const target=paletteForPreset(p.id);return PRESET_ZONES.every(z=>target[z]===palette[z]);})?.id||'';}
