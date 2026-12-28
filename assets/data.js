/* ============================================================
   RAINNS MANAGEMENT — the one place for prices and business details.
   Change a number here and the calculator, the pricing page, the
   booking text and the cleaner's job card all follow.
   (The deploy step also writes these numbers into the pages.)
   ============================================================ */
const SITE = {
  name: 'Rainns Management',
  url: 'https://rainn.io/',
  phoneDisplay: '570.468.4396',
  phoneTel: '+15704684396',
  email: 'aresivan15@icloud.com',
  area: 'Northeast Pennsylvania',
  emergencyRate: 0.25,          // same-day Airbnb surcharge
  closedWeekdays: [0],          // 0 = Sunday
  reviewUrl: '',                // paste the Google review link here when there is one
};

const PRICING = {
  // Residential — Standard (Whole Home) [one-time, weekly/biweekly, monthly]
  standard:{
    studio:[185,149,155],
    br1   :[235,189,199],
    br2   :[285,229,239],
    br3   :[365,289,305],
    br4   :[445,359,375],
    br5   :null,
  },
  // Deep Clean [standard, as first visit on a plan]
  deep:{
    studio:[315,249],
    br1:[385,309],
    br2:[465,375],
    br3:[565,455],
    br4:[685,549],
    br5:null,
  },
  // Move-in/out [standard, 4+/yr volume]
  move:{
    studio:[305,275],
    br1:[365,329],
    br2:[445,399],
    br3:[545,489],
    br4:[665,599],
    br5:null,
  },
  // Airbnb turnover [single, host plan]
  airbnb:{
    studio:[135,115],
    br1:[165,129],
    br2:[215,169],
    br3:[285,229],
    br4:[355,289],
    br5:null,
  },
  // Commercial [one-time, weekly contract, 2-5x weekly contract]
  commercial:{
    sqft1000:[225,179,159],
    sqft2500:[385,309,279],
    sqft5000:[595,479,429],
    sqft10k :null,
    sqft10kp:null,
  },
  // Add-ons — Kitchen [standard, on-a-plan]
  addons:{
    fridge      :{label:'Inside refrigerator', std:65, plan:49},
    oven        :{label:'Inside oven', std:70, plan:55},
    freezer     :{label:'Inside freezer', std:45, plan:35},
    cabFront    :{label:'Cabinet fronts', std:65, plan:49},
    cabInt      :{label:'Cabinet interiors (emptied)', std:85, plan:69},
    hood        :{label:'Range hood & filter degrease', std:55, plan:45},
    dishes      :{label:'Dishwashing / put-away', std:35, plan:29},
    baseboards  :{label:'Baseboards (whole home)', std:60, plan:49},
    doors       :{label:'Interior doors & frames', std:45, plan:35},
    walls       :{label:'Wall spot-washing', std:50, plan:40},
    vents       :{label:'Vents & registers', std:40, plan:32},
    laundry     :{label:'Laundry (wash/dry/fold, per load)', std:45, plan:35},
    petHair     :{label:'Pet hair removal treatment', std:75, plan:59},
    petOdor     :{label:'Pet odor treatment', std:85, plan:69},
    sanitize    :{label:'High-touch sanitization', std:95, plan:75},
  },
  // Per-unit add-ons (quantity)
  qtyAddons:{
    windows     :{label:'Interior windows', std:12, plan:10, unit:'window'},
    fans        :{label:'Ceiling fans', std:18, plan:15, unit:'fan'},
    blinds      :{label:'Blinds', std:15, plan:12, unit:'set'},
  },
  // Airbnb host add-ons (fixed price, plan discount doesn't apply)
  airbnbAddons:{
    laundryOn  :{label:'Laundry — on-site', price:45},
    laundryOff :{label:'Laundry — off-site pickup', price:65},
    restock    :{label:'Consumables restocking', price:35},
    hottub     :{label:'Hot tub visual inspection', price:20},
    walkthrough:{label:'Property walkthrough (owner check)', price:30},
  },
  // Commercial add-ons
  commAddons:{
    windows:{label:'Interior window cleaning', price:10, unit:'window'},
    restroom:{label:'Restroom deep sanitization', price:95, unit:'restroom'},
    breakroom:{label:'Break room / kitchenette detail', price:75},
  },
  // Frequency discount labels
  freqCol:{once:0, weekly:1, biweekly:1, monthly:2},
  freqLabel:{once:'One-time', weekly:'Weekly recurring', biweekly:'Biweekly recurring', monthly:'Monthly recurring'},
  bedroomLabel:{studio:'Studio / 1 Bath',br1:'1 Bedroom',br2:'2 Bedroom',br3:'3 Bedroom',br4:'4 Bedroom',br5:'5+ Bedroom / Estate'},
  sqftLabel:{sqft1000:'Under 1,000 sq ft',sqft2500:'1,000 – 2,500 sq ft',sqft5000:'2,500 – 5,000 sq ft',sqft10k:'5,000 – 10,000 sq ft',sqft10kp:'Over 10,000 sq ft'},
};

if (typeof module !== 'undefined') module.exports = { SITE, PRICING };
