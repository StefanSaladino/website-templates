export const VIEWS=[
  {
    "id": "approach",
    "area": "outside",
    "neighbors": [
      "exterior",
      "porch"
    ],
    "number": "01",
    "src": "photos/approach.webp",
    "source": "https://commons.wikimedia.org/wiki/File:Approaching_Farnsworth_House_by_Mies_Van_Der_Rohe.jpg",
    "portrait": false,
    "title": "The approach",
    "subtitle": "Among the trees, a line."
  },
  {
    "id": "exterior",
    "area": "outside",
    "neighbors": [
      "approach",
      "porch"
    ],
    "number": "02",
    "src": "photos/exterior.webp",
    "source": "https://commons.wikimedia.org/wiki/File:Farnsworth_House_by_Mies_Van_Der_Rohe_-_exterior-2.jpg",
    "portrait": false,
    "title": "The pavilion",
    "subtitle": "Steel, glass and landscape."
  },
  {
    "id": "porch",
    "area": "outside",
    "neighbors": [
      "approach",
      "exterior",
      "interior"
    ],
    "number": "03",
    "src": "photos/porch.webp",
    "source": "https://commons.wikimedia.org/wiki/File:Farnsworth_House_by_Mies_Van_Der_Rohe_-_porch.jpg",
    "portrait": false,
    "title": "The threshold",
    "subtitle": "Between inside and outside."
  },
  {
    "id": "interior",
    "area": "inside",
    "neighbors": [
      "porch",
      "living",
      "hearth"
    ],
    "number": "04",
    "src": "photos/interior.webp",
    "source": "https://commons.wikimedia.org/wiki/File:Farnsworth_House_by_Mies_Van_Der_Rohe_-_interior.jpg",
    "portrait": false,
    "title": "The interior",
    "subtitle": "One space, many perspectives."
  },
  {
    "id": "living",
    "area": "inside",
    "neighbors": [
      "interior",
      "hearth"
    ],
    "number": "05",
    "src": "photos/living.webp",
    "source": "https://commons.wikimedia.org/wiki/File:Farnsworth_House_by_Mies_Van_Der_Rohe_-_interior-2.jpg",
    "portrait": false,
    "title": "The living area",
    "subtitle": "Light defines the space."
  },
  {
    "id": "hearth",
    "area": "inside",
    "neighbors": [
      "interior",
      "living"
    ],
    "number": "06",
    "src": "photos/hearth.webp",
    "source": "https://commons.wikimedia.org/wiki/File:Farnsworth_House_by_Mies_Van_Der_Rohe_-_interior_fireplace.jpg",
    "portrait": false,
    "title": "The hearth",
    "subtitle": "The domestic centre."
  }
];
export function resolve(id){return VIEWS.find(v=>v.id===id)||VIEWS[0]}
export function adjacent(id){return resolve(id).neighbors.map(resolve)}
