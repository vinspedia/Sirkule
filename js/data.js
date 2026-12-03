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

  // Sales, costs, revenue mix, CAPEX: BMC poster (Canva "BMC BIZFEST" p.2, Dec 2026, owner chose it over the xlsx).
  // Profit, IRR, NPV, payback, funding: (PELET 718) Full Financial Analysis.xlsx, base scenario.
  finance: {
    years: [2027, 2028, 2029],
    sales: [610000000, 1710000000, 3030000000],
    pelletTon: [45, 135, 240],
    pelletPrice: [10500, 11025, 11576],
    netProfit: [-110975000, 173940714, 516258311],
    totalCost2029: 2510000000,
    pelletShare2029: 83.1,   // % of 2029 sales
    cost2029: [              // [name, % of 2029 costs, color, detail]
      ["Bahan baku pelet", 44.6, "#F5C944", "dedak 26,3%, bahan lain 15,3%, susut 3%"],
      ["Limbah dan maggot", 18.4, "#2F7FE0", "ambil limbah 9,2%, pengeringan 7,7%, BSF 1,5%"],
      ["SDM", 16.3, "#2BB3E6", "operator, staf lapangan, tim inti"],
      ["Giling, kemas, antar", 13.4, "#C9D3E0", "Rp1.400/kg"],
      ["Penyusutan", 4.3, "#6B7686", ""],
      ["Lain-lain", 3.1, "#1F2633", "sewa, lab, izin"]
    ],
    streams: [               // 2029 revenue mix
      { name: "Pelet pendamping", share: 83.1, color: "#E8B321", calc: "240 ton × Rp10.500/kg (±16 pokdakan)" },
      { name: "Kasgot", share: 9.5, color: "#3A8EE6", calc: "289 ton × Rp1.000/kg (petani sayur)" },
      { name: "Maggot kering", share: 5.8, color: "#7DC242", calc: "5 ton × Rp35.000/kg (ritel, grosir)" },
      { name: "Layanan limbah", share: 1.6, color: "#22304A", calc: "1.925 ton × Rp25.000/ton (SPPG, pasar)" }
    ],
    capexStart: 192500000, capexTotal: 539000000,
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
