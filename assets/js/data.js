/* =========================================================
   Mr BENZ — configuration & catalogue (Yaoundé, Cameroun)
   Modifiez ici le numéro WhatsApp, la devise et les véhicules.
   ========================================================= */
window.MRB_CONFIG = {
  brand: 'Mr BENZ',
  // Numéro WhatsApp au format international (Cameroun +237)
  whatsapp: '237687355383',
  phoneDisplay: '+237 6 87 35 53 83',
  email: 'mrbenzcameroun@gmail.com',
  address: 'Yaoundé, Cameroun',
  hours: { fr: 'Lun – Sam · 8h – 20h', en: 'Mon – Sat · 8am – 8pm' },
  currency: 'FCFA',
  currencyPosition: 'after',
  locations: [
    { id: 'showroom', fr: 'Showroom Mr BENZ — Yaoundé', en: 'Mr BENZ Showroom — Yaoundé' },
    { id: 'airport', fr: 'Aéroport de Yaoundé-Nsimalen', en: 'Yaoundé-Nsimalen Airport' },
    { id: 'bastos', fr: 'Bastos / Centre-ville Yaoundé', en: 'Bastos / Yaoundé City Centre' },
    { id: 'delivery', fr: 'Livraison à votre adresse / hôtel', en: 'Delivery to your address / hotel' }
  ]
};

/*
  modes      : 'rent' (location) et/ou 'sale' (vente)
  category   : 'suv' | 'sedan' | 'sport'
  Prix en FCFA : jour / semaine / mois.  salePrice : prix de vente.
*/
window.MRB_CARS = [
  {
    id: 'mercedes-g63', brand: 'Mercedes-AMG', model: 'G 63', category: 'suv', modes: ['rent'],
    img: 'assets/img/g63.jpg', year: 2025, hp: 585, accel: 4.5, gearbox: 'auto', seats: 5, fuel: 'petrol',
    priceDay: 350000, priceWeek: 2100000, priceMonth: 7500000, deposit: 1500000, km: 250, featured: true,
    desc: {
      fr: "L'icône absolue. Un V8 biturbo de 585 ch dans une silhouette intemporelle, un habitacle cousu main et une présence que rien n'égale.",
      en: 'The absolute icon. A 585 hp twin-turbo V8 in a timeless silhouette, a hand-stitched cabin and a presence nothing else matches.'
    }
  },
  {
    id: 'mercedes-s-class', brand: 'Mercedes-Benz', model: 'Classe S 580', category: 'sedan', modes: ['rent', 'sale'],
    img: 'assets/img/sclass.jpg', year: 2025, hp: 503, accel: 4.4, gearbox: 'auto', seats: 5, fuel: 'hybrid',
    priceDay: 250000, priceWeek: 1500000, priceMonth: 5200000, deposit: 1000000, km: 300,
    salePrice: 89000000, mileage: 6400, featured: true,
    desc: {
      fr: "La référence de la limousine. Sièges massants, suspension pilotée et confort absolu : idéale avec ou sans chauffeur à Yaoundé.",
      en: 'The benchmark limousine. Massage seats, adaptive suspension and total comfort — ideal with or without a chauffeur in Yaoundé.'
    }
  },
  {
    id: 'porsche-911', brand: 'Porsche', model: '911 Carrera S', category: 'sport', modes: ['rent', 'sale'],
    img: 'assets/img/p911.jpg', year: 2024, hp: 450, accel: 3.5, gearbox: 'auto', seats: 4, fuel: 'petrol',
    priceDay: 300000, priceWeek: 1850000, priceMonth: 6400000, deposit: 1500000, km: 200,
    salePrice: 98000000, mileage: 8200, featured: true,
    desc: {
      fr: "Soixante ans d'évolution pour une précision chirurgicale. Le flat-six de 450 ch répond à la moindre intention.",
      en: 'Sixty years of evolution for surgical precision. The 450 hp flat-six answers your slightest intention.'
    }
  },
  {
    id: 'mercedes-amg-gt', brand: 'Mercedes-AMG', model: 'GT 63 Coupé', category: 'sport', modes: ['rent', 'sale'],
    img: 'assets/img/amggt.jpg', year: 2025, hp: 585, accel: 3.2, gearbox: 'auto', seats: 4, fuel: 'petrol',
    priceDay: 350000, priceWeek: 2150000, priceMonth: 7600000, deposit: 1500000, km: 200,
    salePrice: 118000000, mileage: 3800,
    desc: {
      fr: "Long capot, V8 rageur et transmission intégrale : une grand tourisme qui transforme chaque trajet en événement.",
      en: 'Long bonnet, snarling V8 and all-wheel drive: a grand tourer that turns every drive into an event.'
    }
  },
  {
    id: 'porsche-cayenne', brand: 'Porsche', model: 'Cayenne Coupé', category: 'suv', modes: ['rent', 'sale'],
    img: 'assets/img/cayenne.jpg', year: 2025, hp: 353, accel: 5.4, gearbox: 'auto', seats: 5, fuel: 'petrol',
    priceDay: 200000, priceWeek: 1200000, priceMonth: 4200000, deposit: 800000, km: 300,
    salePrice: 72000000, mileage: 9100,
    desc: {
      fr: "Le SUV qui se conduit comme une sportive. Polyvalent, raffiné et parfaitement à l'aise en ville comme sur route.",
      en: 'The SUV that drives like a sports car. Versatile, refined and equally at home in the city or on the highway.'
    }
  },
  {
    id: 'mercedes-g63-night', brand: 'Mercedes-AMG', model: 'G 63 Magno Edition', category: 'suv', modes: ['sale'],
    img: 'assets/img/hero.jpg', year: 2025, hp: 585, accel: 4.5, gearbox: 'auto', seats: 5, fuel: 'petrol',
    salePrice: 145000000, mileage: 1900,
    desc: {
      fr: "Configuration exclusive Pack Nuit, peinture noir obsidienne et intérieur cuir Nappa. Disponible immédiatement à notre showroom de Yaoundé.",
      en: 'Exclusive Night Package configuration, obsidian black finish and Nappa leather interior. Available immediately at our Yaoundé showroom.'
    }
  }
];
