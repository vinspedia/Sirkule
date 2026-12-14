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
    pakan: 1100,     // kg feed used per cycle (pakan / panen = FCR, 1.1)
    porsi: 25,       // % of ration replaced by companion pellet
    panen: 1000,     // kg fish per cycle
    mag: 30,         // % dried maggot in pellet
    rend: 12.5,        // % fresh larva yield per kg waste
    hjual: 10500,    // selling price, Rp/kg
    dedak: 5500,     // rice bran, Rp/kg
    lain: 8000,      // other ingredients, Rp/kg
    limbah: 120000,  // waste pickup cost, Rp/ton
    kering: 2500,    // drying cost, Rp/kg dried maggot
    pok: 22          // pokdakan served (2029 target)
  },
  // Highest dried-maggot cost that still leaves a 15% contribution margin at Rp10.500.
  maggotThreshold: 9400,
  maggotRetail: 35000,       // dried maggot online retail price 2027, Rp/kg
  processCost: 1400,         // grinding, packing, delivery per kg pellet
  bsfInputPerTon: 20000,     // BSF supporting material per ton waste
  freshToDry: 3,             // kg fresh larva per kg dried maggot
  kasgotPerWaste: 0.15,      // kasgot (frass) per kg waste
  pelletPerPokdakan: 255 / 22,     // ton pellet per pokdakan per year
  wastePerSppg: 0.7,         // ton waste per SPPG kitchen per day
  operatingDays: 300,

  // Financial model: proposal + Lampiran keuangan (asumsi, PPh 2028 diasumsikan 0).
  finance: {
    years: [2027, 2028, 2029],
    sales: [786550000, 1981113750, 3531900094],
    pelletTon: [60, 150, 255],
    pelletPrice: [10500, 11025, 11576],
    netProfit: [-30571000, 252326173, 577021680],
    totalCost2029: 2883561128,
    pelletShare2029: 83.6,
    cost2029: [
      ["Bahan baku", 61.3], ["SDM", 15.6], ["Listrik dan air", 6.8],
      ["Kemasan, angkut", 6.5], ["Lain-lain", 5.4], ["Penyusutan dan amortisasi", 4.4]
    ],
    prices2029: { maggot: 38588, kasgot: 1103, wasteService: 55125 },
    wasteServicePrice2027: 50000,
    investment: 633500000, peakFunding: 449371000,
    funding: 1418621000, equity: 1318621000, loan: 100000000, loanRate: 9, loanYears: 3,
    bsfUnits: 7, bsfInvest: 280000000, machineInvest: 155000000,
    paybackMonths: 28, paybackYears: 2.32,
    irr: 31.1, discount: 20, npv: 117066462,
    bepTon2027: 68
  },

  // Demo batch for the Lacak page (fictional, consistent with the assumptions above).
  batch: { qrId: "FB-2701-03", waste: 1200, sentKg: 150, gainKg: 546 }
};
