export const VIEWS=[
  {
    "id": "approach",
    "it": "L’arrivo",
    "en": "The approach",
    "subIt": "Tra gli alberi, una linea.",
    "subEn": "Among the trees, a line.",
    "area": "outside",
    "neighbors": [
      "exterior",
      "porch"
    ],
    "number": "01",
    "src": "photos/approach.webp",
    "source": "https://commons.wikimedia.org/wiki/File:Approaching_Farnsworth_House_by_Mies_Van_Der_Rohe.jpg",
    "portrait": false
  },
  {
    "id": "exterior",
    "it": "Il padiglione",
    "en": "The pavilion",
    "subIt": "Acciaio, vetro e paesaggio.",
    "subEn": "Steel, glass and landscape.",
    "area": "outside",
    "neighbors": [
      "approach",
      "porch"
    ],
    "number": "02",
    "src": "photos/exterior.webp",
    "source": "https://commons.wikimedia.org/wiki/File:Farnsworth_House_by_Mies_Van_Der_Rohe_-_exterior-2.jpg",
    "portrait": false
  },
  {
    "id": "porch",
    "it": "La soglia",
    "en": "The threshold",
    "subIt": "Tra interno ed esterno.",
    "subEn": "Between inside and outside.",
    "area": "outside",
    "neighbors": [
      "approach",
      "exterior",
      "interior"
    ],
    "number": "03",
    "src": "photos/porch.webp",
    "source": "https://commons.wikimedia.org/wiki/File:Farnsworth_House_by_Mies_Van_Der_Rohe_-_porch.jpg",
    "portrait": false
  },
  {
    "id": "interior",
    "it": "Lo spazio",
    "en": "The interior",
    "subIt": "Un solo spazio, molte prospettive.",
    "subEn": "One space, many perspectives.",
    "area": "inside",
    "neighbors": [
      "porch",
      "living",
      "kitchen",
      "hearth"
    ],
    "number": "04",
    "src": "photos/interior.webp",
    "source": "https://commons.wikimedia.org/wiki/File:Farnsworth_House_by_Mies_Van_Der_Rohe_-_interior.jpg",
    "portrait": false
  },
  {
    "id": "living",
    "it": "Il soggiorno",
    "en": "The living area",
    "subIt": "La luce disegna l’ambiente.",
    "subEn": "Light defines the space.",
    "area": "inside",
    "neighbors": [
      "interior",
      "hearth"
    ],
    "number": "05",
    "src": "photos/living.webp",
    "source": "https://commons.wikimedia.org/wiki/File:Farnsworth_House_by_Mies_Van_Der_Rohe_-_interior-2.jpg",
    "portrait": false
  },
  {
    "id": "hearth",
    "it": "Il focolare",
    "en": "The hearth",
    "subIt": "Il centro domestico.",
    "subEn": "The domestic centre.",
    "area": "inside",
    "neighbors": [
      "interior",
      "living",
      "kitchen"
    ],
    "number": "06",
    "src": "photos/hearth.webp",
    "source": "https://commons.wikimedia.org/wiki/File:Farnsworth_House_by_Mies_Van_Der_Rohe_-_interior_fireplace.jpg",
    "portrait": false
  },
  {
    "id": "kitchen",
    "it": "La cucina",
    "en": "The kitchen",
    "subIt": "La funzione incontra la forma.",
    "subEn": "Function meets form.",
    "area": "inside",
    "neighbors": [
      "interior",
      "hearth"
    ],
    "number": "07",
    "src": "photos/kitchen.webp",
    "source": "https://commons.wikimedia.org/wiki/File:Farnsworth_House_by_Mies_Van_Der_Rohe_-_interior_kitchen.jpg",
    "portrait": true
  }
];
export function resolve(id){return VIEWS.find(v=>v.id===id)||VIEWS[0]}
export function adjacent(id){return resolve(id).neighbors.map(resolve)}
