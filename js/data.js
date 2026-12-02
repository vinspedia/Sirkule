// Single source of numbers for the whole site. Change an assumption here and every page
// (Aplikasi calculators, Lacak demo batch, Model bisnis, Tanya jawab) follows.
// All values are proposal/model assumptions, not field results.
window.SIRKULE = {
  // Team WhatsApp number for "Minta uji kolam gratis" (format 62xxxxxxxxxx). Empty = WhatsApp asks the user to pick a contact.
  waNumber: "",

  // Default values of the Hitung inputs (keys = input element ids).
  inputs: {
    pabrik: 12000,   // factory pellet price, Rp/kg
    pend: 10500,     // Sirkule companion pellet price, Rp/kg
    fk: 1.1,         // FCR of control pond (factory pellet only)
    fu: 1.1,         // FCR of test pond
    porsi: 25,       // % of ration replaced by companion pellet
    panen: 1000,     // kg fish per cycle
    mag: 30,         // % dried maggot in pellet
    rend: 12,        // % fresh larva yield per kg waste
    hjual: 10500,    // selling price, Rp/kg
    dedak: 5500,     // rice bran, Rp/kg
    lain: 8000,      // other ingredients, Rp/kg
    limbah: 120000,  // waste pickup cost, Rp/ton
    kering: 2500,    // drying cost, Rp/kg dried maggot
    pok: 20          // pokdakan served (2029 target)
  },
  // Highest dried-maggot cost that still leaves a 15% contribution margin at Rp10.500.
  maggotThreshold: 9400,
  maggotRetail: 35000,       // dried maggot online retail price 2027, Rp/kg
  processCost: 1400,         // grinding, packing, delivery per kg pellet
  bsfInputPerTon: 20000,     // BSF supporting material per ton waste
  freshToDry: 3,             // kg fresh larva per kg dried maggot
  kasgotPerWaste: 0.15,      // kasgot (frass) per kg waste
  pelletPerPokdakan: 12,     // ton pellet per pokdakan per year
  wastePerSppg: 0.7,         // ton waste per SPPG kitchen per day
  operatingDays: 300,

  // Financial model: (PELET 718) Full Financial Analysis.xlsx, base scenario.
  finance: {
    years: [2027, 2028, 2029],
    sales: [610312500, 1798453125, 3342642188],
    pelletTon: [45, 135, 240],
    pelletPrice: [10500, 11025, 11576],
    netProfit: [-110975000, 173940714, 516258311],
    totalCost2029: 2762576670,
    pelletShare2029: 83.1,   // % of 2029 sales
    cost2029: [              // % of 2029 total expenses
      ["Bahan baku", 61.9], ["SDM", 16.3], ["Kemasan, angkut", 6.7],
      ["Listrik dan air", 6.7], ["Lain-lain", 4.5], ["Penyusutan", 4.0]
    ],
    prices2029: { maggot: 38588, kasgot: 1102, wasteService: 27562 },
    wasteServicePrice2027: 25000,
    investment: 546000000,
    funding: 1235287500, equity: 1135287500, loan: 100000000, loanRate: 9, loanYears: 3,
    bsfUnits: 7, bsfInvest: 280000000, machineInvest: 140000000,
    paybackMonths: 29, paybackYears: 2.42,
    irr: 20.9, discount: 20, npv: 11101370,
    bepTon2027: 79
  },

  // Demo batch for the Lacak page (fictional, consistent with the assumptions above).
  batch: { qrId: "FB-2701-03", waste: 1200, sentKg: 150, gainKg: 546 }
};
