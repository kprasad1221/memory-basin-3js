// Five measured ramps from Living Particles c654ae4, palettes/stellar-tide-court.take-a.json.
export const ramps = {
 "water": {
  "role": "emission",
  "domain": "activation",
  "curve": 1,
  "emissionScale": 1,
  "stops": [
   {
    "id": "recess",
    "position": 0,
    "color": "#030d1c"
   },
   {
    "id": "water",
    "position": 0.3,
    "color": "#043040"
   },
   {
    "id": "panel",
    "position": 0.6,
    "color": "#237177"
   },
   {
    "id": "panel-bright",
    "position": 0.82,
    "color": "#1b8a91"
   },
   {
    "id": "glint",
    "position": 1,
    "color": "#fafafd"
   }
  ]
 },
 "inlay": {
  "role": "accent",
  "domain": "event",
  "curve": 1,
  "emissionScale": 1,
  "stops": [
   {
    "id": "inlay-rest",
    "position": 0,
    "color": "#a29e7f"
   },
   {
    "id": "ember",
    "position": 0.3,
    "color": "#b9945e"
   },
   {
    "id": "amber",
    "position": 0.6,
    "color": "#b1864f"
   },
   {
    "id": "gold",
    "position": 0.85,
    "color": "#fde9b3"
   },
   {
    "id": "flare",
    "position": 1,
    "color": "#faf0e2"
   }
  ]
 },
 "filament": {
  "role": "emission",
  "domain": "reply",
  "curve": 1,
  "emissionScale": 1,
  "stops": [
   {
    "id": "thread-rest",
    "position": 0,
    "color": "#59879d"
   },
   {
    "id": "thread-lit",
    "position": 0.55,
    "color": "#2ba9b6"
   },
   {
    "id": "node",
    "position": 1,
    "color": "#e2f6fb"
   }
  ]
 },
 "canopy": {
  "role": "atmosphere",
  "domain": "sustain",
  "curve": 1,
  "emissionScale": 1,
  "stops": [
   {
    "id": "night",
    "position": 0,
    "color": "#081c30"
   },
   {
    "id": "tracery-rest",
    "position": 0.5,
    "color": "#a5a080"
   },
   {
    "id": "tracery-lit",
    "position": 1,
    "color": "#fae4aa"
   }
  ]
 },
 "stone": {
  "role": "surface",
  "domain": "light",
  "curve": 1,
  "emissionScale": 1,
  "stops": [
   {
    "id": "stone-shadow",
    "position": 0,
    "color": "#00020e"
   },
   {
    "id": "stone",
    "position": 0.6,
    "color": "#09131d"
   },
   {
    "id": "stone-lit",
    "position": 1,
    "color": "#363535"
   }
  ]
 }
};
