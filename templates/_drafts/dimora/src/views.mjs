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
    "subtitle": "Among the trees, a line.",
    "hotspots": [
      {
        "target": "porch",
        "x": 0.46,
        "y": 0.55,
        "label": "Approach the house"
      }
    ]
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
    "subtitle": "Steel, glass and landscape.",
    "hotspots": []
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
    "subtitle": "Between inside and outside.",
    "hotspots": [
      {
        "target": "interior",
        "x": 0.64,
        "y": 0.62,
        "label": "Step inside"
      }
    ]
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
    "subtitle": "One space, many perspectives.",
    "hotspots": [
      {
        "target": "living",
        "x": 0.39,
        "y": 0.71,
        "label": "Explore the living area"
      }
    ]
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
    "subtitle": "Light defines the space.",
    "hotspots": [
      {
        "target": "hearth",
        "x": 0.26,
        "y": 0.62,
        "label": "Inspect the hearth"
      }
    ]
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
    "subtitle": "The domestic centre.",
    "hotspots": []
  }
];
export function resolve(id){return VIEWS.find(v=>v.id===id)||VIEWS[0]}
export function adjacent(id){return resolve(id).neighbors.map(resolve)}
